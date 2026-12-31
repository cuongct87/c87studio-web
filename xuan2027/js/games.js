// Only the two stage mascots lack individual roadside sprites.
function gameAnimalURL(collection, name, compact) {
  const roadside = compact && collection === "paper" && name !== "horse" && name !== "goat";
  const folder = roadside ? "mobile" : collection;
  return "images/" + folder + "/" + name + (folder === "zodiac" ? ".webp?v=2" : ".webp");
}

function shuffleGameItems(items, { moveAll = false } = {}) {
  for (let i = items.length - 1; i > 0; i--) {
    // Excluding i gives a single cycle (Sattolo): every ingredient moves.
    const j = Math.floor(Math.random() * (moveAll ? i : i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

(() => {
  const launch = document.querySelector(".games-launch");
  if (window.TET_CONFIG?.gamesEnabled === false) {
    launch.remove();
    document.getElementById("games").remove();
    document.getElementById("game-code").remove();
    return;
  }
  const games = lazyPopup("games", createGames);
  const scripts = document.getElementById("game-code").content;
  const label = launch.querySelector("span");

  // Fetch classic scripts only on first use, even when opened directly from disk.
  // Remove successful entries from the queue so a retry loads only what failed.
  function load(source) {
    return new Promise(resolve => {
      const script = document.createElement("script");
      script.src = source.getAttribute("src");
      script.onload = () => {
        source.remove();
        script.remove();
        resolve(true);
      };
      script.onerror = () => {
        script.remove();
        resolve(false);
      };
      document.head.append(script);
    });
  }
  launch.addEventListener("click", async () => {
    if (launch.hasAttribute("aria-busy")) return;
    if (scripts.childElementCount) {
      launch.setAttribute("aria-busy", "true");
      const timer = setTimeout(() => (label.textContent = translate("Loading…", "Đang tải…")), 150);
      const loaded = await Promise.all(Array.from(scripts.children, load));
      clearTimeout(timer);
      launch.removeAttribute("aria-busy");
      if (loaded.includes(false)) {
        label.textContent = translate("Retry games", "Tải lại trò chơi");
        return;
      }
      label.textContent = translate("TẾT MINI GAMES", label.dataset.vi);
    }
    if (!document.querySelector("dialog[open]")) games.open(launch);
  });
})();

function createGames(dialog) {
  const title = dialog.querySelector("h2");
  const back = dialog.querySelector(".games-back");
  const picker = dialog.querySelector(".game-picker");
  const choices = picker.querySelectorAll(".game-choice");
  const views = {
    ink: createCalligraphy(dialog.querySelector(".ink-game")),
    cake: createBanhChung(dialog.querySelector(".cake-game")),
    zodiac: createZodiacGame(dialog.querySelector(".zodiac-game")),
  };
  let choice;

  function updateTitle() {
    title.textContent = choice
      ? choice.querySelector("strong").textContent
      : translate("Tết Mini Games", "Mini Game Tết");
  }
  function showPicker() {
    const previous = choice;
    if (previous) views[previous.dataset.game].stop();
    choice = null;
    picker.hidden = false;
    back.hidden = true;
    updateTitle();
    if (dialog.open) previous?.focus({ preventScroll: true });
  }

  const popup = createEnvelopePopup(dialog, showPicker);
  language.onChange(updateTitle);
  function play(button) {
    choice = button;
    picker.hidden = true;
    back.hidden = false;
    updateTitle();
    views[button.dataset.game].start();
    title.focus({ preventScroll: true });
  }
  choices.forEach(button => {
    button.addEventListener("click", () => popup.changePage(() => play(button)));
  });
  const returnToMenu = () => popup.changePage(showPicker);
  back.addEventListener("click", returnToMenu);
  dialog.querySelector(".cake-other").addEventListener("click", returnToMenu);
  dialog.querySelector(".cake-result .popup-close").addEventListener("click", popup.close);
  dialog.querySelector(".cake-again").addEventListener("click", () => popup.changePage(() => play(choice)));
  dialog.addEventListener("close", () => {
    if (!dialog.open) showPicker();
  });
  return popup;
}
