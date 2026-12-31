function createFireworks(canvas, sound, phone) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { start() {}, resize() {}, still() {} };
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const clamp = n => Math.max(0, Math.min(1, n));
  const gold = "#ff9b25",
    pearl = "#ffefbc",
    ruby = "#ff305c",
    aqua = "#22eada";
  const violet = "#9773ff",
    sky = "#489fff",
    rose = "#ff60ae",
    jade = "#5afa81";
  const palettes = [
    [gold, pearl],
    [ruby, gold],
    [aqua, pearl],
    [violet, rose],
    [sky, gold],
    [rose, pearl],
    [jade, gold],
    [pearl, ruby],
    [gold, ruby],
    [aqua, violet],
    [pearl, sky],
    [rose, gold],
  ];
  const shells = [];
  const dialogs = [...document.querySelectorAll(".envelope-dialog")];
  let lastPaint = -Infinity;
  let fineTrails = false;
  let width, height, radius, portrait, compact, unit, frame, previous;
  let clock = 0,
    startTime = 0,
    cue = 0,
    pass = 0;
  let frozen = false;

  // Pack all the sparks, glows and smoke into a single backing store.
  // A gutter between samples avoids colour bleed when scaling down.
  const colors = new Set(palettes.flat());
  const atlas = document.createElement("canvas");
  const scale = phone.matches ? 0.5 : 1;
  atlas.width = 3 * 196 * scale;
  atlas.height = (Math.ceil((colors.size + 1) / 3) * 196 + Math.ceil(colors.size / 11) * 52) * scale;
  const brush = atlas.getContext("2d");
  if (!brush) return { start() {}, resize() {}, still() {} };
  let small = 0,
    large = 0;
  function texture(size, paint) {
    const core = size === 48;
    const i = core ? small++ : large++;
    const columns = core ? 11 : 3;
    const step = (size + 4) * scale;
    const x = (i % columns) * step;
    const y = core ? atlas.height - (1 + Math.floor(i / columns)) * step : Math.floor(i / columns) * step;
    brush.setTransform(scale, 0, 0, scale, x, y);
    paint(brush, size);
    return { x, y, size: size * scale };
  }

  function stamp(tile, x, y, diameter) {
    ctx.drawImage(atlas, tile.x, tile.y, tile.size, tile.size, x - diameter / 2, y - diameter / 2, diameter, diameter);
  }

  const lights = new Map(),
    glows = new Map();
  for (const color of colors) {
    lights.set(
      color,
      texture(48, (c, d) => {
        const g = c.createRadialGradient(24, 24, 0, 24, 24, 24);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.105, "#fffaf0");
        g.addColorStop(0.18, color);
        g.addColorStop(0.32, color + "79");
        g.addColorStop(0.57, color + "21");
        g.addColorStop(1, color + "00");
        c.fillStyle = g;
        c.fillRect(0, 0, d, d);
      }),
    );
    glows.set(
      color,
      texture(192, (c, d) => {
        const g = c.createRadialGradient(96, 96, 0, 96, 96, 96);
        g.addColorStop(0, color);
        g.addColorStop(0.44, color + "78");
        g.addColorStop(1, color + "00");
        c.fillStyle = g;
        c.fillRect(0, 0, d, d);
      }),
    );
  }
  const haze = texture(192, (c, d) => {
    for (let i = 0; i < 95; i++) {
      const a = rand(0, Math.PI * 2),
        r = rand(0, 66);
      const x = d / 2 + Math.cos(a) * r,
        y = d / 2 + Math.sin(a) * r;
      const g = c.createRadialGradient(x, y, 0, x, y, rand(10, 30));
      g.addColorStop(0, "#b0a8d440");
      g.addColorStop(1, "#9189bd00");
      c.fillStyle = g;
      c.fillRect(x - 30, y - 30, 60, 60);
    }
  });

  function light(x, y, diameter, color, alpha) {
    if (alpha < 1 / 510) return;
    ctx.globalAlpha = clamp(alpha);
    stamp(lights.get(color), x, y, diameter);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    portrait = width / height < 1.42;
    compact = phone.matches;
    fineTrails = !compact;
    const dpr = Math.min(devicePixelRatio, compact ? 1 : 2, 2600 / width);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.scale(dpr, dpr);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    radius = Math.min(width * 0.216, height * 0.316);
    unit = Math.max(0.74, radius / 149);
    if (frozen) draw();
  }

  // Coordinates are measured in shell radii. Integrate drag and gravity in time,
  // so slow frames don't change a trail's length or a star's landing point.
  function wind(t) {
    return 0.032 * t * t;
  }
  const point = { x: 0, y: 0 };
  function sample(s, age) {
    const t = age + s.delay;
    const d = 1 - Math.exp(-s.drag * age);
    let dx = s.vx * d,
      dy = s.vy * d;
    if (s.spin) {
      const a = s.spin * age * (1 - 0.12 * age);
      const c = Math.cos(a),
        k = Math.sin(a);
      dx = d * (s.vx * c - s.vy * k);
      dy = d * (s.vy * c + s.vx * k);
    }
    if (s.sway) {
      const a = s.frequency * age + s.phase;
      dx += d * s.sway * Math.sin(a);
      dy += d * s.sway * 0.53 * Math.cos(a * 0.84);
    }
    point.x = s.x + dx + wind(t);
    point.y = s.y + dy + 0.145 * t * t;
  }

  const rocketFades = Array.from({ length: 64 }, (_, i) => (1 - i / 64) ** 1.6);
  function rocket(shot, t, from, x, y) {
    const u = 1 + t / shot.flight;
    const bend = (x - from) * 0.08;
    const fade = clamp(1 - t / 0.28);
    for (let i = 0; i < rocketFades.length; i++) {
      const v = u - i * 0.008;
      if (v < 0) break;
      if (v > 1) continue;
      const px = from + (x - from) * v + bend * v * (1 - v);
      const py = y + (height * 0.97 - y) * (1 - v) * (1 - 0.63 * v);
      if (i === 0) {
        light(px, py, 46 * unit, gold, 0.65);
        light(px, py, 15 * unit, pearl, 1);
      } else {
        const spread = i * 0.15 * unit;
        const phase = i * 9.18 + shot.x * 42 + t * 29;
        light(
          px + spread * Math.cos(phase),
          py + spread * Math.sin(phase),
          (7.3 - i * 0.067) * unit,
          i < 7 ? pearl : gold,
          fade * rocketFades[i],
        );
      }
    }
  }

  function trail(s, t, x, y, r, color, alpha, w, px, py) {
    // Short trails project to just a few pixels on phones. Sample fewer
    // segments but keep their average brightness and the full silhouette.
    const detail = s.glitter || s.spin || s.sway ? 7 : 3;
    const steps = fineTrails ? detail : detail === 7 ? 3 : s.tail > 0.25 ? 2 : 1;
    const bias = 0.5 / steps - 0.5 / detail;
    ctx.strokeStyle = color;
    for (let j = 1; j <= steps; j++) {
      const q = j / steps;
      const fade = q - bias;
      const age = Math.max(0, t - s.tail * q);
      sample(s, age);
      const tx = x + r * point.x;
      const ty = y + r * point.y;
      ctx.globalAlpha = alpha * (1.09 - fade) * (s.glitter ? 0.83 : 0.82);
      ctx.lineWidth = Math.max(0.32, w * (1.33 - fade * 0.83));
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      if (age <= 0) break;
      if (s.glitter) {
        const shine = 0.5 + 0.5 * Math.sin(s.phase + age * 21 + j * 3);
        light(tx + 2.2 * unit * (shine - 0.5), ty, 7 * w, shine > 0.82 ? pearl : color, alpha * shine * (1.06 - q));
      }
      px = tx;
      py = ty;
    }
  }

  function bloom(shot, t, x, y, r) {
    const flash = Math.exp(-7 * t);
    const smoke = r * (1.17 + t * 0.58);
    const drift = x + r * wind(t);
    ctx.globalAlpha = 0.33 * clamp(1 - t / 3);
    if (t < 3) stamp(haze, drift, y, smoke);
    const spread = r * (1.65 + t * 0.32);
    ctx.globalAlpha = 0.27 * flash + 0.17 * clamp(1 - t / 2);
    if (t < 2) stamp(glows.get(shot.color), drift, y, 2 * spread);
    const origin = shot.stars[0];
    light(x + r * origin.x, y + r * origin.y, r * 1.12, gold, flash);
    light(x + r * origin.x, y + r * origin.y, r * 0.32, pearl, flash * 1.5);
    const weight = unit * Math.sqrt(shot.size);
    for (const s of shot.stars) {
      const age = t - s.delay;
      if (age < 0 || age > s.life) continue;
      const f = age / s.life;
      const flicker = Math.sin(s.phase + age * (17 + s.phase * 2));
      const brightness = s.glitter ? 0.71 + 0.29 * flicker : 0.85 + 0.15 * flicker;
      const pulse = s.pulse ? clamp(1 - Math.abs(age - s.pulse) / 0.42) : 1;
      const alpha = clamp((1 - f) * 3.5) * brightness * pulse;
      if (alpha < 0.018) continue;
      sample(s, age);
      const px = x + r * point.x;
      const py = y + r * point.y;
      const w = weight * s.weight;
      const color = s.change && f > 0.42 + s.phase * 0.036 ? s.change : s.tint;
      trail(s, age, x, y, r, color, alpha, w, px, py);
      light(px, py, w * (s.glitter ? 9 : 11), color, alpha);
      if (flicker > 0.5) light(px, py, w * 24, color, alpha * (flicker - 0.5) * 0.86);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const shot of shells) {
      const t = clock - shot.at;
      if (t < -shot.flight) continue;
      // A central shot has less clear sky above the ridge on a wide screen.
      const center = shot.x === 0.5;
      const r = center && !portrait ? height * 0.19 * shot.size : radius * shot.size;
      const margin = r / width + 0.034;
      const side = Math.min(0.41, Math.max(margin, Math.min(shot.x, 1 - shot.x)));
      const x = width * (center ? 0.5 : shot.x < 0.5 ? side : 1 - side);
      const y = height * (portrait ? (center ? 0.456 : shot.y + 0.117) : shot.y);
      const from = 0.5 + (x / width - 0.5) * 0.68;
      // Some patterns open away from their centre, at the base of the first trail.
      const origin = shot.stars[0];
      if (t < 0.28) rocket(shot, t, width * from, x + r * origin.x, y + r * origin.y);
      if (t < 0) {
        if (!shot.lit && !frozen && shot.whistle) {
          sound.launch(from, x / width, -t, shot.size);
          shot.lit = true;
        }
      } else {
        if (!shot.sounded && !frozen) {
          sound.burst(x / width, shot.size, shot.kind);
          shot.sounded = true;
        }
        bloom(shot, t, x, y, r);
      }
    }
  }

  function shell(at, kind, x, y, size, palette, flight, whistle = true) {
    const [color, accent] = palettes[palette];
    const stars = makeFireworkStars(kind, color, accent, gold, pearl);
    const end = at + stars.reduce((max, s) => Math.max(max, s.life + s.delay), 0);
    shells.push({ at, kind, x, y, size, color, stars, end, flight, whistle });
  }

  // Seconds from the handoff, shape, position, scale, palette and optional audible lift.
  // Leave space around the moon between the larger volleys.
  const show = [
    [0, "chrysanthemum", 0.224, 0.353, 1.06, 0, 1.26],
    [0.32, "peony", 0.777, 0.39, 0.97, 1],
    [1.95, "crown", 0.5, 0.18, 1.07, 2, 1.32],

    [3.48, "apricot", 0.2, 0.35, 1.01, 8, 1.21],
    [3.96, "butterfly", 0.79, 0.36, 1.04, 3],
    [5.91, "willow", 0.765, 0.37, 1.06, 0, 1.38],
    [6.32, "palm", 0.19, 0.39, 0.99, 1],
    [7.6, "globe", 0.5, 0.19, 1.02, 9, 1.32],

    [8.98, "lotus", 0.19, 0.32, 1.04, 5, 1.24],
    [9.49, "sunflower", 0.806, 0.36, 0.98, 8],
    [11.36, "split", 0.225, 0.37, 1.02, 4, 1.25],
    [11.91, "bouquet", 0.763, 0.365, 1.02, 2],
    [13.03, "ghost", 0.5, 0.185, 1.03, 1, 1.38],

    [14.4, "fish", 0.79, 0.355, 1.01, 2, 1.12],
    [14.9, "bees", 0.21, 0.36, 1.03, 8],
    [16.91, "dragon", 0.213, 0.405, 0.95, 1, 1.27],
    [17.31, "phoenix", 0.81, 0.319, 1.04, 1],
    [18.91, "pinwheel", 0.5, 0.19, 1.03, 4, 1.34],

    [20.22, "star", 0.189, 0.334, 0.96, 0, 1.16],
    [20.68, "heart", 0.802, 0.326, 0.98, 1],
    [22.55, "jellyfish", 0.77, 0.34, 0.97, 9, 1.28],
    [23.02, "horsetail", 0.204, 0.34, 1.04, 0],
    [24.55, "ring", 0.5, 0.19, 1.02, 5, 1.31],

    [25.86, "fan", 0.185, 0.59, 0.86, 0, 1.03],
    [25.94, "fan", 0.815, 0.59, 0.86, 0],
    [27.23, "bowtie", 0.205, 0.36, 0.97, 3],
    [27.48, "snowflake", 0.797, 0.35, 1.02, 2, 1.21],
    [29.02, "spiral", 0.5, 0.19, 1.04, 9, 1.35],
    [30.36, "bamboo", 0.205, 0.415, 0.94, 6, 1.14],
    [30.85, "waterfall", 0.792, 0.33, 0.93, 0],
    [32.64, "crackle", 0.5, 0.203, 1.02, 8, 1.32],

    [33.55, "peony", 0.134, 0.415, 0.62, 6],
    [33.62, "peony", 0.866, 0.415, 0.62, 6],
    [34.17, "chrysanthemum", 0.309, 0.29, 0.74, 4, 1.19],
    [34.24, "chrysanthemum", 0.691, 0.29, 0.74, 4],
    [35.11, "willow", 0.208, 0.36, 1.07, 0],
    [35.23, "willow", 0.792, 0.36, 1.07, 0, 1.38],
  ];

  function schedule() {
    while (clock + 1.45 >= startTime + show[cue][0]) {
      const [time, kind, side, y, size, palette, flight] = show[cue];
      const x = pass % 2 ? 1 - side : side;
      shell(startTime + time, kind, x, y, size, palette, flight || rand(0.96, 1.18), !!flight);
      if (++cue === show.length) {
        startTime += 39.25;
        cue = 0;
        pass++;
      }
    }
  }

  function isOpen(dialog) {
    return dialog.open;
  }

  function animate(now) {
    clock += Math.min(0.06, (now - (previous ?? now)) / 1000);
    previous = now;
    // Advance time independently of paint rate. Use the lighter trail
    // sampling behind a dim sheet and leave headroom for its controls.
    const behindDialog = dialogs.some(isOpen);
    const interval = 1000 / (behindDialog ? (compact ? 8 : 20) : compact ? 30 : 60);
    const elapsed = now - lastPaint;
    if (elapsed >= interval - 0.8) {
      fineTrails = !compact && !behindDialog;
      schedule();
      for (let i = shells.length - 1; i >= 0; i--) {
        if (clock > shells[i].end) shells.splice(i, 1);
      }
      draw();
      // Carry fractional frame time across refresh rates such as 90 Hz.
      lastPaint = elapsed < 2 * interval ? lastPaint + interval : now;
    }
    frame = requestAnimationFrame(animate);
  }

  function start(flight) {
    startTime = flight;
    frame = requestAnimationFrame(animate);
  }

  function still() {
    cancelAnimationFrame(frame);
    frozen = true;
    fineTrails = !compact;
    shells.length = 0;
    for (const entry of show.slice(0, 2)) shell(...entry);
    clock = 0.93;
    draw();
  }

  return { start, still, resize };
}
