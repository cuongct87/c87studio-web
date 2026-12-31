function createGardenSurface(floor, flat) {
  const surface = floor.querySelector(".garden-surface");
  const [grass, stones, petals] = floor.querySelectorAll("img");
  const bands = [];
  const road = document.createElement("canvas");
  const canvas = flat && document.createElement("canvas");
  const ctx = flat && canvas.getContext("2d", { alpha: false });
  let period, geometry;
  let ready = false;
  let current = 0;
  let settled = false;

  function useStaticFloor() {
    ready = false;
    road.width = 0;
    if (canvas) canvas.width = 0;
    for (const { strip } of bands) strip.width = 0;
    bands.length = 0;
    surface.replaceChildren();
    floor.classList.add("static-floor");
  }
  if (flat && !ctx) {
    useStaticFloor();
    return { resize() {}, draw() {} };
  }

  function makeStrip(sheet, width, laneWidth, tileHeight, extra, turf, paving) {
    const height = tileHeight * 3;
    sheet.width = width;
    sheet.height = height + extra;
    const paint = sheet.getContext("2d", { alpha: false });
    if (!paint) return false;
    paint.imageSmoothingQuality = "high";
    const left = (width - laneWidth) / 2;
    const side = (3 * laneWidth) / 2;
    for (let x = width / 2 - Math.ceil(width / (2 * side)) * side; x < width; x += side) {
      paint.drawImage(turf, x, 0, side, height / 2);
      paint.drawImage(turf, x, height / 2, side, height / 2);
    }
    paint.fillStyle = "#70431933";
    paint.fillRect(0, 0, width, height);

    // Feather the two edges once, before projecting the strip.
    road.width = laneWidth;
    road.height = height;
    const brush = road.getContext("2d");
    if (!brush) return false;
    brush.imageSmoothingQuality = "high";
    for (let i = 0; i < 3; i++) {
      brush.drawImage(paving, 0, i * tileHeight, laneWidth, tileHeight);
    }
    const edge = brush.createLinearGradient(0, 0, laneWidth, 0);
    edge.addColorStop(0, "transparent");
    edge.addColorStop(0.045, "black");
    edge.addColorStop(0.955, "black");
    edge.addColorStop(1, "transparent");
    brush.globalCompositeOperation = "destination-in";
    brush.fillStyle = edge;
    brush.fillRect(0, 0, laneWidth, height);
    paint.drawImage(road, left, 0);
    paint.drawImage(petals, left - laneWidth, 0, laneWidth * 3, height);
    // Leave one full repeat above the visible strip so wrapping is seamless.
    for (let y = height; y < sheet.height; y += height) {
      paint.drawImage(sheet, 0, 0, width, height, 0, y, width, height);
    }
    return true;
  }

  function build(metrics, turf, paving) {
    const { width, bottom, eye, focal, far, lane, compact } = metrics;
    if (eye <= 0 || lane <= 0) return;

    period = (3 * lane) / focal;
    const ratio = Math.min(devicePixelRatio, compact ? 1 : 2, 1920 / width, 980 / bottom);
    const fragment = document.createDocumentFragment();
    if (flat) {
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(Math.min(bottom * ratio, compact ? 320 : 480));
      ctx.fillStyle = "#958443";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      fragment.append(canvas);
    }
    // Reuse the same surfaces across rotations. Waiting for the garbage
    // collector to release an entire old set is costly on mobile WebKit.
    const reusable = bands.splice(0);

    // Each strip spans at most a 2:1 change of depth. The projection is
    // fixed, only the texture slides. All strips use the same world units.
    for (let z = far; z > eye / bottom; z /= 2) {
      const top = eye / z;
      const near = eye / (Math.min(2 * top, bottom) + 1);
      const texels = Math.min(ratio / z, 2048 / (3 * lane));
      const laneWidth = 2 * Math.max(1, Math.round((lane * texels) / 2));
      const scale = lane / (laneWidth * z);
      const w = 2 * Math.ceil(width / (2 * scale)) + 2;
      // Perspective compresses depth much more than width at the horizon.
      // At the near edge the vertical magnification is at most 4 * top / focal
      // relative to scale. Keep a sampling margin and preserve the world period.
      const depthRatio = Math.min(1, Math.max(flat ? 0.25 : 0.125, (6 * top) / focal));
      const tileHeight = 2 * Math.max(1, Math.round((laneWidth * depthRatio) / 2));
      const depthScale = lane / (tileHeight * z);
      const h = ((z - near) * focal) / (z * depthScale);
      const strip = reusable[bands.length]?.strip || document.createElement("canvas");
      if (!makeStrip(strip, w, laneWidth, tileHeight, Math.ceil(h) + 2, turf, paving)) {
        strip.width = 0;
        for (const old of reusable) old.strip.width = 0;
        return useStaticFloor();
      }
      const band = { strip, z, repeat: 3 * tileHeight, visibleHeight: Math.ceil(h) };
      bands.push(band);
      if (flat) {
        // Cache the projection at layout time. Only the vertical offset changes.
        const rows = canvas.height / bottom;
        const end = Math.min(canvas.height, Math.round(2 * top * rows));
        band.lines = [];
        const start = top * rows;
        for (let y = Math.round(start); y < end; ) {
          // Keep the horizon precise. Lower down, several screen rows
          // can share one draw if we sample their full depth interval.
          const count = compact ? Math.min(end - y, 5, 1 + Math.floor(y / 32)) : 1;
          const depth = start / (y + count / 2);
          const span = (width * depth) / scale;
          const v = ((1 - (count === 1 ? depth : start / Math.max(start, y))) * focal) / depthScale;
          const sourceHeight = count === 1 ? 1 : Math.max(1, ((1 - start / (y + count)) * focal) / depthScale - v);
          band.lines.push({ x: (w - span) / 2, v, sourceHeight, span, y, count });
          y += count;
        }
        continue;
      }
      const plane = document.createElement("div");
      plane.style.width = w + "px";
      plane.style.height = h + "px";
      plane.style.top = top + "px";
      // Project to x = X / depth and y = eye / depth, relative to the horizon.
      plane.style.transform = `matrix3d(${scale},0,0,0, 0,${(depthScale * top) / focal},0,${-depthScale / focal}, 0,0,1,0, ${(-w * scale) / 2},0,0,1)`;
      plane.append(strip);
      fragment.append(plane);
    }
    road.width = 0;
    for (let i = bands.length; i < reusable.length; i++) reusable[i].strip.width = 0;
    surface.replaceChildren(fragment);
  }

  // During travel a perspective strip holds an extra tile for seamless scrolling.
  // Once stopped, keep only the visible rows with a small sampling margin.
  // Copy whole pixels and leave the fractional translation to the same CSS plane.
  function trimStrip(band, offset) {
    const { strip, visibleHeight } = band;
    const top = Math.max(0, Math.floor(-offset / 8) * 8 - 8);
    const end = Math.min(strip.height, Math.ceil(-offset) + visibleHeight + 8);
    if (end - top >= strip.height) return;
    const crop = document.createElement("canvas");
    crop.width = strip.width;
    crop.height = end - top;
    const paint = crop.getContext("2d", { alpha: false });
    if (!paint) return;
    paint.drawImage(strip, 0, -top);
    crop.style.transform = `translate3d(0,${offset + top}px,0)`;
    strip.replaceWith(crop);
    strip.width = 0;
    band.strip = crop;
    band.trimmed = true;
  }

  function draw(camera, finalFrame) {
    current = camera;
    settled = finalFrame;
    const width = flat && canvas.width;
    for (const band of bands) {
      const { strip, z, repeat, lines } = band;
      if (band.trimmed || !strip.width) continue;
      const phase = (camera + z) / period;
      const offset = (phase - Math.ceil(phase)) * repeat;
      if (flat) {
        for (const { x, v, sourceHeight, span, y, count } of lines) {
          ctx.drawImage(strip, x, v - offset, span, sourceHeight, 0, y, width, count);
        }
        // The final image now lives in the visible canvas. The textures
        // are only needed again if the viewport changes.
        if (settled) strip.width = 0;
      } else {
        strip.style.transform = `translate3d(0,${offset}px,0)`;
        if (settled) trimStrip(band, offset);
      }
    }
  }

  // Reusing the same decoded pixels across all distances prevents
  // a full WebP decode per texture size during the gate animation.
  let preparing = false;
  async function bitmap(image) {
    try {
      return await createImageBitmap(image);
    } catch {
      return image;
    }
  }

  async function prepareStrips() {
    preparing = true;
    // Some engines decode on the main thread. Leave room for the lock
    // to animate between the two large images and the projection pass.
    const turf = await bitmap(grass);
    await new Promise(requestAnimationFrame);
    const paving = await bitmap(stones);
    await new Promise(requestAnimationFrame);
    try {
      build(geometry, turf, paving);
      draw(current, settled);
    } finally {
      turf.close?.();
      paving.close?.();
      preparing = false;
    }
  }

  function resize(metrics) {
    geometry = metrics;
    if (!ready || preparing) return;
    if (metrics.compact || typeof createImageBitmap !== "function") {
      build(metrics, grass, stones);
    } else {
      prepareStrips().catch(useStaticFloor);
    }
  }

  Promise.all([grass, stones, petals].map(image => image.decode()))
    .then(() => {
      ready = true;
      if (geometry) {
        resize(geometry);
        if (!preparing) draw(current, settled);
      }
    })
    .catch(useStaticFloor);
  return { resize, draw };
}
