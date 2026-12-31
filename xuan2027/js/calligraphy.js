function createCalligraphy(view) {
  const model = view.querySelector(".ink-model canvas");
  const pad = view.querySelector(".ink-copy canvas");
  const hint = view.querySelector(".ink-copy span");
  const level = view.querySelector(".ink-level");
  const status = view.querySelector(".ink-status");
  const undo = view.querySelector(".ink-undo");
  const clear = view.querySelector(".ink-clear");
  const score = view.querySelector(".ink-score");
  const next = view.querySelector(".ink-next");
  const boardWidth = pad.width;
  let ctx, sample, sampleDistances;
  // Outlined brushwork in a 360 × 240 writing box. The seal and guides are
  // outside the canvas, so the player is graded only on the actual strokes.
  const words = [
    [
      "An",
      `M26 193Q46 200 87 142Q130 84 158 36Q168 25 179 39Q171 74 166 126
      Q161 173 180 175Q196 179 216 146Q196 194 166 196Q135 196 145 128
      L155 63Q120 112 87 166Q40 227 26 193Z
      M35 158Q32 145 60 137Q118 121 192 114Q169 124 95 141Q48 151 35 158Z
      M196 119Q205 98 226 108L208 151Q262 80 274 108Q278 115 260 145
      Q236 192 331 124Q280 183 251 174Q229 168 251 125Q231 135 204 179
      Q194 188 184 175Z`,
    ],
    [
      "Vui",
      `M21 98C24 56 104 21 99 62Q83 128 91 171Q120 112 184 36
      Q200 22 206 41C158 80 123 133 97 193Q87 208 74 192Q57 161 80 63Q65 58 21 98Z
      M165 120Q191 92 184 118C145 209 179 175 223 111Q239 94 241 116
      C212 169 205 193 262 141Q192 227 201 159C165 211 123 201 165 120Z
      M253 128Q285 89 281 120C248 175 251 182 340 123Q194 248 253 128Z
      M279 83C274 73 304 50 308 64Q307 79 279 83Z`,
    ],
    [
      "Lộc",
      `M60 160C25 81 168 -4 173 51Q175 90 97 125L97 114Q154 82 160 50
      C154 24 64 91 60 160Z
      M115 64Q128 60 130 80Q119 138 56 184Q109 169 170 193Q209 209 233 182
      Q203 224 142 205Q69 184 34 205Q16 194 43 180Q100 149 115 64Z
      M209 108C181 85 124 146 148 169C172 193 232 128 209 108ZM199 116C205 133 171 166 162 162C151 153 186 106 199 116Z
      M160 93L196 63Q204 59 210 68L220 94L199 79Z
      M174 181Q181 173 189 179Q189 191 179 190Q169 190 174 181Z
      M270 134C302 88 237 96 219 151Q208 218 331 121Q232 178 239 152Q251 121 271 116Z`,
    ],
    [
      "Tâm",
      `M32 82Q35 59 93 50Q171 33 216 41Q237 49 210 52Q110 57 32 82Z
      M113 64Q130 48 138 67Q103 107 81 192Q65 211 58 186Q78 111 113 64Z
      M166 125Q156 107 131 129Q88 175 116 194Q130 197 150 170Q146 216 194 161
      Q151 192 184 131Q186 120 174 119ZM159 134Q139 174 125 178Q120 166 136 149Q146 136 159 134Z
      M130 111L166 81Q174 77 180 86L191 111L169 97Z
      M192 132Q208 111 216 123L202 154Q256 87 244 141L238 154Q295 89 287 130
      Q259 199 341 143Q245 232 264 159L274 137Q248 155 229 187Q217 196 214 181
      L231 138Q203 161 189 188Q175 194 173 183Z`,
    ],
    [
      "Thọ",
      `M24 89C39 44 202 13 207 39Q208 47 182 47Q103 53 24 89Z
      M94 75Q114 53 122 69Q77 127 60 193Q47 208 40 189Q57 123 94 75Z
      M103 125C142 31 237 15 148 113L122 134L112 158C153 104 203 83 169 149
      Q149 188 209 144C147 218 128 182 164 127Q138 142 107 185Q89 201 86 181ZM123 118C146 99 168 70 169 63Q151 70 123 118Z
      M272 106C232 82 171 168 211 186Q238 199 275 147Q296 109 272 106ZM259 118C235 112 199 194 232 169C248 159 267 130 259 118Z
      M242 120Q248 101 263 119Q280 145 338 98Q271 175 242 120Z
      M218 206Q228 191 237 201Q238 213 219 216Z`,
    ],
    [
      "Phúc",
      `M27 121C-4 42 196 -13 141 67Q112 104 54 124L60 110C133 77 166 22 84 53Q29 76 27 121Z
      M65 74Q77 59 87 70L48 198Q35 221 28 199Z
      M95 131C139 2 231 18 133 112L111 132L101 153Q162 86 144 135Q118 192 170 150
      Q114 217 119 169L134 136Q111 155 92 187Q82 196 77 181ZM120 109C147 85 167 56 166 54Q157 49 120 109Z
      M176 125Q198 99 194 126Q151 217 222 124Q243 97 241 119Q199 194 254 143
      Q198 221 205 162Q136 230 176 125Z
      M201 99Q227 63 240 74Q242 82 201 99Z
      M295 139Q335 84 268 116Q240 135 239 170Q250 211 353 123
      Q263 183 259 162Q262 138 298 121Z`,
    ],
    [
      "Xuân",
      `M19 107C41 41 79 29 81 85Q83 162 106 177Q122 192 168 182
      C113 214 74 200 69 151L61 76Q52 60 19 107Z
      M15 177C45 206 112 39 151 33Q174 29 166 58C129 40 24 262 15 177Z
      M123 112Q143 93 140 112C105 193 132 169 174 107Q189 95 186 112C164 158 158 179 197 140
      Q145 209 152 154C115 202 91 184 123 112Z
      M235 114C213 96 161 166 187 180Q199 188 221 154Q217 207 261 145
      Q225 176 250 118Q253 101 242 106ZM230 123Q206 166 198 165Q199 141 230 123Z
      M202 99L236 71Q242 66 248 74L258 99L238 85Z
      M260 122Q275 97 282 111L269 145C308 93 327 94 313 125C278 193 323 149 348 130
      Q276 217 287 156L302 120Q281 137 260 175Q245 191 242 176Z`,
    ],
    [
      "Khang",
      `M23 112Q37 70 76 50Q99 42 84 76Q52 152 47 186Q38 200 29 180L66 72Z
      M56 124C104 82 127 26 150 45Q157 51 141 59L69 119
      C86 197 116 198 165 187Q80 233 56 124Z
      M97 110C139 20 201 21 135 96L110 120L102 145C139 90 165 88 145 131Q126 174 162 139
      Q113 198 121 153L137 118Q118 130 99 165Q87 179 81 165ZM113 104Q154 61 151 52Q137 59 113 104Z
      M198 109C173 93 131 158 154 170Q166 177 184 147Q180 193 216 139Q189 167 210 114
      Q213 96 203 104ZM195 118Q172 159 165 155Q163 140 195 118Z
      M218 110Q235 90 234 108L220 140Q275 70 258 120Q229 180 269 137
      C235 197 217 165 247 117Q230 129 210 167Q199 180 194 162Z
      M303 111C288 82 226 166 266 165Q278 166 296 141L287 167C210 206 236 237 277 210
      Q305 190 321 109Q317 97 303 111ZM299 119Q278 152 269 151Q268 139 299 119ZM283 179Q263 208 250 205Q248 196 283 179Z
      M284 171Q329 146 349 124Q330 153 284 179Z`,
    ],
    [
      "Thịnh",
      `M27 84C37 47 188 19 184 43Q180 50 131 53Q73 61 27 84Z
      M89 70Q103 50 111 68Q72 115 53 189Q42 213 33 189Q44 133 89 70Z
      M91 128C136 9 215 15 137 104L107 133L97 157Q161 70 147 128C109 200 156 151 174 130
      Q108 222 119 164L134 125Q112 147 92 182Q79 199 74 182ZM107 117Q161 60 154 53Q141 54 107 117Z
      M168 121Q188 101 188 117Q146 211 206 134Q126 241 168 121Z
      M181 90Q179 79 201 67Q216 78 181 90Z
      M151 205Q174 184 169 205Q160 218 151 211Z
      M203 120Q224 96 220 118L207 151C248 92 270 91 249 133Q218 196 265 142
      Q201 224 225 153L239 124Q209 155 198 182Q185 195 181 179Z
      M258 117C303 7 385 18 299 106L270 132L262 153Q332 64 309 129
      Q273 207 351 134Q268 232 281 161L298 123Q276 142 253 184Q238 199 236 181ZM273 114Q329 56 321 52Q304 60 273 114Z`,
    ],
    [
      "Vượng",
      `M17 109Q36 54 63 57Q75 58 66 85Q55 127 58 151C81 100 121 25 143 42
      Q154 49 137 56Q97 83 62 175Q51 194 41 167Q36 139 51 76Z
      M107 111Q129 88 122 112C91 189 114 154 150 102Q165 87 163 109Q129 181 169 134
      Q120 201 131 142Q74 212 107 111Z
      M149 99Q172 98 174 71Q186 69 181 85Q175 103 153 108Z
      M209 100C179 81 138 155 167 168C197 180 232 105 209 100ZM201 111C190 99 160 157 177 155C187 154 208 116 201 111Z
      M196 108C211 111 223 88 222 75Q237 68 234 85Q227 111 196 116Z
      M167 192Q168 181 184 179Q190 192 171 198Z
      M225 107Q242 90 239 106L226 136C272 71 283 92 262 132Q245 166 277 133
      Q222 206 241 142L255 112Q236 130 217 164Q203 176 202 161Z
      M308 105C288 80 236 165 273 164Q288 161 301 140L292 164C208 203 233 240 281 209
      Q314 185 327 102Q317 91 308 105ZM303 116Q284 151 275 149Q274 136 303 116ZM287 178Q268 209 253 205Q251 195 287 178Z
      M288 168Q327 146 351 116Q334 151 290 177Z`,
    ],
  ];
  let word = 0;
  let total = 0;
  let pointer = null;
  let strokes = [];
  let grade = null;

  function targetScore() {
    return 40 + word * 3;
  }
  function refresh() {
    const [name] = words[word];
    const passed = grade !== null && grade >= targetScore();
    const last = word === words.length - 1;
    level.textContent = translate("Level ", "Cấp ") + (word + 1) + "/" + words.length;
    view.querySelector(".ink-word").textContent = name;
    model.setAttribute("aria-label", translate("Model", "Chữ mẫu") + " · " + name);
    undo.disabled = clear.disabled = score.disabled = strokes.length === 0;
    hint.hidden = !!strokes.length;
    score.hidden = passed;
    next.hidden = !passed;
    next.textContent = last ? translate("Play again", "Chơi lại") : translate("Next level", "Cấp tiếp");
    status.classList.toggle("is-passed", passed);
    status.classList.toggle("is-retry", grade !== null && !passed);
    const goal = translate("Goal " + targetScore(), "Cần " + targetScore() + " điểm");
    if (!passed) {
      status.textContent =
        (grade === null ? translate("Copy the model", "Viết theo mẫu") : grade + "/100") + " · " + goal;
    } else {
      const message = last
        ? translate("Total ", "Tổng ") + (total + grade) + "/" + words.length * 100
        : translate("Level passed!", "Qua cấp!");
      status.textContent = grade + "/100 · " + message;
    }
  }
  function reset() {
    pointer = null;
    strokes = [];
    grade = null;
    ctx.clearRect(0, 0, pad.width, pad.height);
    refresh();
  }

  function showWord() {
    reset();
    sample = sampleDistances = null;
    const brush = model.getContext("2d");
    brush.setTransform(2, 0, 0, 2, 0, 0);
    brush.clearRect(0, 0, 360, 240);
    brush.fillStyle = "#321611";
    // Paint separate strokes over each other. Joined subpaths form counters.
    for (const path of words[word][1].split(/\s+(?=M)/)) brush.fill(new Path2D(path), "evenodd");
  }

  function line(from, to) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.lineWidth = (to.width + from.width) / 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#321611";
    ctx.stroke();
  }
  function draw(event) {
    const rect = pad.getBoundingClientRect();
    const stroke = strokes[strokes.length - 1];
    const prev = stroke[stroke.length - 1];
    const x = ((event.clientX - rect.left) * pad.width) / rect.width;
    const y = ((event.clientY - rect.top) * pad.height) / rect.height;
    const distance = prev ? Math.hypot(x - prev.x, y - prev.y) : 0;
    if (prev && distance < 1) return;
    const weight =
      event.pointerType === "pen"
        ? 6 + event.pressure * 38
        : 31 - 19 * Math.min(1, distance / (Math.max(5, event.timeStamp - (prev?.time || 0)) * 3));
    const point = { x, y, width: prev ? prev.width * 0.6 + weight * 0.4 : 13, time: event.timeStamp };
    stroke.push(point);
    line(prev || point, point);
  }
  pad.addEventListener("pointerdown", event => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    strokes.push([]);
    grade = null;
    draw(event);
    refresh();
  });
  pad.addEventListener("pointermove", event => {
    if (event.pointerId === pointer) draw(event);
  });
  pad.addEventListener("pointerup", event => {
    if (event.pointerId !== pointer) return;
    draw(event);
    pointer = null;
  });
  pad.addEventListener("lostpointercapture", event => {
    if (event.pointerId === pointer) pointer = null;
  });
  undo.addEventListener("click", () => {
    pointer = null;
    strokes.pop();
    grade = null;
    ctx.clearRect(0, 0, pad.width, pad.height);
    for (const stroke of strokes) stroke.forEach((point, i) => line(stroke[i - 1] || point, point));
    refresh();
  });
  clear.addEventListener("click", reset);
  next.addEventListener("click", () => {
    if (grade === null || grade < targetScore()) return;
    if (word === words.length - 1) {
      word = total = 0;
    } else {
      total += grade;
      word++;
    }
    showWord();
  });

  // Centre both ink silhouettes at the same scale, preserving the aspect ratio.
  const width = 120,
    height = 80;
  const small = document.createElement("canvas");
  small.width = width;
  small.height = height;
  function silhouette(source) {
    const c = small.getContext("2d", { willReadFrequently: true });
    c.clearRect(0, 0, width, height);
    c.drawImage(source, 0, 0, width, height);
    const pixels = c.getImageData(0, 0, width, height).data;
    let left = width,
      right = 0,
      top = height,
      bottom = 0;
    for (let i = 0; i < pixels.length / 4; i++) {
      if (pixels[i * 4 + 3] < 60) continue;
      const x = i % width,
        y = Math.floor(i / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    if (right - left < 9 || bottom - top < 6) return [];
    const scale = Math.min((width - 6) / (right - left + 1), (height - 6) / (bottom - top + 1));
    c.clearRect(0, 0, width, height);
    c.drawImage(
      source,
      (width - (left + right + 1) * scale) / 2,
      (height - (top + bottom + 1) * scale) / 2,
      width * scale,
      height * scale,
    );
    const ink = c.getImageData(0, 0, width, height).data;
    const points = [];
    for (let i = 0; i < width * height; i++) if (ink[i * 4 + 3] >= 60) points.push(i);
    return points;
  }
  // A two-pass distance transform gives partial credit for nearby strokes.
  // Measure both directions to penalise missing ink as well as extra ink.
  function distances(target, d) {
    d.fill(999);
    for (const i of target) d[i] = 0;
    for (const step of [1, -1]) {
      const row = step * width;
      for (let i = step === 1 ? width : d.length - width - 1; i >= 0 && i < d.length; i += step) {
        const x = i % width;
        if (x === 0 || x === width - 1 || !d[i]) continue;
        d[i] = Math.min(
          d[i],
          d[i - step] + 1,
          d[i - row] + 1,
          d[i - row + 1] + Math.SQRT2,
          d[i - row - 1] + Math.SQRT2,
        );
      }
    }
    return d;
  }
  function closeness(points, d) {
    // On the 120 × 80 grid, allow a little edge jitter without letting
    // broad loops collect credit from multiple neighbouring strokes.
    const toleranceSquared = 1.5;
    return points.reduce((sum, i) => sum + 1 / (1 + (d[i] * d[i]) / toleranceSquared), 0) / points.length;
  }
  const writtenDistances = new Float32Array(width * height);
  score.addEventListener("click", () => {
    if (pointer !== null || !strokes.length) return;
    // A retry changes only the player's ink. Keep the model's distance map.
    sample ??= silhouette(model);
    sampleDistances ??= distances(sample, new Float32Array(width * height));
    const written = silhouette(pad);
    // Leave room for brush pressure, but don't reward filling the whole board.
    const coverage = written.length ? Math.min(1, (1.6 * sample.length) / written.length) : 0;
    grade = 0;
    if (coverage) {
      const precision = closeness(written, sampleDistances);
      const recall = closeness(sample, distances(written, writtenDistances));
      grade = Math.round(100 * coverage * precision * recall);
    }
    refresh();
  });
  language.onChange(() => {
    if (!view.hidden) refresh();
  });
  return {
    start() {
      word = total = 0;
      view.hidden = false;
      pad.width = model.width = boardWidth;
      ctx = pad.getContext("2d");
      showWord();
    },
    stop() {
      pointer = null;
      strokes = [];
      sample = sampleDistances = null;
      pad.width = model.width = 0;
      view.hidden = true;
    },
  };
}
