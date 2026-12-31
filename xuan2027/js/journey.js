// If this tab reloads mid-journey, offer the stage immediately. Scope the
// marker to this page and expire it even if the browser is force-closed.
const journeyKey = "tet2027.opening";
function markJourney(opening) {
  try {
    if (opening) sessionStorage.setItem(journeyKey, String(Date.now()));
    else sessionStorage.removeItem(journeyKey);
  } catch {
    /* The page can also run without session storage. */
  }
}
function interruptedJourney() {
  try {
    const age = Date.now() - Number(sessionStorage.getItem(journeyKey));
    return age >= 0 && age < 120000;
  } catch {
    return false;
  }
}

// Keep one continuous rotation per ring, including while the doors part.
// Both halves use the gate's clock, independent of the garden camera.
function spinDrum(gate, opening) {
  const { delay: turn, duration: slide } = opening.effect.getTiming();
  if (!turn) return;
  const duration = turn + slide;
  const split = turn / duration;
  const unlock = 0.46;
  const initial = 0.1;
  // Continue at the exit velocity of cubic-bezier(.46, .06, .76, .32).
  const coast = (((1 - initial) / (1 - unlock)) * (0.68 / 0.24) * slide) / turn;
  for (const ring of gate.querySelectorAll(".seal-ring, .seal-teeth")) {
    const degrees = ring.classList.contains("seal-ring") ? -270 : 151.2;
    const rotate = fraction => `rotate(${degrees * fraction}deg)`;
    ring.animate(
      [
        { transform: rotate(0) },
        { transform: rotate(initial), offset: unlock * split, easing: "cubic-bezier(.46,.06,.76,.32)" },
        { transform: rotate(1), offset: split },
        { transform: rotate(1 + coast) },
      ],
      { duration },
    );
  }
}

function openGarden(direct) {
  const config = window.TET_CONFIG ?? {};
  const seconds = (value, fallback) => Number.isFinite(value) && value >= 0 ? value : fallback;
  const gateDelay = seconds(config.gateDelaySeconds, 3.2);
  const travelSeconds = seconds(config.travelSeconds, 7.05);
  const greetingDelay = seconds(config.greetingDelaySeconds, 2.54);
  const phone = matchMedia("(max-width: 700px), (max-width: 1024px) and (max-height: 540px)");
  const mobile = direct || phone.matches || /iPhone|iPod/.test(navigator.userAgent);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gate = document.querySelector(".gate");
  gate.style.setProperty("--turn-time", gateDelay + "s");
  gate.querySelector(".gate-open").disabled = true;
  if (mobile && !direct) {
    markJourney(true);
    gate.classList.add("mobile-opening");
  }
  const template = document.getElementById("garden-template");
  const verges = mobile && prepareMobileGarden(template.content, direct);
  language.mount(template);
  language.control.hidden = false;
  const inside = document.querySelector(".inside");
  const stage = inside.querySelector(".stage");
  const floor = inside.querySelector(".paper-floor");
  const ground = inside.querySelector(".garden-ground");
  const scene = inside.querySelector(".scene-plane");
  const games = document.getElementById("games");
  const clouds = inside.querySelector(".paper-clouds");
  function shadeClouds(night) {
    clouds.style.setProperty("--cloud-light", 1 - (mobile ? 0.72 : 0.91) * night);
  }
  function releaseGate() {
    gate.hidden = true;
    // The language switch retains translated nodes. Detach their labels
    // first so they cannot retain the door pictures on rotation.
    gate.querySelectorAll("[data-vi]").forEach(label => label.remove());
    gate.replaceChildren();
    inside.removeAttribute("aria-hidden");
  }
  if (direct || (mobile && !verges)) {
    markJourney(false);
    releaseGate();
    inside.classList.add("direct-entry", "is-ready", "at-dusk", "arrived");
    shadeClouds(1);
    document.querySelector(".sound-switch").hidden = true;
    const ceremony = createCeremony(stage, greetingDelay, null);
    ceremony.finish();
    createEnvelopes(stage, ceremony.react, phone).show();
    new ResizeObserver(ceremony.resize).observe(inside);
    return;
  }
  inside.classList.add("waiting-for-gate");
  // Project each row directly on WebKit (nested layers can flatten) and
  // Firefox (moving the entire perspective tree is expensive in software).
  const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent);
  const flat =
    mobile || webkit || /Firefox\//.test(navigator.userAgent) || !CSS.supports("transform-style", "preserve-3d");
  let surface;
  const sound = createFireworkSound(document.querySelector(".sound-switch"));
  let fireworks;
  function prepareFireworks() {
    if (!fireworks) {
      fireworks = createFireworks(inside.querySelector(".fireworks"), sound, phone);
      fireworks.resize();
    }
    return fireworks;
  }
  const orchard = inside.querySelector(".paper-orchard");
  const terrace = stage.querySelector(".dais");
  const sunset = inside.querySelector(".sunset");
  const sun = inside.querySelector(".sun");
  const moon = inside.querySelector(".moon");
  const petals = inside.querySelector(".garden-petals");
  const nightLayers = inside.querySelectorAll(".night-sky, .garden-shade, .pavilion-lights");

  // Stop at a distance of 1 / scale, keeping the terrace on the lane.
  const finalScale = 0.805;
  const travel = 1 + Number(stage.dataset.depth) - 1 / finalScale;
  const orchardDepth = travel + 8.55;
  const layers = [...inside.querySelectorAll(".scene-plane > [data-depth]")]
    .map(element => ({
      element,
      depth: Number(element.dataset.depth),
      canWave: element.classList.contains("zodiac-pair"),
      foliage: element.classList.contains("paper-wing"),
    }))
    .sort((a, b) => b.depth - a.depth);
  // With a shared perspective, moving the camera projects every row at
  // 1 / (1 + depth - camera) without rescaling each element separately.
  const perspective = 1000;
  scene.classList.toggle("flat", flat);
  layers.forEach(({ element, depth }, i) => {
    if (flat) element.style.zIndex = i + 1;
    else element.style.transform = `translateZ(${-depth * perspective}px)`;
  });

  // Keep all camera, foliage and dusk cues on the same virtual timeline.
  const acceleration = 0.36;
  const braking = 2.65;
  const cruise = 0.55;
  const duration = travel / cruise + (acceleration + braking) / 2;
  const travelSpeed = travelSeconds ? duration / travelSeconds : 1;
  scene.style.setProperty("--travel-speed", travelSpeed);
  const ceremony = createCeremony(stage, greetingDelay, flight => prepareFireworks().start(flight), showMenu);
  const envelopes = createEnvelopes(stage, ceremony.react, phone);
  let frame;
  let previous;
  let frameStep;
  let time = 0;
  let tilt;
  let eye;
  let nearClip;
  let width, height;

  // Integral of smoothstep. Velocity and acceleration match at both joins.
  function ramp(t, length) {
    const u = t / length;
    return cruise * length * u ** 3 * (1 - 0.5 * u);
  }

  function positionAt(t) {
    if (t < acceleration) return ramp(t, acceleration);
    if (t < duration - braking) return cruise * (t - acceleration / 2);
    return travel - ramp(Math.max(0, duration - t), braking);
  }

  function approach(secondsBefore, endBefore = 0) {
    const remaining = duration - time;
    const v = Math.max(0, Math.min(1, (secondsBefore - remaining) / (secondsBefore - endBefore)));
    return v * v * (3 - 2 * v);
  }

  // Keep dusk local. An inherited value on .inside also repaints the masks
  // on the animals and the pavilion on every frame of the approach.
  function lightGarden(night) {
    const setting = approach(5.7, 2.1);
    const rising = approach(3.2);
    sunset.style.opacity = 0.76 * approach(5.6, 3.1) * (1 - approach(3.1, 0.4));
    sun.style.opacity = 1 - setting * setting;
    sun.style.transform = `translate(-50%, -50%) translate3d(${-9 * setting}vw, ${32 * setting}svh, 0)`;
    moon.style.opacity = rising;
    moon.style.transform = `translate(-50%, -50%) translate3d(${8 * (1 - rising)}vw, ${40 * (1 - rising)}svh, 0)`;
    for (const layer of nightLayers) layer.style.opacity = night;
    shadeClouds(night);
    petals.style.opacity = 1 - 0.65 * night;
  }

  let dusk = false;
  function project() {
    const camera = positionAt(time);
    surface.draw(camera, time >= duration);
    const shift = tilt * approach(5.1);
    const night = approach(4, 0.3);
    if (verges) verges.draw(camera, night, time >= duration);
    scene.style.transform = flat
      ? `translateY(${shift}px)`
      : `translateY(${shift}px) perspective(${perspective}px) translateZ(${camera * perspective}px)`;
    if (time >= duration - 5.7) {
      if (!dusk) {
        dusk = true;
        inside.classList.add("at-dusk");
      }
      ground.style.transform = `translate3d(0,${shift}px,0)`;
      lightGarden(night);
    }
    const distanceToOrchard = orchardDepth - camera;
    orchard.style.transform = `translateY(${eye / distanceToOrchard}px) scale(${orchardDepth / distanceToOrchard})`;
    const tint = night && `brightness(${1 - 0.48 * night})`;
    for (let i = layers.length - 1; i >= 0; i--) {
      const { element, depth, canWave, foliage } = layers[i];
      const distance = 1 + depth - camera;
      if (distance < nearClip) {
        element.hidden = true;
        // Leave the wrapper in place for the alternating foliage selectors.
        element.replaceChildren();
        layers.pop();
        continue;
      }
      if (flat) element.style.transform = `scale(${1 / distance})`;
      if (tint && foliage) element.style.setProperty("--foliage-tint", tint);
      if (distance >= 1.86) {
        if (!flat && !night) break;
        continue;
      }
      if (canWave) {
        element.classList.add("is-greeting");
        layers[i].canWave = false;
      }
    }
  }

  function layout() {
    if (inside.clientWidth === width && inside.clientHeight === height) return;
    width = inside.clientWidth;
    height = inside.clientHeight;
    const horizon = parseFloat(getComputedStyle(floor).top);
    const bottom = height - horizon;
    if (bottom <= 0) return;
    const style = getComputedStyle(terrace);
    eye = parseFloat(style.top) + parseFloat(style.height) - horizon;
    tilt = height * (width / height <= 0.8 ? 0.05 : 0.085);
    nearClip = Math.min(0.2, (0.32 * height) / width);
    const metrics = {
      width,
      height,
      horizon,
      bottom,
      eye,
      far: orchardDepth,
      compact: mobile || phone.matches,
      terrace: parseFloat(style.width),
      focal: Math.min(height * 0.9, width * 1.1),
      lane: parseFloat(getComputedStyle(floor.querySelector("img")).width),
    };
    if (verges) verges.resize(metrics);
    surface.resize(metrics);
    fireworks?.resize();
    ceremony.resize();
    project();
  }

  function showMenu() {
    envelopes.show();
    if (mobile) markJourney(false);
  }

  function showFinale() {
    cancelAnimationFrame(frame);
    prepareScene();
    time = duration;
    inside.classList.add("arrived");
    project();
    ceremony.finish();
    showMenu();
    sound.stop();
    prepareFireworks().still();
  }

  function advance(now) {
    // Mini games are available as soon as the gate opens. Resume the
    // camera where the player left it, without rendering a hidden journey.
    if (games?.open) {
      previous = undefined;
      frame = undefined;
      games.addEventListener("close", begin, { once: true });
      return;
    }
    if (mobile && previous != null && now - previous < 1000 / 30 - 1) {
      frame = requestAnimationFrame(advance);
      return;
    }
    // Spread an occasional missed refresh over several frames. Keep one
    // clock for the road, scenery, lighting and the arrival on stage.
    const elapsed = Math.min(50, now - (previous ?? now));
    if (previous == null || !frameStep) frameStep = elapsed;
    else frameStep += (elapsed - frameStep) * 0.12;
    previous = now;
    time = travelSeconds ? Math.min(duration, time + (frameStep * travelSpeed) / 1000) : duration;
    project();
    if (time >= duration) {
      inside.classList.add("arrived");
      sound.prepare();
      ceremony.play();
      return;
    }
    if (time >= duration - 1.15) ceremony.bow((time - duration + 1.15) / 1.15);
    frame = requestAnimationFrame(advance);
  }

  function begin() {
    prepareScene();
    inside.classList.remove("waiting-for-gate");
    if (frame != null) return;
    if (!stage.classList.contains("is-new-year")) frame = requestAnimationFrame(advance);
  }

  document.addEventListener("visibilitychange", () => {
    previous = undefined;
  });

  function prepareScene() {
    if (surface) return;
    surface = createGardenSurface(floor, flat);
    inside.classList.remove("unlocking");
    layout();
    inside.classList.add("is-ready");
    let resizeTimer;
    new ResizeObserver(() => {
      // Avoid rebuilding every ground strip at intermediate window sizes.
      if (width === inside.clientWidth && height === inside.clientHeight) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, mobile || phone.matches ? 140 : 80);
    }).observe(inside);
  }

  function enterGarden() {
    if (gate.hidden) return;
    releaseGate();
    inside.classList.remove("waiting-for-gate");
    if (reduced.matches) showFinale();
    else begin();
  }

  reduced.addEventListener("change", event => {
    if (!event.matches) return;
    if (gate.hidden) showFinale();
    else enterGarden();
  });

  gate.addEventListener("animationstart", event => {
    if (event.animationName === "open-gate") begin();
  });

  if (reduced.matches) return enterGarden();
  // The mobile gate first retracts the lock, then spins the drum. Prepare
  // the road during the spin, after the lock's animation layers are gone.
  if (mobile && gateDelay > 0) {
    inside.classList.add("unlocking");
    gate.addEventListener("animationend", event => {
      if (event.animationName === "unlock-press") prepareScene();
    });
  } else prepareScene();
  gate.classList.add("is-opening");
  const opening = gate.getAnimations().find(a => a.animationName === "conceal");
  if (!opening) return enterGarden();
  opening.finished.then(enterGarden, enterGarden);
  spinDrum(gate, opening);
}

if (new URLSearchParams(location.search).get("lite") === "1" || interruptedJourney()) {
  openGarden(true);
} else {
  document.querySelector(".gate-open").addEventListener("click", () => openGarden(false), { once: true });
}
