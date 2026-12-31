function createBanhChung(view) {
  const dialog = view.closest("dialog");
  const description = dialog.querySelector(".cake-description");
  const tray = view.querySelector(".cake-tray");
  const board = view.querySelector(".cake-board");
  const artwork = board.querySelector(".cake-scene canvas");
  const stock = board.querySelector(".cake-stock");
  const stockLabel = stock.querySelector("span");
  const places = stock.querySelector(".cake-places");
  const target = board.querySelector(".cake-target");
  const steam = board.querySelector(".cake-steam");
  const stove = view.querySelector(".cake-stove");
  const tools = stove.querySelector(".stove-tools");
  const cook = stove.querySelector(".cake-cook");
  const step = view.querySelector(".cake-step");
  const task = view.querySelector(".cake-task");
  const timer = view.querySelector(".cake-clock");
  const hint = view.querySelector(".cake-hint");
  const serving = view.querySelector(".cake-serving");
  const platter = serving.querySelector(".cake-platter");
  const platterArt = platter.querySelector("canvas");
  const ghost = document.createElement("canvas");
  ghost.className = "cake-drag";
  ghost.setAttribute("aria-hidden", "true");
  const finale = dialog.querySelector(".cake-finale");
  const result = finale.querySelector(".cake-result");
  const replay = result.querySelector(".cake-again");
  const goal = 3;
  const logCount = 3;
  const boilTime = 3000;
  const secondsPerMistake = 5;
  const ingredients = {
    mold: ["Mold", "Khuôn"],
    leaves: ["Leaves", "Lá dong"],
    rice: ["Sticky rice", "Gạo nếp"],
    beans: ["Mung beans", "Đậu xanh"],
    pork: ["Pork", "Thịt heo"],
    ties: ["Bamboo ties", "Lạt tre"],
    pot: ["Pot", "Nồi bánh"],
    log: ["Log", "Củi"],
    match: ["Match", "Que diêm"],
  };
  const recipe = [
    ["mold", "Place the mold", "Đặt khuôn gỗ"],
    ["leaves", "Line with leaves", "Lót lá dong"],
    ["rice", "Spread sticky rice", "Rải gạo nếp"],
    ["beans", "Add mung beans", "Thêm đậu xanh"],
    ["pork", "Add the pork", "Xếp thịt heo"],
    ["beans", "Cover with beans", "Phủ đậu xanh"],
    ["rice", "Cover with rice", "Phủ gạo nếp"],
    ["leaves", "Fold the leaves", "Gấp lá dong"],
    ["ties", "Tie the cake", "Buộc lạt tre"],
  ];
  let phase, index, cakes, inPot, logs, started, elapsedTenths, penaltySeconds, feedback;
  let clock, cookTimer, revealTimer, drag;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  stock.style.setProperty("--cake-count", goal);
  for (let i = 1; i <= goal; i++) {
    const place = document.createElement("div");
    place.dataset.number = i;
    places.append(place);
  }

  function displayCake() {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.item = "wrapped";
    const cake = document.createElement("canvas");
    cake.width = cake.height = 320;
    paintCake(cake, "wrapped");
    button.append(cake);
    places.children[cakes - 1].append(button);
    if (reducedMotion.matches) return;

    // Move the tied cake straight from the mat to its own spot on the tray.
    const from = artwork.parentElement.getBoundingClientRect();
    const to = cake.getBoundingClientRect();
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    const scale = from.width / (to.width * 1.4);
    const onMat = "translate(" + dx + "px," + dy + "px) scale(" + scale + ")";
    cake.animate(
      [
        { transform: onMat },
        { transform: onMat, offset: 0.2, easing: "cubic-bezier(.4,0,.25,1)" },
        { transform: "rotate(-5deg) scale(1.07)", offset: 0.82 },
        { transform: "none" },
      ],
      { duration: 510 },
    );
  }

  function time(tenths) {
    const pad = value => String(value).padStart(2, "0");
    return pad(Math.floor(tenths / 600)) + ":" + pad(Math.floor(tenths / 10) % 60) + "." + (tenths % 10);
  }
  function tick() {
    // The displayed time and the score use the same tenths, including penalties.
    elapsedTenths = Math.floor((performance.now() - started) / 100) + penaltySeconds * 10;
    if (!document.hidden) timer.textContent = time(elapsedTenths);
  }
  function makeItem(item, number = 0) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.item = item;
    if (number) button.dataset.number = number;
    const icon = document.createElement("canvas");
    icon.width = icon.height = 220;
    icon.setAttribute("aria-hidden", "true");
    paintCake(icon, item);
    button.append(icon, document.createElement("span"));
    return button;
  }

  function currentStep() {
    switch (phase) {
      case "wrap":
        return recipe[index];
      case "pot":
        return ["pot", "Set down the pot", "Đặt nồi lên bếp"];
      case "fill":
        return ["wrapped", "Fill the pot", "Cho bánh vào nồi"];
      case "wood":
        return ["log", "Add firewood", "Thêm củi"];
      case "light":
        return ["match", "Light the fire", "Châm lửa"];
      case "ready":
        return [null, "Fire lit!", "Bếp đã bén lửa!"];
      case "cook":
        return [null, "Heating up…", "Đang đun nước…"];
      case "serve":
        return ["cooked", "Time to serve!", "Vớt bánh ra mâm"];
      case "present":
      case "done":
        return [null, "All served!", "Đã vớt hết bánh!"];
    }
  }

  function instruction() {
    if (phase === "serve") {
      if (feedback)
        return translate("Drop the cake inside the round tray.", "Thả bánh vào trong viền tròn của mâm nhé!");
      return translate(
        "The pot is boiling! Drag each cake onto the tray.",
        "Nồi đã sôi! Kéo từng chiếc bánh từ nồi ra mâm.",
      );
    }
    if (phase === "fill" && (feedback === "miss" || feedback === "grab")) {
      return translate(
        "Drag a cake from the tray and release it inside the rim.",
        "Kéo bánh từ khay và thả vào trong miệng nồi nhé!",
      );
    }
    if (feedback === "grab")
      return translate("Hold and drag the item to the dotted area.", "Giữ và kéo món cần dùng vào vùng nét đứt.");
    if (feedback === "miss") return translate("Drop inside the dotted area.", "Thả vào trong vùng nét đứt nhé!");
    if (feedback === "wrong")
      return translate(`Wrong item! +${secondsPerMistake} seconds.`, `Chọn sai! +${secondsPerMistake} giây.`);
    switch (phase) {
      case "wrap":
        if (index === 7)
          return translate("Drag the leaves to the centre to fold them.", "Kéo lá dong vào giữa khuôn để gấp bánh.");
        if (!index && cakes)
          return translate(
            "Items shuffled! Find the mold to start the next cake.",
            "Đã đổi vị trí các món! Tìm khuôn để gói bánh tiếp theo.",
          );
        if (!index)
          return translate(
            `Drag to the dotted area. Wrong item adds ${secondsPerMistake} seconds.`,
            `Kéo vào ô nét đứt. Chọn sai món cộng ${secondsPerMistake} giây.`,
          );
        return translate("Drag each item to the dotted area on the mat.", "Kéo từng món vào vùng nét đứt trên mẹt.");
      case "pot":
        return translate("Drag the empty pot onto the stove.", "Kéo nồi trống lên bếp.");
      case "fill":
        return translate(
          "Drag each cake from the left tray into the pot.",
          "Kéo từng chiếc bánh từ khay bên trái vào nồi.",
        );
      case "wood":
        return translate("Drag each log into the opening below the pot.", "Kéo từng khúc củi vào cửa bếp dưới nồi.");
      case "light":
        return translate("Drag the lit match onto the logs.", "Kéo que diêm đang cháy vào đống củi.");
      case "ready":
        return translate("Press Cook to heat the water.", "Nhấn Nấu để đun sôi nồi bánh.");
      case "cook":
        return translate("Watch for the first bubbles!", "Chờ nước sôi nhé!");
      default:
        return "";
    }
  }

  function render() {
    const wrapping = phase === "wrap";
    const scooping = phase === "serve";
    const [item, en, vi] = currentStep();
    const progress = wrapping ? cakes + 1 : phase === "fill" ? inPot : scooping ? goal - inPot : cakes;
    step.textContent = translate("Cake ", "Bánh ") + progress + "/" + goal;
    stockLabel.textContent =
      inPot === goal
        ? translate("In pot", "Đã xếp")
        : phase === "fill"
          ? translate("Tray", "Trên khay")
          : translate("Wrapped", "Đã gói");
    stock.setAttribute("aria-label", translate("Cakes on tray ", "Bánh trên khay ") + (cakes - inPot) + "/" + goal);
    for (const button of places.querySelectorAll("button")) {
      button.disabled = phase !== "fill";
      button.setAttribute("aria-label", translate("Rice cake ", "Bánh chưng ") + button.parentElement.dataset.number);
    }
    task.textContent =
      (wrapping ? index + 1 + ". " : "") + translate(en, vi) + (phase === "wood" ? " " + logs + "/" + logCount : "");
    hint.textContent = instruction();
    hint.classList.toggle("is-error", feedback === "miss" || feedback === "wrong");
    tray.hidden = !wrapping;
    stove.hidden = wrapping || scooping || !finale.hidden;
    serving.hidden = !scooping;
    stock.hidden = scooping;
    steam.hidden = phase !== "cook" && !scooping;
    cook.disabled = phase !== "ready";
    view.dataset.phase = phase;
    for (const button of (wrapping ? tray : tools).children) {
      const { item, number } = button.dataset;
      button.querySelector("span").textContent = translate(...ingredients[item]) + (number ? " " + number : "");
      if (!wrapping) button.disabled = button.hasAttribute("data-used");
    }
    for (const cake of board.querySelectorAll('[data-item="cooked"]')) {
      cake.setAttribute("aria-label", translate("Cooked cake ", "Bánh chín ") + cake.dataset.number);
    }
    // The same drop zone moves from the stove to the serving tray.
    target.hidden = !item;
    if (item) {
      const [width, height, y] = scooping
        ? [87, 87, 50]
        : wrapping
          ? index === 4
            ? [41, 41, 50]
            : [59, 59, 50]
          : phase === "pot"
            ? [68, 43, 37]
            : phase === "fill"
              ? [72, 23, 24]
              : [54, 25, 78];
      Object.assign(target.style, { width: width + "%", height: height + "%", top: y + "%" });
    }
    if (phase === "done") {
      const seconds = elapsedTenths / 10;
      const score = Math.round(1000 / (1 + seconds / 120));
      result.querySelector("strong").textContent = score + translate(" points", " điểm");
      result.querySelector("p").textContent =
        translate("Total time ", "Tổng thời gian ") +
        time(elapsedTenths) +
        (penaltySeconds
          ? translate(` (includes ${penaltySeconds}s penalty)`, ` (gồm ${penaltySeconds} giây phạt)`)
          : translate(" · Perfect order!", " · Đúng mọi bước!"));
    }
  }

  function paint() {
    if (phase === "wrap") paintCake(artwork, index);
    else
      paintCake(artwork, {
        pot: phase !== "pot",
        inPot,
        capacity: goal,
        logs,
        lit: ["ready", "cook", "done"].includes(phase),
      });
  }
  function place(button) {
    feedback = null;
    if (phase === "serve") {
      serveCake(button);
      return;
    }
    if (phase === "wrap") {
      index++;
      if (index === recipe.length) {
        cakes++;
        index = 0;
        displayCake();
        if (cakes === goal) phase = "pot";
        else tray.replaceChildren(...shuffleGameItems([...tray.children], { moveAll: true }));
      }
    } else if (phase === "fill") {
      button.parentElement.classList.add("is-loaded");
      button.remove();
      inPot++;
      if (inPot === goal) phase = "wood";
    } else {
      button.dataset.used = "";
      if (phase === "pot") phase = "fill";
      else if (phase === "wood") {
        logs++;
        if (logs === logCount) phase = "light";
      } else if (phase === "light") phase = "ready";
    }
    paint();
    render();
    if (!reducedMotion.matches) {
      artwork.getAnimations().forEach(a => a.cancel());
      artwork.animate([{ transform: "scale(.94)" }, { transform: "scale(1.025)" }, { transform: "none" }], {
        duration: 220,
        easing: "ease-out",
      });
    }
  }
  cook.addEventListener("click", () => {
    if (phase !== "ready") return;
    phase = "cook";
    render();
    cookTimer = setTimeout(prepareServing, boilTime);
  });

  function prepareServing() {
    phase = "serve";
    paintCake(artwork, "boiling");
    // The largest view is the final tray, bounded by the shorter screen edge.
    const pixels = Math.ceil(Math.min(innerWidth, innerHeight) * devicePixelRatio);
    platterArt.width = platterArt.height = Math.min(1440, Math.max(560, pixels));
    paintCake(platterArt, "platter");
    platter.append(target);
    // A top view gives each cake its own finger-sized area, even on a phone.
    const columns = Math.ceil(Math.sqrt(goal));
    const rows = Math.ceil(goal / columns);
    // Centre the two upper cakes and the single lower cake inside the round rim.
    const spacing = goal === 3 ? 0.33 : 0.75 / columns;
    for (let i = 0; i < goal; i++) {
      const row = Math.floor(i / columns);
      const rowSize = Math.min(columns, goal - row * columns);
      const cake = document.createElement("button");
      cake.type = "button";
      cake.dataset.item = "cooked";
      cake.dataset.number = i + 1;
      cake.style.setProperty("--piece-size", spacing * 100 + "%");
      cake.style.setProperty("--piece-x", ((i % columns) - (rowSize - 1) / 2) * spacing * 100 + "%");
      const y = (row - (rows - 1) / 2) * spacing * 100;
      cake.style.setProperty("--piece-y", y + (goal === 3 ? 4 : i % 2 ? 3 : -3) + "%");
      cake.style.rotate = i % 2 ? "7deg" : "-7deg";
      const icon = document.createElement("canvas");
      icon.width = icon.height = 512;
      paintCake(icon, "wrapped");
      cake.append(icon);
      artwork.parentElement.append(cake);
    }
    render();
  }

  function serveCake(cake) {
    inPot--;
    if (!inPot) {
      clearInterval(clock);
      tick();
    }
    // Keep the same piece and its position when moving it onto the platter.
    cake.disabled = true;
    platter.append(cake);
    if (!reducedMotion.matches) {
      cake.animate([{ transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 230, easing: "ease-out" });
    }
    if (inPot) render();
    else presentPlatter();
  }

  function movePlatter(from, duration) {
    if (reducedMotion.matches) return;
    const to = platter.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    platter.animate(
      [{ transform: "translate(" + x + "px," + y + "px) scale(" + from.width / to.width + ")" }, { transform: "none" }],
      { duration, easing: "cubic-bezier(.22,.78,.22,1)" },
    );
  }

  function presentPlatter() {
    phase = "present";
    const from = platter.getBoundingClientRect();
    finale.hidden = false;
    finale.prepend(platter);
    render();
    finale.focus({ preventScroll: true });
    movePlatter(from, 700);
    // Let the full platter settle in the centre before showing the score.
    revealTimer = setTimeout(
      () => {
        const centred = platter.getBoundingClientRect();
        phase = "done";
        render();
        result.hidden = false;
        movePlatter(centred, 440);
        replay.focus({ preventScroll: true });
      },
      reducedMotion.matches ? 450 : 1120,
    );
  }

  function inTarget(event) {
    const r = target.getBoundingClientRect();
    if (phase === "fill" || phase === "serve") {
      const x = (2 * (event.clientX - r.left)) / r.width - 1;
      const y = (2 * (event.clientY - r.top)) / r.height - 1;
      return x * x + y * y <= 1;
    }
    return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
  }
  function cancelDrag() {
    if (!drag) return;
    ghost.remove();
    drag.button.classList.remove("in-hand");
    target.classList.remove("is-target");
    drag = null;
  }
  view.addEventListener("pointerdown", event => {
    const button = event.target.closest("button[data-item]");
    if (drag || !button || button.disabled || event.button !== 0 || !currentStep()[0]) return;
    drag = { id: event.pointerId, button, x: event.clientX, y: event.clientY };
    button.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moving) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
      if (started === null) {
        started = performance.now();
        clock = setInterval(tick, 100);
      }
      if (feedback) {
        feedback = null;
        hint.textContent = instruction();
        hint.classList.remove("is-error");
      }
      drag.button.classList.add("in-hand");
      drag.moving = true;
      if (!ghost.width) ghost.width = ghost.height = 220;
      const brush = ghost.getContext("2d");
      brush.clearRect(0, 0, ghost.width, ghost.height);
      brush.drawImage(drag.button.querySelector("canvas"), 0, 0, ghost.width, ghost.height);
      dialog.append(ghost);
    }
    // Measure before writing styles. Moving the ghost must not reflow the board.
    const hit = drag.button.dataset.item === currentStep()[0] && inTarget(event);
    ghost.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    target.classList.toggle("is-target", hit);
  });
  view.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    const { button, moving } = drag;
    const hit = moving && inTarget(event);
    cancelDrag();
    if (!moving) feedback = "grab";
    else if (!hit) feedback = "miss";
    else if (button.dataset.item !== currentStep()[0]) {
      penaltySeconds += secondsPerMistake;
      tick();
      feedback = "wrong";
    } else {
      place(button);
      return;
    }
    render();
  });
  for (const name of ["lostpointercapture", "pointercancel"]) {
    view.addEventListener(name, event => {
      if (drag?.id === event.pointerId) cancelDrag();
    });
  }

  function stop(replaying = false) {
    clearInterval(clock);
    clearTimeout(cookTimer);
    clearTimeout(revealTimer);
    cancelDrag();
    platter.getAnimations().forEach(animation => animation.cancel());
    artwork.parentElement.append(target);
    serving.append(platter);
    for (const cake of view.querySelectorAll('[data-item="cooked"], [data-item="wrapped"]')) {
      cake.querySelector("canvas").width = 0;
      cake.remove();
    }
    platterArt.width = 0;
    ghost.width = 0;
    if (!replaying) {
      artwork.width = 0;
      for (const group of [tray, tools]) {
        for (const canvas of group.querySelectorAll("canvas")) canvas.width = 0;
        group.replaceChildren();
      }
    }
    result.hidden = finale.hidden = true;
    view.hidden = true;
  }
  function start() {
    stop(true);
    if (!artwork.width) artwork.width = artwork.height;
    started = feedback = null;
    index = penaltySeconds = elapsedTenths = cakes = inPot = logs = 0;
    for (const place of places.children) {
      place.classList.remove("is-loaded");
    }
    phase = "wrap";
    view.hidden = false;
    if (!tray.children.length) {
      for (const item of ["mold", "leaves", "rice", "beans", "pork", "ties"]) tray.append(makeItem(item));
      tools.append(makeItem("pot"));
      for (let i = 1; i <= logCount; i++) tools.append(makeItem("log", i));
      tools.append(makeItem("match"));
    }
    for (const tool of tools.children) tool.removeAttribute("data-used");
    tray.replaceChildren(...shuffleGameItems([...tray.children]));
    timer.textContent = time(0);
    paint();
    render();
  }
  language.onChange(() => {
    description.textContent = translate(
      "Wrap " + goal + " rice cakes, cook them and serve them on a tray.",
      "Gói " + goal + " chiếc bánh, nhóm bếp nấu rồi vớt bánh ra mâm.",
    );
    if (!view.hidden) render();
  });
  return { start, stop };
}
