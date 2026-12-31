// Angles are relative to each neck and shoulder. A positive nod turns towards the board.
const envelopePoses = {
  home: [
    { nod: 10, arm: 5, eyes: 0.64, smile: 1, blush: 0.55 },
    { nod: 6, arm: 9, eyes: 0.91, wink: 1, smile: 1, blush: 0.82 },
  ],
};

function createExpressions(scene, pose) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rest = { nod: 0, arm: 0, eyes: 1, gazeY: 0, wink: 0, smile: 1, round: 0, blush: 0, sparkle: 0, opacity: 0 };
  const actors = [
    { draw: createFace(scene.querySelector(".horse .head"), false), state: { ...rest } },
    { draw: createFace(scene.querySelector(".goat .head"), true), state: { ...rest } },
  ];
  let current;
  let frame;

  function align() {
    pose(actors[0].state, actors[1].state);
  }

  function show(page) {
    if (current === page) return;
    current = page;
    cancelAnimationFrame(frame);
    const start = performance.now();
    const duration = page ? 460 : 290;
    const from = actors.map(actor => ({ ...actor.state }));
    const to = actors.map((_, i) => (page ? { ...rest, opacity: 1, ...envelopePoses[page][i] } : rest));
    const settled = [false, false];

    function animate(now) {
      const progress = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      actors.forEach(({ draw, state }, i) => {
        // The eyes lead, followed by the neck and then the presenting hand.
        const t = Math.max(0, (progress - i * 0.07) / (1 - i * 0.07));
        const gaze = 1 - (1 - Math.min(1, t * 1.86)) ** 3;
        const neck = 1 - (1 - t) ** 3 * (1 - 2.7 * t);
        const arm = t * t * (3 - 2 * t);
        for (const key in rest) {
          const u = key === "nod" ? neck : key === "arm" ? arm : gaze;
          state[key] = from[i][key] + (to[i][key] - from[i][key]) * u;
        }
        if (!settled[i]) draw(state);
        settled[i] = gaze === 1;
      });
      align();
      if (progress < 1) frame = requestAnimationFrame(animate);
    }
    animate(start);
  }
  return { show, align };
}

// Draw both faces looking right in the illustration's coordinates, then mirror the goat.
function createFace(head, goat) {
  const canvas = document.createElement("canvas");
  const left = goat ? 200 : 247;
  const top = 120;
  canvas.width = 300;
  canvas.height = 280;
  canvas.style.left = ((goat ? 768 - left - canvas.width : left) * 100) / 768 + "%";
  canvas.style.top = (top * 100) / 1024 + "%";
  canvas.style.width = (canvas.width * 100) / 768 + "%";
  canvas.style.height = (canvas.height * 100) / 1024 + "%";
  const c = canvas.getContext("2d");
  if (!c) return () => {};
  c.setTransform(goat ? -1 : 1, 0, 0, 1, goat ? left + canvas.width : -left, -top);
  const fur = goat ? "#ffead1" : "#cc632e";
  const grain = document.createElement("canvas");
  grain.width = grain.height = 96;
  const ink = grain.getContext("2d");
  if (!ink) return () => {};
  head.append(canvas);
  const pixels = ink.createImageData(96, 96);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const speck = Math.random() > 0.5 ? 255 : 0;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = speck;
    pixels.data[i + 3] = Math.random() * 33;
  }
  ink.putImageData(pixels, 0, 0);
  const texture = c.createPattern(grain, "repeat");

  function oval(x, y, w, h, fill) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }

  function feather(x, y, w, h, color, solid) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(solid, color);
    gradient.addColorStop(1, color + "00");
    oval(0, 0, 1, 1, gradient);
    c.restore();
  }

  function pupil(sparkle) {
    const amber = c.createLinearGradient(0, -20, 0, 24);
    amber.addColorStop(0, "#160806");
    amber.addColorStop(0.44, "#7e3214");
    amber.addColorStop(1, "#b8691e");
    oval(0, 0, 26, 31, "#270b05");
    oval(0, 0, 23, 29, amber);
    oval(3, -4, 17, 21, "#100609");
    oval(-6, -13, 6.4, 6.6, "#fffbee");
    oval(10, 8, 2.5, 2.3, "#ffeac4");
    if (sparkle > 0) {
      c.save();
      c.scale(sparkle, sparkle);
      feather(0, 0, 24, 26, "#ffac1d", 0.23);
      c.fillStyle = "#fffacc";
      c.fill(new Path2D("M0 -24 Q2 -4 19 0 Q2 3 0 22 Q-3 3 -19 0 Q-2 -4 0 -24"));
      c.restore();
    }
  }

  function eye(s, x, y, angle, width, height, far) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(width, height);
    const openness = s.eyes * (far ? 1 : 1 - s.wink);
    const lid = -2 - openness * 42;
    const corner = 12 - openness * 3;
    const tip = 16 + openness * 9;
    if (far) {
      c.beginPath();
      c.moveTo(-63, -48);
      c.lineTo(38, -48);
      c.lineTo(45, 35);
      c.lineTo(-56, 26);
      c.clip();
    }
    feather(-2, 0, 66, 47, fur, 0.82);
    c.globalAlpha = 0.28;
    feather(-5, -15, 62, 32, goat ? "#a7653a" : "#752207", 0.08);
    c.globalAlpha = 1;
    function upperLid() {
      c.beginPath();
      c.moveTo(-41, corner);
      c.bezierCurveTo(-31 - openness * 10, lid, 24, lid - 2, 41, tip);
    }
    if (openness > 0.09) {
      const shade = c.createLinearGradient(0, -0.7 * Math.abs(lid), 0, 32);
      shade.addColorStop(0, "#ac7c67");
      shade.addColorStop(0.38, "#fffaf2");
      shade.addColorStop(1, "#edc5ad");
      upperLid();
      c.bezierCurveTo(10, 6 + openness * 11, -34, 10 + openness * 41, -41, corner);
      c.save();
      c.fillStyle = shade;
      c.fill();
      c.clip();
      c.translate(far ? 9 : 14, 6 + 2 * s.opacity + s.gazeY);
      pupil(s.sparkle);
      c.restore();
    }
    upperLid();
    c.bezierCurveTo(21, lid - 10, -34 - openness * 10, lid - 15, -44, corner - 7);
    c.quadraticCurveTo(-52, corner - 6, -58, corner - 15);
    c.quadraticCurveTo(-55, corner, -44, corner + 1);
    c.quadraticCurveTo(-51, corner + 6, -56, corner + 1);
    c.quadraticCurveTo(-49, corner + 12, -38, corner + 6);
    c.closePath();
    c.fillStyle = "#210c0a";
    c.fill();
    c.restore();
  }

  function mouth(s) {
    // Keep the original illustrated grin when the mouth is fully open.
    const weight = Math.min(1, Math.max(s.round, 1 - s.smile) * 1.4);
    if (!weight) return;
    c.save();
    c.globalAlpha = weight;
    c.translate(goat ? 396 : 465, goat ? 340 : 354);
    c.rotate(goat ? -0.06 : 0.34);
    feather(0, 0, 52, 34, goat ? "#fce2c7" : "#ffddb6", 0.81);
    const half = 34 - s.round * 17;
    const corner = -10 + s.round * 10;
    const bow = 12 - s.round * 38;
    c.beginPath();
    c.moveTo(-half, corner);
    c.bezierCurveTo(-half * 0.6, bow, half * 0.6, bow, half, corner);
    const belly = bow + 3 + s.round * 47;
    c.bezierCurveTo(half * 0.85, belly, -half * 0.85, belly, -half, corner);
    c.fillStyle = "#500d04";
    c.lineWidth = 3.5;
    c.strokeStyle = "#621f0c";
    c.lineJoin = "round";
    c.shadowColor = "#a34a18";
    c.shadowBlur = 5;
    c.stroke();
    c.fill();
    if (s.round > 0.2) {
      c.clip();
      oval(0, 18, 13, 11, "#e2675d");
    }
    c.restore();
  }

  return s => {
    canvas.style.opacity = s.opacity;
    if (s.opacity <= 0) return;
    c.clearRect(left, top, canvas.width, canvas.height);
    if (goat) {
      eye(s, 310, 277, -0.17, 1, 0.96, false);
      eye(s, 436, 249, 0.24, 0.44, 0.85, true);
    } else {
      eye(s, 364, 264, -0.09, 1, 0.98, false);
      eye(s, 484, 233, -0.22, 0.38, 0.79, true);
    }
    c.globalAlpha = 0.55 * s.blush;
    feather(goat ? 293 : 349, goat ? 326 : 317, 56, 30, "#ff6067", 0.14);
    c.globalAlpha = 1;
    mouth(s);
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = texture;
    c.fillRect(left, top, canvas.width, canvas.height);
    c.globalCompositeOperation = "source-over";
  };
}
