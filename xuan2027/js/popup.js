// Warm just the shared scroll once the stage is usable. Keep the individual
// carousels, game scripts and their images out of the opening scene.
function warmPopupFrame() {
  if (navigator.connection?.saveData) return;
  function warm() {
    for (const file of ["roof.svg?v=2", "knot.svg", "lantern.svg", "blossoms.svg", "cloud.svg"]) {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = "images/scroll/" + file;
    }
    for (const weight of [400, 600, 700]) {
      document.fonts.load(weight + ' 16px "Be Vietnam Pro"').catch(() => {});
    }
  }
  if (window.requestIdleCallback) window.requestIdleCallback(warm);
  else setTimeout(warm, 120);
}

function lazyPopup(id, create) {
  const dialog = document.getElementById(id);
  let popup;
  function prepare() {
    if (popup) return;
    language.mount(dialog.querySelector("template"));
    popup = create(dialog);
  }
  return {
    prepare,
    open(button) {
      prepare();
      popup.open(button);
    },
  };
}

function createEnvelopePopup(dialog, prepare) {
  const panel = dialog.querySelector(".popup-panel");
  const trim = document.getElementById("popup-trim").content.cloneNode(true);
  const page = panel.querySelector(".scroll-page");
  const viewport = trim.querySelector(".scroll-window");
  const [left, right] = trim.querySelectorAll(".scroll-spindle");
  const mobile = !!document.querySelector(".inside.mobile-scene");
  panel.append(trim);
  // The shade shares the scroll's playhead, including on an early dismissal.
  // Keep the language switch outside the fading panel.
  const shade = document.createElement("div");
  shade.className = "popup-shade";
  shade.setAttribute("aria-hidden", "true");
  dialog.prepend(shade);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lead = mobile ? 90 : 140;
  const duration = mobile ? 480 : 600;
  const dimTime = mobile ? 230 : 300;
  let trigger;
  let entrance = [];
  let rolls = [];
  let outside = false;

  // Use the same keyframes for both directions. Offsets keep the frame
  // visible while the paper rolls in, even if the user interrupts the reveal.
  function fade(element, ms) {
    return [element, [{ opacity: 0, easing: "ease-out" }, { opacity: 1, offset: ms / duration }, { opacity: 1 }]];
  }
  function roll(element, property, closed, open) {
    return [
      element,
      [
        { [property]: closed },
        { [property]: closed, offset: lead / duration, easing: "cubic-bezier(.38,0,.24,1)" },
        { [property]: open },
      ],
    ];
  }
  const frame = [fade(shade, dimTime), fade(panel, 175)];
  const slide = (node, percent) => roll(node, "transform", `translateX(${percent}%)`, "translateX(0%)");
  const sheet = [slide(left, 100), slide(right, -100)];
  if (mobile) {
    // Two moving edges reveal a stationary page without animating a clip-path
    // over all its text and images. The three translations always sum to zero.
    const leftMask = document.createElement("div");
    const rightMask = document.createElement("div");
    leftMask.className = rightMask.className = "paper-mask";
    viewport.append(leftMask);
    leftMask.append(rightMask);
    rightMask.append(page);
    sheet.push(slide(leftMask, 50), slide(rightMask, -100), slide(page, 50));
  } else {
    viewport.append(page);
    sheet.push(roll(viewport, "clipPath", "inset(-12% 50%)", "inset(-12% 0%)"));
  }

  function playhead(animations) {
    // A finished entrance has no fill, so hover never retains a clip layer.
    return (animations[0]?.effect.getComputedTiming().progress ?? 1) * duration;
  }
  function play(tracks, from = 0, rate = 1) {
    // Restart from the visible position, not a finished animation's clock.
    // Reusing a finished transform can flash its first frame in WebKit.
    const reverse = rate < 0;
    const timing = {
      duration: duration / Math.abs(rate),
      delay: -(reverse ? duration - from : from) / Math.abs(rate),
      direction: reverse ? "reverse" : "normal",
      fill: reverse ? "both" : "backwards",
    };
    return tracks.map(([element, frames]) => element.animate(frames, timing));
  }
  function clear(animations) {
    animations.forEach(animation => animation.cancel());
    animations.length = 0;
  }

  async function changePage(update) {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    // The platter already covers the paper, so it can return immediately.
    if (rolls.length && !reduced.matches && getComputedStyle(panel).visibility !== "hidden") {
      if (rolls[0].effect.getTiming().direction === "reverse") return;
      const from = playhead(rolls);
      clear(rolls);
      if (from > 0) {
        rolls = play(sheet, from, -3);
        try {
          await Promise.all(rolls.map(animation => animation.finished));
        } catch {
          return; // Dismissal interrupted the page switch.
        }
        if (!dialog.open || dialog.classList.contains("is-closing")) return;
      }
    }
    clear(rolls);
    update();
    if (!reduced.matches) rolls = play(sheet, lead, (duration - lead) / (mobile ? 310 : 400));
  }

  function open(button) {
    if (dialog.open) return;
    trigger = button;
    prepare();
    // Keep the same switch usable inside the modal's focus boundary.
    dialog.append(language.control);
    dialog.showModal();
    trigger.classList.add("has-popup-open");
    if (reduced.matches) return;
    entrance = play(frame);
    rolls = play(sheet);
  }

  function close() {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    const from = playhead(rolls);
    if (reduced.matches || !rolls.length || !from) return dialog.close();
    dialog.classList.add("is-closing");
    const platter = dialog.querySelector(".cake-finale:not([hidden])");
    // During a game switch the paper can be partly closed while the frame
    // is still fully visible. Preserve each layer's opacity at that instant.
    const frameFrom = platter ? dimTime : Math.min(playhead(entrance), Math.max(from, dimTime));
    clear(rolls);
    clear(entrance);
    if (!platter) rolls = play(sheet, from, -1.35);
    entrance = play(frame, frameFrom, platter ? -1.2 : -1.35);
    Promise.all([...rolls, ...entrance].map(animation => animation.finished)).then(
      () => dialog.close(),
      () => {},
    ); // Native dismissal cancelled the exit.
  }

  dialog.addEventListener("close", () => {
    if (dialog.open || !trigger) return;
    clear(rolls);
    clear(entrance);
    dialog.classList.remove("is-closing");
    trigger.classList.remove("has-popup-open");
    if (dialog.contains(language.control)) {
      document.body.prepend(language.control);
      trigger.focus({ preventScroll: true });
    }
    trigger = null;
    outside = false;
  });

  dialog.querySelector(".popup-close").addEventListener("click", close);
  dialog.addEventListener("pointerdown", event => {
    outside = event.target === dialog;
  });
  dialog.addEventListener("click", event => {
    if (outside && event.target === dialog) close();
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });

  return { open, close, changePage };
}
