function createZodiacGame(view) {
  const board = view.querySelector(".pairs-board");
  const level = view.querySelector(".pairs-level");
  const score = view.querySelector(".pairs-score");
  const count = view.querySelector(".pairs-count");
  const preview = view.querySelector(".pairs-preview");
  const hint = view.querySelector("p");
  const action = view.querySelector("button");
  const compact = !!document.querySelector(".inside.mobile-scene");
  const animals = [
    ["mouse", "Rat", "Tý"],
    ["buffalo", "Buffalo", "Sửu"],
    ["tiger", "Tiger", "Dần"],
    ["cat", "Cat", "Mão"],
    ["dragon", "Dragon", "Thìn"],
    ["snake", "Snake", "Tỵ"],
    ["horse", "Horse", "Ngọ"],
    ["goat", "Goat", "Mùi"],
    ["monkey", "Monkey", "Thân"],
    ["rooster", "Rooster", "Dậu"],
    ["dog", "Dog", "Tuất"],
    ["pig", "Pig", "Hợi"],
  ];
  const suits = [
    ["paper", "Apricot", "Mai vàng"],
    ["zodiac", "Jade", "Ngọc bích"],
    ["paper", "Peach", "Đào hồng"],
    ["zodiac", "Moon", "Trăng xuân"],
  ];
  const firstSize = 5;
  const lastSize = 9;
  const pointsPerLevel = 200;
  const maxScore = pointsPerLevel * (lastSize - firstSize + 1);
  let completedScore = 0;

  let first, second, lastMatch, coverTimer, pairTimer, total, pairs, moves, size;

  function face(id) {
    const suit = Math.floor(id / animals.length);
    const art = document.createElement("span");
    art.className = "pair-image";
    art.dataset.suit = suit;
    const img = new Image();
    img.alt = "";
    img.draggable = false;
    const [name] = animals[id % animals.length];
    const [collection] = suits[suit];
    img.src = gameAnimalURL(collection, name, compact);
    art.append(img);
    return art;
  }
  function nameOf(card) {
    const id = Number(card.dataset.face);
    const [, en, vi] = animals[id % animals.length];
    const [, suitEn, suitVi] = suits[Math.floor(id / animals.length)];
    return translate(en, vi) + " · " + translate(suitEn, suitVi);
  }
  function label(card) {
    const number = translate("Card ", "Thẻ ") + card.dataset.index;
    const name = card.classList.contains("revealed")
      ? nameOf(card)
      : card === first
        ? translate("Selected", "Đang chọn")
        : translate("Face down", "Đang úp");
    card.setAttribute("aria-label", number + " · " + name);
  }
  // Each mistake adds a turn to the minimum needed to clear this board.
  // On completion the fraction is exactly matches / turns played.
  function levelScore() {
    const misses = moves - pairs;
    return Math.round((pointsPerLevel * pairs) / (total + misses));
  }
  function update() {
    level.textContent = translate("Level ", "Cấp ") + (size - firstSize + 1) + " · " + size + "×" + size;
    const points = levelScore();
    score.textContent = translate("Score ", "Điểm ") + (completedScore + points) + "/" + maxScore;
    count.firstElementChild.textContent = pairs + "/" + total + translate(" pairs", " cặp");
    count.lastElementChild.textContent = moves + translate(moves === 1 ? " turn" : " turns", " lượt");
    const complete = pairs === total;
    action.textContent =
      complete && size < lastSize ? translate("Next level", "Cấp tiếp theo") : translate("Play again", "Chơi lại");
    if (complete) {
      const message = size === lastSize
        ? translate("All levels cleared!", "Đã qua cả 5 cấp!")
        : translate("All pairs found!", "Đã ghép đủ cặp!");
      hint.textContent = message + translate(` +${points} points`, ` +${points} điểm`);
    } else if (lastMatch) {
      hint.textContent = translate("Matched! ", "Đúng cặp! ") + nameOf(lastMatch);
    } else if (second) {
      hint.textContent = translate("Not a match. Remember both positions!", "Chưa trùng. Nhớ vị trí hai thẻ nhé!");
    } else if (first) {
      hint.textContent = first.classList.contains("revealed")
        ? nameOf(first)
        : translate("Find the other copy.", "Tìm thẻ còn lại của cặp này.");
    } else {
      hint.textContent =
        size === firstSize
          ? translate("Flip two cards with the same animal.", "Lật hai thẻ có cùng con giáp.")
          : translate("Match both the animal and its design.", "Ghép đúng con giáp và cả kiểu hình.");
    }
  }
  function resetTurns() {
    clearTimeout(coverTimer);
    clearTimeout(pairTimer);
    first = second = lastMatch = null;
  }
  function deal() {
    resetTurns();
    total = Math.floor((size * size) / 2);
    moves = pairs = 0;
    const ids = [];
    for (let suit = 0; ids.length < total; suit++) {
      const batch = animals.map((_, i) => suit * animals.length + i);
      ids.push(...shuffleGameItems(batch).slice(0, total - ids.length));
    }
    const deck = shuffleGameItems([...ids, ...ids]);
    // Keep a fixed bronze drum at the centre of odd boards. Every card has a twin.
    if (size % 2) deck.splice(total, 0, null);
    board.replaceChildren();
    board.style.setProperty("--size", size);
    deck.forEach((id, index) => {
      if (id === null) {
        const drum = document.createElement("span");
        drum.className = "pair-drum";
        drum.setAttribute("aria-hidden", "true");
        board.append(drum);
        return;
      }
      const card = document.createElement("button");
      card.type = "button";
      card.dataset.face = id;
      card.dataset.index = index + 1;
      card.append(face(id));
      label(card);
      board.append(card);
    });
    preview.replaceChildren();
    update();
  }

  function flip(card) {
    if (!card || card.disabled || second || card === first) return;
    lastMatch = null;
    card.classList.add("revealed");
    label(card);
    preview.replaceChildren(face(Number(card.dataset.face)));
    if (!first) {
      first = card;
      first.classList.add("picked");
      // Cover the first picture but keep the choice marked for a slower player.
      coverTimer = setTimeout(() => {
        first.classList.remove("revealed");
        label(first);
        preview.replaceChildren();
        update();
      }, 1700);
    } else {
      clearTimeout(coverTimer);
      moves++;
      first.classList.add("revealed");
      first.classList.remove("picked");
      label(first);
      if (first.dataset.face === card.dataset.face) {
        pairs++;
        lastMatch = card;
        first.disabled = card.disabled = true;
        first = null;
        if (pairs === total) action.focus({ preventScroll: true });
      } else {
        second = card;
        pairTimer = setTimeout(() => {
          const missed = [first, second];
          first = second = null;
          missed.forEach(item => {
            item.classList.remove("revealed");
            label(item);
          });
          preview.replaceChildren();
          update();
        }, 1000);
      }
    }
    update();
  }
  board.addEventListener("click", event => flip(event.target.closest("button")));
  action.addEventListener("click", () => {
    if (pairs === total) {
      if (size === lastSize) return start();
      completedScore += levelScore();
      size++;
    }
    deal();
  });
  language.onChange(() => {
    if (view.hidden) return;
    board.querySelectorAll("button").forEach(label);
    update();
  });
  function start() {
    view.hidden = false;
    size = firstSize;
    completedScore = 0;
    deal();
  }
  return {
    start,
    stop() {
      resetTurns();
      view.hidden = true;
      board.replaceChildren();
      preview.replaceChildren();
    },
  };
}
