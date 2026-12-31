function createCeremony(stage, greetingDelay, launchFireworks, onGreeting) {
  const scene = stage.querySelector(".ceremony");
  const orb = scene.querySelector(".year-orb");
  const year = orb.querySelector("span");
  const canvas = scene.querySelector(".gold-trail");
  let ctx, expressions;
  // Change the year on the horse's palm, hold it there, then pass it on.
  const change = 0.205;
  const release = 0.46;
  const receive = 0.86;
  // Only retime the handoff. Keep the initial spell and the final bow
  // independent so changing the delay never moves the year-change cue.
  const changeAt = 0.8;
  const receiveAt = changeAt + greetingDelay;
  const settleTime = 0.54;
  const firstLaunch = Math.max(0, receiveAt - 1.26);
  let width, height, orbRadius, frame, previous;
  let seconds = 0;
  let launched = false;
  let phase = 0;
  let presented = false;
  let page;

  // Masks, pivots and contact points share the original 1536 × 1024 atlas coordinates.
  function rig(name, offset, neck, shoulder, hand, masks) {
    const actor = scene.querySelector(name);
    const head = actor.querySelector(".head");
    const arm = actor.querySelector(".arm");
    function percent([x, y]) {
      return `${((x - offset) * 100) / 768}% ${(y * 100) / 1024}%`;
    }
    for (const [part, points] of Object.entries(masks)) {
      actor.querySelector("." + part).style.clipPath = `polygon(${points.map(percent).join(",")})`;
    }
    head.style.transformOrigin = percent(neck);
    arm.style.transformOrigin = percent(shoulder);
    return {
      pose(tilt, lift) {
        head.style.transform = `rotate(${tilt}deg)`;
        arm.style.transform = `rotate(${lift}deg)`;
      },
      palm(angle) {
        const a = (angle * Math.PI) / 180;
        const dx = hand[0] - shoulder[0];
        const dy = hand[1] - shoulder[1];
        return {
          x:
            (offset ? width : 0) + (height * (shoulder[0] - offset - 384 + dx * Math.cos(a) - dy * Math.sin(a))) / 1024,
          y: (height * (shoulder[1] + dx * Math.sin(a) + dy * Math.cos(a))) / 1024 - orbRadius,
        };
      },
    };
  }

  const horse = rig(".horse", 0, [347, 390], [442, 485], [693, 437], {
    head: [
      [0, 0],
      [579, 0],
      [579, 402],
      [419, 402],
      [411, 386],
      [373, 410],
      [253, 390],
      [258, 427],
      [214, 455],
      [175, 530],
      [0, 530],
    ],
    robe: [
      [244, 364],
      [407, 364],
      [412, 393],
      [426, 417],
      [452, 461],
      [472, 548],
      [550, 660],
      [550, 1024],
      [0, 1024],
      [0, 534],
      [165, 534],
      [202, 458],
      [244, 400],
    ],
    arm: [
      [405, 418],
      [735, 418],
      [735, 651],
      [531, 651],
      [458, 549],
    ],
  });
  const goat = rig(".goat", 768, [1187, 390], [1096, 489], [868, 441], {
    head: [
      [948, 0],
      [1536, 0],
      [1536, 410],
      [1265, 410],
      [1261, 395],
      [1160, 410],
      [1144, 427],
      [1119, 455],
      [1090, 432],
      [1088, 405],
      [948, 405],
    ],
    robe: [
      [1111, 377],
      [1260, 377],
      [1262, 428],
      [1420, 452],
      [1495, 1024],
      [980, 1024],
      [992, 700],
      [1090, 550],
      [1105, 433],
    ],
    arm: [
      [812, 416],
      [1090, 416],
      [1118, 444],
      [1090, 557],
      [1012, 648],
      [812, 648],
    ],
  });

  function placeOrb(point, scale) {
    orb.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) scale(${scale})`;
  }
  function pose(left, right) {
    horse.pose(left.nod, left.arm);
    goat.pose(-right.nod, -right.arm);
    placeOrb(goat.palm(-right.arm), 1);
  }

  function react(next) {
    page = next;
    if (phase !== 1 || !launchFireworks) return;
    if (page) expressions ??= createExpressions(scene, pose);
    expressions?.show(page);
  }

  function ease(x) {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  }
  function bow(t) {
    const nod = Math.sin(Math.PI * ease(t)) ** 2;
    horse.pose(8 * nod, 0);
    goat.pose(-7 * nod, 0);
  }
  function offer(t) {
    const dip = 5 * ease(t / 0.1) - 13 * ease((t - 0.1) / (change - 0.1)) + 2 * ease((t - change) / 0.08);
    return dip - 8 * ease((t - 0.34) / (release - 0.34)) + 14 * ease((t - 0.52) / 0.22);
  }
  function accept(t) {
    return (
      10 * (ease((t - 0.61) / 0.21) - ease((t - receive) / 0.084)) - 3 * Math.sin(Math.PI * ease((t - 0.916) / 0.084))
    );
  }

  // The pickup and landing use the same wrist pivots as the artwork.
  function position(t) {
    if (t >= receive) return goat.palm(accept(t));
    const a = horse.palm(offer(Math.min(t, release)));
    // Roll to the tip of the hoof as the wrist rises, clear of the muzzle.
    a.x += height * 0.016 * ease((t - 0.1) / (change - 0.1));
    if (t <= release) return a;
    const b = goat.palm(10);
    const u = (t - release) / (receive - release);
    return {
      x: a.x + (b.x - a.x) * ease(u),
      y: a.y + (b.y - a.y) * u - Math.sin(Math.PI * u) * height * 0.105,
    };
  }

  const motes = Array.from({ length: 82 }, (_, i) => ({
    birth: release + (i / 82) * (receive - release),
    angle: i * 2.4,
    dx: Math.cos(i * 2.4),
    dy: Math.sin(i * 2.4),
    size: 1 + Math.random() * 3,
    speed: 0.45 + Math.random() * 0.55,
  }));
  function spark(x, y, radius, alpha) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x, y - 1.6 * radius);
    ctx.lineTo(x + 0.34 * radius, y - 0.3 * radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x + 0.34 * radius, y + 0.3 * radius);
    ctx.lineTo(x, y + 1.6 * radius);
    ctx.lineTo(x - 0.34 * radius, y + 0.3 * radius);
    ctx.lineTo(x - radius, y);
    ctx.lineTo(x - 0.34 * radius, y - 0.3 * radius);
    ctx.fill();
  }

  function cast(t, p, size, unit) {
    // Gold sparks gather at the rim, then scatter as the ruby becomes jade.
    const gather = ease((t - 0.025) / (change - 0.025));
    const burst = Math.min(1, Math.max(0, (t - change) / 0.165));
    const spread = 1 - (1 - burst) ** 3;
    const power = gather * (1 - burst);
    ctx.fillStyle = "#fff4ab";
    for (let i = 0; i < 22; i++) {
      const m = motes[i];
      const angle = m.angle + gather * 1.45 + spread * 0.4;
      const r = size * (1.02 + m.speed * ((1 - gather) * 1.3 + spread * 1.24));
      spark(p.x + Math.cos(angle) * r, p.y + Math.sin(angle) * r, unit * m.size * (1 + spread) * power, power);
    }
    if (burst > 0 && burst < 1) {
      ctx.globalAlpha = 0.8 * (1 - burst) ** 2;
      ctx.strokeStyle = "#ffe395";
      ctx.lineWidth = unit * 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * (1 + spread), 0, 2 * Math.PI);
      ctx.stroke();
    }
  }

  function illuminate(t, p, scale) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (t <= 0 || t >= 1) return;
    const pulse = Math.sin(Math.PI * ease((t - 0.83) / 0.13));
    const radius = Math.min(p.y, height * (0.23 + pulse * 0.12));
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    glow.addColorStop(0, "#fff897");
    glow.addColorStop(0.35, "#ff9e2299");
    glow.addColorStop(1, "#ff700000");
    ctx.globalAlpha = ease(t / change) * (1 - ease((t - 0.93) / 0.07));
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - radius, p.y - radius, 2 * radius, 2 * radius);

    const unit = height / 320;
    if (t < change + 0.165) cast(t, p, orbRadius * scale, unit);
    if (t <= release) return;
    if (t < receive + 0.12) {
      let tip;
      for (let i = 1; i <= 24; i++) {
        const at = t - i * 0.005;
        if (at < release) break;
        if (at > receive) continue;
        const point = position(at);
        tip ??= position(at + 0.005);
        ctx.globalAlpha = 0.92 * (1 - i / 24);
        ctx.lineWidth = unit * (1 - i / 25) * 3;
        ctx.strokeStyle = "#ffe274";
        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();
        tip = point;
      }
    }
    ctx.fillStyle = "#fff7ad";
    for (const m of motes) {
      const age = (t - m.birth) / 0.15;
      if (age <= 0 || age >= 1) continue;
      const point = (m.origin ??= position(m.birth));
      const drift = height * age * m.speed;
      spark(
        point.x + m.dx * drift * 0.065,
        point.y + drift * (0.18 * age + m.dy * 0.12),
        unit * m.size * (1 - age),
        1 - age,
      );
    }
    if (t < receive) return;
    const u = (t - receive) / (1 - receive);
    const landing = goat.palm(10);
    for (let i = 0; i < 32; i++) {
      const m = motes[i];
      const radius = height * (0.1 + 0.28 * m.speed * (1 - (1 - u) ** 3));
      spark(
        landing.x + m.dx * radius,
        landing.y + m.dy * radius,
        unit * m.size * 1.5 * (1 - u),
        Math.min(1, u * 10) * (1 - u),
      );
    }
  }

  function render(t) {
    phase = t;
    if (t >= change && !orb.classList.contains("is-jade")) {
      year.textContent = "2027";
      orb.classList.add("is-jade");
    }
    const flash = 1 - ease(Math.abs(t - change) / 0.051);
    orb.style.setProperty("--flash", flash);
    if (t === 1) {
      if (ctx) {
        canvas.width = 0;
        ctx = null;
      }
      react(page);
      if (expressions) expressions.align();
      else pose({ nod: 0, arm: 0 }, { nod: 0, arm: 0 });
      return;
    }
    const arc = Math.sin(Math.PI * ease((t - release) / (receive - release)));
    const charge = ease((t - 0.1) / (change - 0.1)) * (1 - ease((t - 0.33) / (release - 0.33)));
    const nod = 6 * Math.sin(Math.PI * ease(t / change)) - 5 * charge;
    horse.pose(nod - 5 * arc + 4 * Math.sin(Math.PI * ease((t - 0.845) / 0.155)), offer(t));
    goat.pose(6 * arc - 6 * Math.sin(Math.PI * ease((t - 0.83) / 0.17)), accept(t));
    const p = position(t);
    const swell = 0.11 * charge + 0.09 * flash;
    const scale = 1 + swell + 0.28 * arc;
    // Expanding the gem must not push its lower edge through the hoof.
    p.y -= orbRadius * swell;
    placeOrb(p, scale);
    illuminate(t, p, scale);
  }
  function resize() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    orbRadius = orb.offsetWidth / 2;
    if (ctx) {
      for (const m of motes) m.origin = null;
      const scale = Math.min(devicePixelRatio, stage.closest(".mobile-scene") ? 1 : 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.scale(scale, scale);
    }
    render(phase);
  }
  function phaseAt(time) {
    if (time < changeAt) return change * (time / changeAt);
    if (time < receiveAt) return change + (receive - change) * ((time - changeAt) / greetingDelay);
    return Math.min(1, receive + (1 - receive) * ((time - receiveAt) / settleTime));
  }
  function tick(now) {
    seconds += Math.min(60, now - (previous ?? now)) / 1000;
    previous = now;
    const t = phaseAt(seconds);
    // Schedule the first burst at the catch, even for a short handoff.
    if (!launched && seconds >= firstLaunch) {
      launched = true;
      launchFireworks(Math.max(0, receiveAt - seconds));
    }
    render(t);
    if (t >= receive && !presented) {
      presented = true;
      stage.classList.add("is-celebrating");
      onGreeting();
    }
    if (t < 1) frame = requestAnimationFrame(tick);
  }
  function play() {
    ctx = canvas.getContext("2d");
    resize();
    frame = requestAnimationFrame(tick);
  }
  function finish() {
    cancelAnimationFrame(frame);
    phase = 1;
    resize();
    stage.classList.remove("is-celebrating");
    stage.classList.add("is-new-year");
  }
  return { resize, bow, play, finish, react };
}
