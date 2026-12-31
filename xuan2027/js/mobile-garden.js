// Keep the same lane and camera as the desktop scene. On a phone, project
// the roadside artwork into one bounded bitmap instead of scaling dozens
// of viewport-sized layers through the near plane.
function prepareMobileGarden(root, direct) {
  const inside = root.querySelector(".inside");
  const plane = root.querySelector(".scene-plane");
  const sprites = [];
  const mobileURL = name => "images/mobile/" + name + ".webp";
  const nameOf = img => img.getAttribute("src").split("/").pop().split(".")[0];
  inside.classList.add("mobile-scene");

  // The picker can reuse the same small roadside illustrations.
  const picker = document.querySelector("#games template")?.content;
  for (const img of picker?.querySelectorAll('.game-choice img[src^="images/tet/"]') ?? []) {
    img.setAttribute("src", mobileURL(nameOf(img)));
  }
  for (const img of picker?.querySelectorAll(".choice-animals img") ?? []) {
    img.setAttribute("src", gameAnimalURL("paper", nameOf(img), true));
  }

  // Read the depth markers while the template is still inert. Removing the
  // source nodes here prevents the browser fetching the large originals.
  const joints = document.createElement("div");
  joints.hidden = true;
  for (const row of plane.querySelectorAll("[data-depth]:not(.stage)")) {
    row.remove();
    if (direct) continue;
    const depth = Number(row.dataset.depth);
    const has = type => row.classList.contains("paper-wing--" + type);
    function add(name, side, kind, variant) {
      sprites.push({ name, side, kind, variant, depth });
    }
    if (has("flowerbed")) {
      const type = ["grass", "flowerbed-outer", "flowerbed-inner", "flowerbed-stage"].find(has);
      for (const side of [-1, 1]) add(has("grass") ? "spring-grass" : "flower-bed", side, "bed", type);
    } else if (row.classList.contains("zodiac-pair")) {
      for (const animal of [...row.children]) {
        const name = [...animal.classList].find(cls => !cls.startsWith("zodiac"));
        add(name, animal.classList.contains("zodiac-left") ? -1 : 1, "animal");
        // Read the same wrist polygons as the CSS animation, without
        // mounting the pseudo-elements that request desktop artwork.
        const joint = document.createElement("span");
        joint.className = name;
        joints.append(joint);
      }
    } else if (row.classList.contains("tet-stop")) {
      for (const img of row.querySelectorAll("img")) {
        add(nameOf(img), img.parentElement.classList.contains("roadside-left") ? -1 : 1, "stop");
      }
    } else {
      const type = ["foreground", "orchard", "lantern", "stage", "pavilion-grove"].find(has);
      for (const img of row.querySelectorAll("img")) {
        add(nameOf(img), img.classList.contains("paper-prop--left") ? -1 : 1, "tree", type);
      }
    }
  }
  if (direct) {
    inside.classList.add("direct-entry");
    root.querySelectorAll(".paper-floor img, .garden-petals span").forEach(el => el.remove());
  }
  for (const img of root.querySelectorAll('img[src^="images/garden/"]:not([src$=".svg"])')) {
    img.setAttribute("src", mobileURL(nameOf(img)));
    img.decoding = "async";
  }
  if (direct) return null;

  const canvas = document.createElement("canvas");
  canvas.className = "mobile-verges";
  canvas.setAttribute("aria-hidden", "true");
  plane.prepend(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return null;
  }
  document.body.append(joints);
  for (const sprite of sprites) {
    if (sprite.kind !== "animal") continue;
    const style = getComputedStyle(joints.querySelector("." + sprite.name));
    const coords = key =>
      style
        .getPropertyValue(key)
        .match(/-?[\d.]+/g)
        ?.map(Number);
    const points = coords("--cut");
    const pivot = coords("--joint");
    if (!points || !pivot) continue;
    const part = new Path2D();
    part.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) part.lineTo(points[i], points[i + 1]);
    part.closePath();
    const body = new Path2D(part);
    body.rect(0, 0, 100, 100);
    sprite.wave = { part, body, pivot };
  }
  joints.remove();
  let view,
    camera = 0,
    night = 0,
    density = 1,
    settled = false;
  const connection = navigator.connection;
  const economical = connection?.saveData || connection?.effectiveType?.endsWith("2g") || navigator.deviceMemory <= 2;
  const detailed = devicePixelRatio > 1.5 && !economical;
  sprites.sort((a, b) => b.depth - a.depth);
  const names = [...new Set(sprites.map(sprite => sprite.name).reverse())];

  // Keep the small trees for distant rows and as a fallback on slow connections.
  // The two foreground textures are shared across all rows.
  const closeups = new Map();
  async function decode(url) {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    try {
      await image.decode();
    } catch {
      return null;
    }
    // A decoded <img> can still trigger a fresh decode for every draw size.
    // Prepare one reusable bitmap per asset while the drum spins.
    if (typeof createImageBitmap !== "function") return image;
    try {
      return await createImageBitmap(image);
    } catch {
      return image;
    }
  }

  async function loadTrees() {
    for (const name of ["golden-mai", "peach-branches"]) {
      await new Promise(requestAnimationFrame);
      if (settled) return;
      const image = await decode("images/garden/" + name + ".webp");
      if (settled) {
        image?.close?.();
        return;
      }
      if (image) closeups.set(name, image);
    }
  }

  // Limit concurrency, prioritising the first row on the approach.
  async function load() {
    while (names.length) {
      await new Promise(requestAnimationFrame);
      if (!names.length) break;
      const name = names.shift();
      const first = sprites.find(s => s.name === name);
      if (!first) continue;
      let image;
      if (detailed && first.kind === "animal") image = await decode("images/paper/" + name + ".webp");
      image ??= await decode(mobileURL(name));
      if (!image) continue;
      // The farthest instance is last to leave the scene. It owns the
      // shared bitmap, even when a nearer row has already passed.
      if (!sprites.includes(first)) {
        image.close?.();
        continue;
      }
      first.lastUse = true;
      const aspect = image.width / image.height;
      for (const sprite of sprites) {
        if (sprite.name !== name) continue;
        sprite.image = image;
        sprite.aspect = aspect;
      }
    }
  }
  Promise.all([load(), load()]).then(async () => {
    if (view) draw(camera, night);
    if (!detailed || settled) return;
    await loadTrees();
    if (view && !settled) draw(camera, night);
  });

  function resize(metrics) {
    view = metrics;
    const { width: w, height: h, lane, terrace } = view;
    // Bound the entire transparent layer, even at 3x and after rotation.
    const budget = economical ? 850000 : 1650000;
    density = Math.min(devicePixelRatio, economical ? 1.65 : 2.25, Math.sqrt(budget / (w * h)));
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const portrait = w / h <= 0.8;
    const size = portrait ? Math.min(0.54 * w, 0.36 * h) : Math.min(0.48 * h, 0.39 * w);
    const aisle = portrait ? 0.42 * w : lane / 2 + size * 0.49;
    for (const sprite of sprites) {
      const { kind, name, variant, side } = sprite;
      let height, offset;
      if (kind === "animal") {
        height = size;
        offset = aisle;
      } else if (kind === "stop") {
        height = portrait ? 0.5 * w : Math.min(0.51 * h, 0.43 * w);
        offset = (portrait ? 0.19 * w : lane * 0.52) + height / 2;
      } else if (kind === "bed") {
        const outer = variant === "flowerbed-outer";
        const inner = variant === "flowerbed-inner";
        height = portrait
          ? outer
            ? 0.25 * w
            : inner
              ? 0.16 * w
              : Math.min(0.15 * h, 0.21 * w)
          : outer
            ? Math.min(0.24 * h, 0.22 * w)
            : inner
              ? Math.min(0.14 * h, 0.15 * w)
              : Math.min(0.2 * h, 0.18 * w);
        offset = portrait
          ? (outer ? 0.67 : inner ? 0.49 : 0.56) * w
          : outer
            ? 0.72 * lane + height * 1.5
            : 0.55 * lane + height * 1.54;
        if (variant === "flowerbed-stage") offset = portrait ? 0.72 * w : 0.68 * terrace;
        if (side > 0) height *= 0.86;
        if (variant === "grass") {
          height = portrait ? 0.12 * w : Math.min(0.11 * h, 0.14 * w);
          offset = portrait ? 0.33 * w : 0.48 * lane + 0.94 * height;
        }
      } else {
        const first = variant === "foreground";
        const grove = variant === "pavilion-grove";
        if (portrait) {
          offset = (first ? 1.01 : grove ? 0.81 : 0.92) * w;
          height = first
            ? Math.min(0.72 * h, 1.35 * w)
            : grove
              ? Math.min(0.59 * h, 1.14 * w)
              : Math.min(0.62 * h, 1.2 * w);
        } else {
          offset = aisle + 0.75 * size;
          height = first ? 1.11 * h : grove ? 0.85 * h : variant === "lantern" ? 0.88 * h : 0.96 * h;
        }
        if (name === "lantern") height *= 0.76;
        if (name === "spring-grass") {
          height *= 0.29;
          offset -= 0.06 * w;
        }
        if (first && side > 0) height *= 0.94;
        if (variant === "orchard" && side > 0) height *= 1.12;
      }
      sprite.height = height;
      sprite.x = offset * side;
    }
  }

  function wave(img, s, distance, w, h) {
    const {
      part,
      body,
      pivot: [x, y],
    } = s.wave;
    const progress = (1.86 - distance) / 0.506 - (s.side > 0 ? 0.15 : 0);
    if (progress <= 0 || progress >= 2) return false;
    const t = progress % 1;
    const angle = -s.side * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t) * (0.23 - 0.12 * t);
    ctx.translate(-w / 2, -h);
    ctx.scale(w / 100, h / 100);
    ctx.save();
    ctx.clip(body, "evenodd");
    ctx.drawImage(img, 0, 0, 100, 100);
    ctx.restore();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
    ctx.clip(part);
    ctx.drawImage(img, 0, 0, 100, 100);
    return true;
  }

  function draw(position, dusk, arrived = settled) {
    camera = position;
    night = dusk;
    const { width, height, horizon, eye } = view;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      const distance = 1 + s.depth - camera;
      if (distance <= 0.2) {
        // Sorted far to near. Dropping the tail releases each picture
        // as soon as its last instance has passed the camera.
        while (sprites.length > i) {
          const passed = sprites.pop();
          if (passed.lastUse) passed.image.close?.();
        }
        break;
      }
      if (!s.image) continue;
      const x = width / 2 + s.x / distance;
      const y = horizon + eye / distance;
      const h = s.height / distance;
      const w = h * s.aspect;
      if (x + w / 2 < 0 || x - w / 2 > width || y - h > height) continue;
      const img = h * density > s.image.height ? closeups.get(s.name) ?? s.image : s.image;
      const plant = s.kind === "tree" || s.kind === "bed";
      if (plant && s.side < 0) {
        ctx.drawImage(img, x - w / 2, y - h, w, h);
        continue;
      }
      ctx.save();
      ctx.translate(x, y);
      if (plant) ctx.scale(-1, 1);
      else {
        ctx.fillStyle = "#39160559";
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.012, w * 0.42, h * 0.038, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!s.wave || !wave(img, s, distance, w, h)) ctx.drawImage(img, -w / 2, -h, w, h);
      ctx.restore();
    }
    if (night) {
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = 0.5 * night;
      ctx.fillStyle = "#100826";
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    // The canvas keeps the final pixels. Only distant rows remain for a
    // later resize, so release the two close-up textures before the games.
    if (arrived && !settled) {
      settled = true;
      for (const image of closeups.values()) image.close?.();
      closeups.clear();
    }
  }
  return { resize, draw };
}
