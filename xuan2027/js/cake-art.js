// The board and ingredient tiles share the same top-down pieces.
function paintCake(canvas, item) {
  const c = canvas.getContext("2d");
  const scale = canvas.width / 280;
  c.setTransform(scale, 0, 0, scale, 140 * scale, 140 * scale);
  c.clearRect(-140, -140, 280, 280);
  const round = Math.PI * 2;
  function gradient(a, b, ...colors) {
    const g = c.createLinearGradient(a, a, b, b);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function box(x, y, w, h, r, fill, edge, weight = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = weight;
      c.stroke();
    }
  }
  function path(data, fill, stroke, thickness = 1) {
    const shape = new Path2D(data);
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = thickness;
      c.stroke(shape);
    }
  }
  function quarterTurns(piece) {
    c.save();
    for (let i = 0; i < 4; i++) {
      piece();
      c.rotate(Math.PI / 2);
    }
    c.restore();
  }
  function mat() {
    c.save();
    c.beginPath();
    c.arc(0, 0, 133, 0, round);
    c.fillStyle = gradient(-115, 115, "#ae5414", "#ffda81", "#c86d1a");
    c.fill();
    c.clip();
    c.rotate(0.52);
    for (let y = -128; y < 132; y += 8) {
      c.fillStyle = "#7e340d80";
      c.fillRect(-132, y, 264, 1.5);
      for (let x = -140 + (y % 16); x < 135; x += 16) {
        box(x, y - 4, 7, 8, 1, "#ffde926b");
      }
    }
    for (const radius of [131, 127, 122]) {
      c.beginPath();
      c.arc(0, 0, radius, 0, round);
      c.strokeStyle = radius === 127 ? "#fbc565" : "#843c0d";
      c.lineWidth = 3;
      c.stroke();
    }
    c.restore();
  }
  function mold() {
    quarterTurns(() => {
      box(-106, -106, 212, 22, 3, gradient(-101, 6, "#984012", "#ec9940", "#a84a12"), "#75330a", 2);
      box(-106, -106, 212, 13, 2, gradient(-103, 3, "#ed983b", "#ffda8b", "#efa448"), "#ffdb88");
      path("M-100 -100 Q-40 -95 15 -100T104 -99M-79 -104Q0 -100 60 -104", null, "#9745127d", 1.6);
      box(-103, -103, 6, 6, 1, "#af5716");
    });
  }
  function leaf() {
    path(
      "M0 -130Q-105 -31 -42 69Q-13 106 0 112Q85 56 50 -39Q40 -73 0 -130",
      gradient(-90, 85, "#054323", "#71a82b", "#246717", "#083c29"),
      "#164112",
      2,
    );
    for (let y = -92; y < 101; y += 7) {
      const w = 52 * Math.sin((y + 115) * 0.0137);
      path("M" + -w + " " + (y - 24) + "L0 " + y + "L" + w + " " + (y - 24), null, "#ebf58345", 1.8);
    }
    path("M1 -121L4 136H-4Z", "#c8df5c");
  }
  function lining() {
    quarterTurns(() => {
      c.save();
      c.translate(0, -52);
      c.scale(0.93, 0.62);
      leaf();
      c.restore();
    });
    box(-85, -85, 170, 170, 9, gradient(-90, 68, "#125420", "#5d9422", "#143f11"), "#a7cb42");
    for (let y = -80; y < 85; y += 7) {
      path("M-83 " + y + "h166", null, "#e3f67738", 1.4);
    }
  }
  // Keep the grains in place as the layers are added.
  function grains(rice, radius, taper) {
    const base = rice ? "#e6bf77" : "#d58914";
    const colors = rice ? ["#fff9d6", "#fff7be", "#ffefb2", "#fffce8"] : ["#ffdb36", "#ffea66", "#ffbe14", "#ffcc0d"];
    c.save();
    box(-radius, -radius, radius * 2, radius * 2, taper, base);
    c.clip();
    for (let y = -radius; y <= radius + 4; y += 5) {
      for (let x = -radius; x <= radius + 4; x += 6) {
        const angle = Math.sin(x * 124 + y * 113) * 3;
        c.beginPath();
        c.ellipse(x + angle, y + Math.sin(x + y), rice ? 5 : 3.8, rice ? 2.55 : 3.5, angle, 0, round);
        c.fillStyle = colors[Math.floor(Math.abs(angle) * 7) % 4];
        c.fill();
        c.strokeStyle = "#a758144d";
        c.lineWidth = 0.65;
        c.stroke();
      }
    }
    c.restore();
  }
  function pork() {
    c.save();
    c.rotate(-0.35);
    for (let i = -1; i <= 1; i++) {
      c.save();
      c.translate(i * 29, i * 4);
      c.rotate(i * 0.12);
      box(-15, -49, 29, 94, 8, "#ffd8b7", "#9c3717", 2);
      path("M-12 -43Q-7 -50 4 -44C-4 -15 16 -3 5 12S10 36 2 40H-10Z", "#c4442e");
      path("M11 -43Q3 -21 12 4L11 41", null, "#df6951", 4);
      path("M-10 17Q-7 4 -10 -15T-6 -40", null, "#ff9680", 1.8);
      c.restore();
    }
    c.restore();
  }
  function cord() {
    c.lineCap = "round";
    for (const offset of [-35, 35]) {
      const knot = "M" + offset + " -87v174";
      path(knot, null, "#17371788", 14);
      path(knot, null, "#e7ac39", 10);
      path(knot, null, "#ffe393", 6);
      path(knot, null, "#fff7b8", 2);
    }
  }
  function wrapped(tied) {
    box(-89, -83, 178, 180, 17, "#11411c", "#183c0d", 2);
    box(-89, -89, 178, 178, 16, gradient(-87, 80, "#135222", "#92bc36", "#135c1b", "#08371f"), "#adc65a", 2);
    for (let x = -82; x <= 82; x += 4) {
      path("M" + x + " -79v158", null, "#eaff832b");
    }
    path("M-82 -80L-3 -3L84 -83M-80 82L-3 -3L83 82", null, "#082d18a8", 3);
    path("M-84 82L48 -88H67L-66 88Z", "#21652088", "#c7d85179");
    if (tied) {
      cord();
      c.rotate(Math.PI / 2);
      cord();
      c.rotate(-Math.PI / 2);
      box(-41, -41, 13, 13, 4, "#ffe59b", "#c48228");
      path(
        "M-35 -36Q-15 -71 -7 -58Q-2 -48 -35 -36Q-72 -48 -67 -57Q-61 -69 -35 -36L-57 -18M-35 -36L-13 -18",
        null,
        "#ffe39b",
        5,
      );
    }
  }

  function ellipse(x, y, w, h, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, round);
    c.fill();
  }
  function ring(radius, color, width) {
    c.beginPath();
    c.arc(0, 0, radius, 0, round);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function boilingPot() {
    for (const side of [-1, 1]) {
      box(side * 112 - 22, -34, 44, 68, 15, "#9b4515", "#5a210d", 2);
      box(side * 112 - 20, -32, 40, 62, 13, gradient(-34, 33, "#ffe19c", "#d47c33", "#8b390e"));
      c.clearRect(side * 121 - 7, -22, 14, 44);
      box(side * 121 - 7, -22, 14, 44, 6, "#77300e57", "#64300f", 2);
    }
    ellipse(0, 4, 114, 114, "#61250e");
    ring(108, gradient(-108, 108, "#fff7b2", "#fd9f45", "#933207", "#ffdf92", "#d65911"), 15);
    ring(114, "#76370b", 1.8);
    ring(111, "#ffe18d", 1.5);
    ring(102, "#612617", 6);
    const water = c.createRadialGradient(-10, -15, 12, 0, 0, 101);
    water.addColorStop(0, "#82d7b9");
    water.addColorStop(0.78, "#308e7b");
    water.addColorStop(1, "#155150");
    ellipse(0, 0, 100, 100, water);
    for (let i = 0; i < 46; i++) {
      const angle = i * 2.4,
        r = 70 + ((i * 7) % 24);
      const x = r * Math.cos(angle),
        y = r * Math.sin(angle),
        size = 2 + (i % 5);
      ellipse(x, y, size, size, "#b7ffdb88");
      ellipse(x - 0.3, y + 0.2, size * 0.8, size * 0.8, "#38877b");
      ellipse(x - 0.9, y - 1, size * 0.38, size * 0.25, "#fffdd7");
    }
  }
  function blossom(x, y, size) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    ellipse(0, 2, 11, 10, "#60090070");
    for (let i = 0; i < 5; i++) {
      c.rotate(round / 5);
      path(
        "M0 1C-12 -7 -4 -15 0 -12C6 -14 10 -5 0 1",
        gradient(-4, 1, "#ffef8b", "#ffb310", "#dc4603"),
        "#ffe687",
        0.35,
      );
    }
    ellipse(0, 0, 2.4, 2.4, "#ae2500");
    for (let i = 0; i < 9; i++) {
      c.rotate(round / 9);
      ellipse(0, -3, 0.66, 0.66, "#fff5b2");
    }
    c.restore();
  }
  function platter() {
    const gilding = gradient(-109, 112, "#954309", "#ffe598", "#d07c18", "#ffeba4", "#ae4b0b", "#fff196");
    const lacquer = c.createRadialGradient(-24, -40, 6, 0, 0, 120);
    lacquer.addColorStop(0, "#e9461b");
    lacquer.addColorStop(0.76, "#b20c06");
    lacquer.addColorStop(1, "#660403");
    ellipse(0, 3, 135, 135, "#600800");
    ellipse(0, 0, 135, 135, gilding);
    ellipse(0, 0, 131, 131, "#930b05");
    ellipse(0, 0, 117, 117, lacquer);
    ring(133, "#ffea9e", 0.8);
    ring(129, "#ffbd64", 0.7);
    ring(118, gilding, 2.7);
    ring(113, "#ffc975", 0.65);
    // Gold key-pattern rim around the red lacquer serving tray.
    c.save();
    for (let i = 0; i < 60; i++) {
      c.rotate(round / 60);
      path("M-6.6 -121L-5.6 -121V-127H3V-123H-1.8V-125M5.3 -127V-121H6.6", null, "#ffce76", 0.92);
    }
    c.restore();
    for (const angle of [-0.37, 2.82]) {
      c.save();
      c.rotate(angle);
      path("M-84 -52Q-6 -99 66 -72", null, "#fea939", 1.5);
      for (const [x, y, direction] of [
        [-40, -73, -1.42],
        [-32, -75, -0.77],
        [11, -80, -1.88],
        [26, -79, 0.95],
        [48, -78, 1.7],
      ]) {
        c.save();
        c.translate(x, y);
        c.rotate(direction);
        c.scale(0.18, 0.28);
        leaf();
        c.restore();
      }
      blossom(20, -85, 1.38);
      blossom(45, -79, 0.84);
      blossom(5, -68, 0.8);
      blossom(-51, -74, 0.64);
      c.restore();
    }
  }
  function log(x, y, angle, size) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    box(-99, -25, 193, 50, 16, gradient(-60, 68, "#502311", "#a75019", "#7e3210", "#431a0b"), "#4b1b0a", 3);
    path("M-88 -14Q-45 -19 12 -12T83 -14M-88 9Q-50 4 -28 10T42 8L80 11", null, "#c7782e", 4);
    path("M-88 -4L-34 -1L12 -5M20 18L75 14", null, "#4e2414", 4);
    ellipse(82, 0, 19, 26, "#3b180a");
    ellipse(82, 0, 16, 23, "#f5bc74");
    ellipse(82, 0, 12, 18, "#9e4d1e");
    ellipse(82, 0, 10, 16, "#ffc971");
    ellipse(82, 0, 5, 10, "#b76b36");
    c.restore();
  }
  function flame(x, y, size) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    path(
      "M0 0C-22 0 -40 -19 -24 -47Q-23 -32 -16 -34C-24 -61 12 -72 2 -95Q22 -77 16 -43L27 -55C37 -29 33 1 0 0",
      "#ee4007",
      "#ba2b06",
      2,
    );
    path("M0 -2C-25 -6 -23 -30 -12 -44Q-10 -33 -6 -36Q-3 -42 5 -68Q12 -52 9 -28Q19 -31 20 -39Q25 -8 0 -2", "#ffb600");
    path("M0 -3Q-17 -9 1 -38Q20 -9 0 -3", "#fffca3");
    c.restore();
  }
  function pot(cakeCount = 0, capacity = 0) {
    // Handles, hammered copper body, a rolled rim and leaf-wrapped cakes.
    path("M-78 -71C-142 -98 -139 -33 -84 -41M78 -71C142 -98 139 -33 84 -41", null, "#401708", 11);
    path("M-78 -73C-142 -100 -139 -35 -84 -43M78 -73C142 -100 139 -35 84 -43", null, "#e49438", 5);
    path(
      "M-100 -72Q-102 -13 -80 8C-56 26 55 26 80 8Q102 -13 100 -72Z",
      gradient(-87, 46, "#552012", "#bd521c", "#ffbd55", "#c1611c", "#762810", "#e08c2c", "#461406"),
      "#61220a",
      3,
    );
    path("M-93 -30C-56 -9 56 -9 93 -30M-87 -12C-56 8 56 8 87 -12", null, "#83300c", 4);
    path("M-93 -28C-56 -7 56 -7 93 -28M-87 -10C-56 10 56 10 87 -10", null, "#ffc663", 2);
    ellipse(0, -69, 105, 34, "#672408");
    ellipse(0, -73, 105, 34, "#ffcf6d");
    ellipse(0, -73, 98, 29, "#60240f");
    ellipse(0, -69, 94, 24, "#459685");
    const positions =
      capacity <= 2
        ? [
            [-33, -77, -0.14],
            [33, -77, 0.14],
          ]
        : [
            [-50, -78, -0.31],
            [0, -88, 0.04],
            [50, -78, 0.31],
            [-23, -68, 0.19],
            [23, -68, -0.21],
          ];
    for (const [x, y, angle] of positions.slice(0, cakeCount)) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      if (capacity <= 2) c.scale(0.34, 0.19);
      else c.scale(0.25, 0.18);
      wrapped(true);
      c.restore();
    }
    path("M-77 -61Q-72 -57 -61 -57M-49 -55Q-39 -52 -20 -52M12 -51Q58 -53 70 -61", null, "#bcf9d8", 3);
  }
  function stove(state) {
    ellipse(0, 111, 122, 17, "#74300b47");
    box(-107, 26, 214, 86, 12, gradient(-46, 77, "#a03514", "#d75322", "#862510"), "#7f2d0e", 3);
    for (let row = 0; row < 3; row++) {
      for (const x of [-108, 75]) {
        box(x, 32 + row * 26, 33, 24, 5, gradient(-41, 70, "#aa3922", "#f88a4b", "#b64612"), "#742a0f", 1.8);
      }
    }
    box(-76, 40, 152, 72, 8, "#40170e", "#ffa557", 3);
    box(-119, 17, 238, 23, 7, gradient(-58, 98, "#401f1b", "#8a5345", "#48251e"), "#381e11", 3);
    box(-117, 17, 234, 7, 3, "#bd7850");
    if (state.pot) pot(state.inPot, state.capacity);
    if (state.logs > 0) log(-28, 90, 0.25, 0.55);
    if (state.logs > 1) log(28, 86, 2.91, 0.55);
    if (state.logs > 2) log(-1, 68, -0.13, 0.61);
    if (state.lit) {
      const glow = c.createRadialGradient(0, 70, 0, 0, 70, 90);
      glow.addColorStop(0, "#ffc23bdd");
      glow.addColorStop(1, "#ff450000");
      ellipse(0, 70, 92, 70, glow);
      flame(-30, 84, 0.61);
      flame(27, 84, 0.59);
      flame(0, 92, 0.82);
    }
  }

  if (typeof item === "object") {
    stove(item);
  } else if (item === "boiling") {
    boilingPot();
  } else if (item === "platter") {
    platter();
  } else if (item === "wrapped") {
    c.scale(1.4, 1.4);
    wrapped(true);
  } else if (item === "pot") {
    c.translate(0, 45);
    pot();
  } else if (item === "log") {
    log(0, 0, -0.63, 1.25);
  } else if (item === "match") {
    path("M-66 112L24 -13", null, "#733110", 16);
    path("M-66 112L24 -13", null, "#ffbf66", 10);
    flame(30, -4, 1.29);
  } else if (typeof item === "number") {
    mat();
    if (item === 0) {
      box(-82, -82, 164, 164, 9, "#ffe89c60");
      path("M-21 0H21M0 -21V21", null, "#823407", 7);
    } else if (item >= 8) {
      wrapped(item === 9);
    } else {
      if (item >= 2) lining();
      if (item >= 3) grains(true, 82, 8);
      if (item >= 4 && item < 7) grains(false, item === 6 ? 70 : 61, 16);
      if (item === 5) pork();
      mold();
    }
  } else if (item === "mold") {
    c.rotate(-0.15);
    mold();
  } else if (item === "leaves") {
    c.rotate(0.6);
    leaf();
    c.rotate(-0.85);
    leaf();
  } else if (item === "ties") {
    c.rotate(0.73);
    for (let i = -3; i <= 3; i++) {
      const x = i * 15;
      path("M0 0L" + x + " -128M0 0L" + -x + " 128", null, "#b56a18", 14);
      path("M0 0L" + x + " -128M0 0L" + -x + " 128", null, "#ffda75", 9);
    }
    box(-22, -21, 44, 42, 5, "#c73c13", "#7e3810", 2);
    box(-22, -12, 44, 5, 1, "#ffbb41");
  } else {
    mat();
    if (item === "pork") {
      box(-114, -114, 228, 228, 114, "#ffedbd", "#a24b18", 4);
      c.scale(1.57, 1.57);
      pork();
    } else {
      c.scale(1.07, 1.07);
      grains(item === "rice", 106, 106);
    }
  }
}
