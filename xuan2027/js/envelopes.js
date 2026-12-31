function createEnvelopes(stage, react, phone) {
  const menu = stage.querySelector(".envelopes");
  const buttons = [...menu.querySelectorAll("[data-page]")];
  const greeting = stage.querySelector(".ceremony-greeting");
  const screen = stage.querySelector(".page-intro");
  // C87 Studio: shop popups removed; the remaining envelope links home.
  const popups = {};
  let pinned = null;
  let current = null;

  function preview(button) {
    if (current === button) return;
    current = button;
    buttons.forEach((item, index) => {
      item.setAttribute("aria-expanded", String(item === button));
      screen.children[index].setAttribute("aria-hidden", String(item !== button));
    });
    stage.classList.toggle("is-previewing", !!button);
    greeting.setAttribute("aria-hidden", String(!!button));
    react(button?.dataset.page);
  }

  function close() {
    pinned = null;
    preview(null);
  }

  // Keep the original five triggers so closing a dialog returns to the
  // same envelope. The two outside the visible row cannot receive focus.
  let first = 0;
  function arrange() {
    buttons.forEach((button, index) => {
      const slot = (index - first + buttons.length) % buttons.length;
      const outside = phone.matches && slot >= 3;
      // Recycle an offscreen packet instantly, even on rapid taps.
      button.classList.toggle("is-wrapping", outside && button.inert);
      button.inert = outside;
      button.dataset.slot = slot;
    });
  }
  function shift(step) {
    close();
    first = (first + step + buttons.length) % buttons.length;
    arrange();
  }
  phone.addEventListener("change", () => {
    if (phone.matches) {
      const active = buttons.findIndex(button => button.matches(":focus, .has-popup-open"));
      first = Math.max(0, active - 1);
    }
    shift(0);
  });
  arrange();
  for (const arrow of menu.querySelectorAll("[data-step]")) {
    arrow.addEventListener("click", () => shift(Number(arrow.dataset.step)));
  }
  menu.addEventListener("keydown", event => {
    if (!phone.matches || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const slot = event.target.dataset.slot;
    shift(event.key === "ArrowLeft" ? -1 : 1);
    if (slot) buttons[(first + Number(slot)) % buttons.length].focus({ preventScroll: true });
  });

  let touch;
  let swiped = false;
  let hold;
  menu.addEventListener("pointerdown", event => {
    swiped = false;
    if (phone.matches && event.isPrimary && event.pointerType === "touch") {
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      // A swipe or quick tap shouldn't animate both mascots behind a popup.
      const button = event.target.closest("[data-page]");
      if (button) hold = setTimeout(() => preview(button), 150);
    }
  });
  menu.addEventListener("pointermove", event => {
    if (touch?.id === event.pointerId && Math.abs(event.clientX - touch.x) > 8) clearTimeout(hold);
  });
  menu.addEventListener("pointercancel", () => {
    clearTimeout(hold);
    touch = null;
  });
  menu.addEventListener("pointerup", event => {
    if (touch?.id !== event.pointerId) return;
    clearTimeout(hold);
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > Math.max(28, Math.abs(dy))) {
      swiped = true;
      shift(dx < 0 ? 1 : -1);
    }
  });
  menu.addEventListener(
    "click",
    event => {
      if (swiped && event.detail) event.stopPropagation();
    },
    true,
  );

  buttons.forEach((button, index) => {
    const panel = document.createElement("section");
    panel.id = "page-intro-" + index;
    panel.setAttribute("aria-hidden", "true");
    const title = document.createElement("h2");
    const intro = document.createElement("p");
    panel.append(title, intro);
    screen.append(panel);

    button.style.setProperty("--order", index);
    const target = button.getAttribute("aria-controls");
    const popup = popups[target];
    button.setAttribute("aria-controls", popup ? panel.id + " " + target : panel.id);
    button.setAttribute("aria-expanded", "false");
    const label = button.textContent;
    button.innerHTML = `<span class="packet">
      <span class="packet-lid"></span>
      <span class="packet-note"></span>
      <span class="packet-body"></span>
      <span class="packet-name"></span>
    </span>`;
    const name = button.querySelector(".packet-name");
    language.onChange(() => {
      name.textContent = translate(label, button.dataset.viName);
      title.textContent = translate(
        button.dataset.introTitle || label,
        button.dataset.viIntroTitle || button.dataset.viName,
      );
      intro.textContent = translate(button.dataset.intro, button.dataset.viIntro);
    });
    button.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") preview(button);
    });
    button.addEventListener("pointerdown", event => {
      // Start loading this envelope's artwork while the finger is still down.
      if (phone.matches && event.pointerType === "touch") popup?.prepare();
      if (!phone.matches && event.pointerType === "touch") preview(button);
    });
    button.addEventListener("pointercancel", () => preview(pinned));
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) preview(button);
    });
    button.addEventListener("click", () => {
      if (button.dataset.href) {
        location.href = button.dataset.href;
        return;
      }
      if (popup) {
        close();
        popup.open(button);
        return;
      }
      pinned = pinned === button ? null : button;
      preview(pinned);
    });
  });

  menu.addEventListener("pointerleave", event => {
    if (event.pointerType !== "touch") preview(menu.querySelector("[data-page]:focus-visible") || pinned);
  });
  menu.addEventListener("focusout", event => {
    if (!menu.contains(event.relatedTarget) && !language.control.contains(event.relatedTarget)) close();
  });
  document.addEventListener("pointerdown", event => {
    if (!menu.contains(event.target) && !language.control.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") close();
  });

  return {
    show() {
      if (menu.hidden && phone.matches) warmPopupFrame();
      menu.hidden = false;
    },
  };
}
