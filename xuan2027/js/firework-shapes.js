function makeFireworkStars(kind, color, accent, gold, pearl) {
  const tau = 2 * Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a);
  const stars = [];
  function star(vx, vy, tint, life, tail, weight, options) {
    stars.push({ vx, vy, tint, life, tail, weight, drag: 2.32, delay: 0, x: 0, y: 0, phase: rand(0, tau), ...options });
  }

  // Sample a sphere, including the stars receding behind the front hemisphere.
  function sphere(count, distance, tint, life, tail, options = {}) {
    for (let i = 0; i < count; i++) {
      const z = ((i + 0.5) * 2) / count - 1;
      const a = i * 2.39996 + rand(-0.06, 0.06);
      const r = distance * Math.sqrt(1 - z * z) * rand(0.9, 1.07);
      star(
        Math.cos(a) * r,
        Math.sin(a) * r,
        tint,
        life * rand(0.78, 1.15),
        tail * rand(0.68, 1.18),
        rand(0.77, 1.26) * (1 + z * 0.2),
        options,
      );
    }
  }

  function ray(angle, distance, tint, life, tail, weight, options) {
    star(Math.cos(angle) * distance, Math.sin(angle) * distance, tint, life, tail, weight, options);
  }

  function outline(x, y, tint, size = 1, options) {
    star(x + rand(-0.01, 0.01), y + rand(-0.01, 0.01), tint, rand(1.65, 2.14), 0.105, size * rand(0.84, 1.18), options);
  }

  function segment(x, y, u, v, n, tint, size, options) {
    for (let j = 0; j < n; j++) outline(x + ((u - x) * j) / n, y + ((v - y) * j) / n, tint, size, options);
  }

  switch (kind) {
    case "crown": {
      // Let the moon show through the middle of the two expanding layers.
      for (let i = 0; i < 124; i++) {
        const a = (tau * (i + rand(0, 0.65))) / 124;
        const d = rand(0.84, 1.07);
        star(Math.cos(a) * d, Math.sin(a) * d, i % 4 ? color : pearl, rand(1.62, 2.45), 0.51, rand(0.84, 1.23), {
          glitter: true,
        });
        if (i % 2) star(0.68 * Math.cos(a), 0.68 * Math.sin(a), accent, rand(1.24, 1.75), 0.16, 1, { delay: 0.16 });
      }
      break;
    }
    case "fan": {
      for (let i = -4; i <= 4; i++) {
        const angle = i * 0.185;
        for (let j = 0; j < 5; j++) {
          star(
            Math.sin(angle) + rand(-0.027, 0.027),
            -Math.cos(angle) * rand(1.25, 1.45),
            j ? gold : accent,
            rand(1.54, 2.3),
            0.72,
            1.2,
            { delay: Math.abs(i) * 0.055, drag: 1.95, glitter: true },
          );
        }
      }
      break;
    }
    case "ring": {
      const tilt = rand(-0.65, 0.65);
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < 82; i++) {
          const a = (tau * i) / 82;
          const x = Math.cos(a) * rand(0.975, 1.02),
            y = Math.sin(a) * (ring ? 0.43 : 0.98);
          star(
            x * Math.cos(tilt) - y * Math.sin(tilt),
            x * Math.sin(tilt) + y * Math.cos(tilt),
            ring ? accent : color,
            rand(1.52, 1.94),
            0.091,
            1.18,
            { delay: ring * 0.105 },
          );
        }
      }
      sphere(42, 0.31, pearl, 1.38, 0.19);
      break;
    }
    case "palm":
    case "willow": {
      const palm = kind === "palm",
        count = palm ? 11 : 86;
      for (let i = 0; i < count; i++) {
        const a = (tau * (i + Math.random() * 0.68)) / count;
        const r = rand(0.67, 1.16);
        for (let j = 0; j < (palm ? 6 : 2); j++) {
          const spread = palm ? 0.037 : 0.012;
          const vx = Math.cos(a) * r + rand(-spread, spread);
          const vy = Math.sin(a) * r + rand(-spread, spread) - 0.15;
          star(vx, vy, j ? gold : color, rand(2.3, 3.57), rand(0.79, 1.23), j ? 0.92 : 1.37, {
            drag: rand(1.42, 1.84),
            glitter: true,
          });
        }
      }
      sphere(52, 0.44, accent, 1.5, 0.22);
      break;
    }
    case "split":
    case "bouquet": {
      const split = kind === "split",
        count = split ? 24 : 12;
      for (let i = 0; i < count; i++) {
        const a = (tau * (i + rand(0, 0.44))) / count;
        const speed = rand(0.79, 1.08);
        const vx = Math.cos(a) * speed,
          vy = Math.sin(a) * speed;
        const delay = rand(0.54, 0.85);
        star(vx, vy, color, delay + 0.09, 0.24, 1.53);
        const x = vx * (1 - Math.exp(-delay * 2.32)),
          y = vy * (1 - Math.exp(-delay * 2.32));
        const rays = split ? 4 : 23;
        for (let j = 0; j < rays; j++) {
          const b = (tau * j) / rays + a * 0.7;
          const r = split ? 0.25 : rand(0.085, 0.285);
          star(
            Math.cos(b) * r + 0.08 * vx,
            Math.sin(b) * r + 0.08 * vy,
            j % 3 ? accent : pearl,
            rand(0.74, 1.31),
            0.2,
            split ? 1.1 : 0.85,
            { x, y, delay, drag: 3.34, glitter: !split },
          );
        }
      }
      sphere(45, 0.41, color, 1.18, 0.25);
      break;
    }
    case "peony": {
      sphere(218, 1, color, 1.84, 0.085, { change: accent });
      sphere(68, 0.45, accent, 1.59, 0.1, { change: pearl });
      break;
    }
    case "chrysanthemum": {
      sphere(172, 1, color, 2.07, 0.56);
      sphere(74, 0.54, accent, 1.68, 0.26, { delay: 0.09 });
      sphere(35, 0.27, pearl, 1.15, 0.14);
      break;
    }
    case "apricot": {
      for (let i = 0; i < 5; i++) {
        const axis = tau * (i / 5 - 0.25);
        for (let j = 0; j < 46; j++) {
          const u = (tau * j) / 46;
          const a = axis + 0.56 * Math.sin(u);
          const r = 0.62 + 0.38 * Math.cos(u);
          outline(r * Math.cos(a), r * Math.sin(a), color, 1.08);
          if (j % 4 === 0) ray(a, r * 0.8, gold, 1.62, 0.29, 0.86);
        }
      }
      for (let i = 0; i < 24; i++) ray((tau * i) / 24, rand(0.17, 0.25), accent, 1.85, 0.25, 1.18);
      break;
    }
    case "lotus": {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.49;
        for (let j = 0; j < 44; j++) {
          const u = j / 44;
          const h = (1 - Math.abs(2 * u - 1)) * (1.45 - Math.abs(i) * 0.1);
          const w = Math.sin(tau * u) * 0.215;
          outline(
            w * Math.cos(a) + h * Math.sin(a),
            0.52 + w * Math.sin(a) - h * Math.cos(a),
            i % 2 ? color : accent,
            0.96,
            { delay: Math.abs(i) * 0.048 },
          );
        }
      }
      for (let i = 0; i < 38; i++) {
        const x = i / 19 - 1;
        outline(x * 0.84, 0.68 - 0.18 * x * x, gold, 1);
      }
      break;
    }
    case "sunflower": {
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18;
        for (let j = 0; j < 12; j++) {
          const u = (tau * j) / 12;
          ray(
            a + 0.128 * Math.sin(u),
            0.685 + 0.326 * Math.cos(u),
            j % 3 ? color : pearl,
            rand(1.66, 2.11),
            0.19,
            1.06,
          );
        }
      }
      for (let i = 0; i < 64; i++) ray(i * 2.4, Math.sqrt(i / 64) * 0.36, accent, 1.9, 0.12, 1);
      break;
    }
    case "globe": {
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3 + 0.2;
        for (let j = 0; j < 76; j++) {
          const u = (tau * j) / 76;
          const x = Math.cos(u),
            y = 0.36 * Math.sin(u);
          outline(
            x * Math.cos(a) - y * Math.sin(a),
            y * Math.cos(a) + x * Math.sin(a),
            [color, accent, pearl][i],
            1.05,
            { spin: 0.52, delay: 0.07 * i },
          );
        }
      }
      sphere(21, 0.16, gold, 1.5, 0.15);
      break;
    }
    case "butterfly": {
      for (const side of [-1, 1]) {
        for (let j = 0; j < 112; j++) {
          const a = (Math.PI * j) / 112;
          const r = 0.47 + 0.61 * Math.abs(Math.sin(2 * a)) - 0.26 * Math.cos(a);
          const x = side * r * Math.sin(a),
            y = r * Math.cos(a) * 0.9;
          outline(x, y, j < 56 ? accent : color, 1.1);
          if (j % 3 === 0) outline(0.72 * x, 0.72 * y, gold, 0.88);
        }
        segment(0, -0.44, 0.23 * side, -0.77, 7, pearl, 0.97);
      }
      segment(0, -0.45, 0, 0.46, 19, gold, 1.25);
      break;
    }
    case "heart": {
      for (let i = 0; i < 135; i++) {
        const a = (tau * i) / 135;
        const x = Math.sin(a) ** 3;
        const y =
          -0.14 - 0.81 * Math.cos(a) + 0.31 * Math.cos(2 * a) + 0.125 * Math.cos(3 * a) + 0.063 * Math.cos(4 * a);
        outline(x, y, color, 1.34);
        if (i % 2) outline(0.71 * x, 0.71 * y, accent, 0.98, { delay: 0.18 });
      }
      break;
    }
    case "star": {
      for (let i = 0; i < 10; i++) {
        const a = tau * (i / 10 - 0.25),
          b = a + tau / 10;
        const inner = i % 2 ? 0.45 : 1,
          outer = i % 2 ? 1 : 0.45;
        segment(inner * Math.cos(a), inner * Math.sin(a), outer * Math.cos(b), outer * Math.sin(b), 15, color, 1.16);
      }
      for (let j = 0; j < 68; j++) ray((j * tau) / 68, 1.05, accent, 1.58, 0.12, 0.9, { delay: 0.12 });
      sphere(28, 0.22, pearl, 1.24, 0.13);
      break;
    }
    case "spiral": {
      for (let arm = 0; arm < 3; arm++) {
        for (let j = 0; j < 76; j++) {
          const f = Math.sqrt((j + 1) / 76);
          ray((arm * tau) / 3 + 4.85 * f, f, arm === 1 ? accent : color, rand(1.81, 2.25), 0.14, 1.17, {
            spin: -0.72,
            delay: 0.26 * f,
          });
        }
      }
      break;
    }
    case "pinwheel": {
      for (let i = 0; i < 9; i++) {
        const a = (tau * i) / 9;
        for (let j = 0; j < 14; j++) {
          const f = j / 14;
          ray(a - 0.64 * f, 1.08 - 0.75 * f, j < 5 ? color : accent, rand(1.57, 2.13), 0.34, rand(0.72, 1.16), {
            spin: 1.68,
            glitter: j < 3,
          });
        }
      }
      sphere(33, 0.22, pearl, 1.73, 0.19);
      break;
    }
    case "snowflake": {
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6;
        segment(0, 0, Math.cos(a), Math.sin(a), 24, pearl, 1.04);
        for (const h of [0.42, 0.7]) {
          const x = h * Math.cos(a),
            y = h * Math.sin(a);
          for (const d of [-1, 1]) {
            segment(x, y, x + 0.29 * Math.cos(a + d * 0.83), y + 0.29 * Math.sin(a + d * 0.83), 7, color, 0.98, {
              delay: 0.12,
            });
          }
        }
      }
      break;
    }
    case "bowtie": {
      for (let j = 0; j < 150; j++) {
        const a = Math.PI * (j % 2) + 0.44 + rand(-0.45, 0.45);
        ray(a, rand(0.42, 1.1), j % 2 ? color : accent, rand(1.52, 2.21), 0.45, 1.08, { glitter: j % 5 === 0 });
      }
      for (let i = 0; i < 58; i++) {
        const a = (tau * i) / 58;
        outline(0.39 * Math.cos(a) - 0.35 * Math.sin(a), 0.2 * Math.cos(a) + 0.69 * Math.sin(a), pearl);
      }
      break;
    }
    case "jellyfish": {
      for (let j = 0; j < 146; j++) {
        const a = rand(0, Math.PI);
        const h = rand(0.74, 1);
        outline(h * Math.cos(a), -0.78 * h * Math.sin(a) - 0.17, color, 1.2);
      }
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.107;
        for (let j = 0; j < 10; j++) {
          const f = j / 10;
          star(x, -0.24 + f * (1 - 0.84 * x * x), j % 3 ? accent : color, rand(1.86, 2.62), 0.37, 0.89, {
            sway: 0.083,
            frequency: 5,
            phase: i * 0.48 + f * 6.4,
          });
        }
      }
      break;
    }
    case "fish": {
      for (let i = 0; i < 48; i++) {
        ray((i * tau) / 48, rand(0.46, 0.98), i % 3 ? color : accent, rand(1.68, 2.5), 0.36, rand(1.08, 1.46), {
          drag: 1.45,
          sway: rand(0.043, 0.095),
          frequency: rand(10, 16),
        });
      }
      break;
    }
    case "bees": {
      for (let i = 0; i < 32; i++) {
        const a = (tau * i) / 32,
          d = rand(0.32, 0.91);
        const vx = Math.cos(a) * d,
          vy = Math.sin(a) * d;
        const delay = rand(0.38, 0.65);
        star(vx, vy, color, delay + 0.14, 0.21, 1.14);
        for (let j = 0; j < 3; j++) {
          ray((tau * j) / 3, rand(0.075, 0.18), j ? accent : pearl, rand(0.9, 1.8), 0.19, 1, {
            x: vx * (1 - Math.exp(-delay * 2.32)),
            y: vy * (1 - Math.exp(-delay * 2.32)),
            drag: 4,
            delay,
            spin: rand(6, 9) * (i % 2 ? -1 : 1),
          });
        }
      }
      break;
    }
    case "crackle": {
      sphere(95, 0.89, color, 0.9, 0.31);
      for (let i = 0; i < 58; i++) {
        const d = Math.sqrt(Math.random()) * 0.97,
          a = i * 2.4;
        const x = d * Math.cos(a),
          y = d * Math.sin(a);
        const delay = 0.34 + d * 0.53 + rand(0, 0.6);
        for (let j = 0; j < 8; j++) {
          ray((tau * j) / 8, rand(0.035, 0.118), j % 3 ? pearl : accent, rand(0.23, 0.54), 0.11, 1.16, {
            x,
            y,
            delay,
            drag: 7,
            glitter: true,
          });
        }
      }
      break;
    }
    case "waterfall": {
      for (let j = 0; j < 78; j++) {
        const x = j / 39 - 1;
        const delay = Math.abs(x) * 0.26 + rand(0.26, 0.46);
        star(x, -0.49, pearl, 0.92, 0.3, 1, { drag: 6 });
        for (let i = 0; i < 2; i++) {
          star(
            rand(-0.044, 0.044),
            rand(0.15, 0.9),
            i ? color : accent,
            rand(1.25, 2.5),
            rand(0.71, 1.18),
            rand(0.75, 1.22),
            {
              x: x * (1 - Math.exp(-6 * delay)),
              y: -0.49 * (1 - Math.exp(-6 * delay)),
              delay,
              drag: 0.94,
              glitter: true,
            },
          );
        }
      }
      break;
    }
    case "ghost": {
      for (let band = 0; band < 4; band++) {
        const n = 32 + 17 * band;
        for (let j = 0; j < n; j++) {
          const u = j / n;
          ray(tau * u, 0.35 + 0.215 * band, band % 2 ? color : accent, 1.88, 0.25, 1.26, {
            pulse: 0.21 + 0.32 * band + 0.14 * Math.sin(tau * u),
          });
        }
      }
      break;
    }
    case "horsetail": {
      const dir = Math.random() < 0.5 ? 1 : -1;
      for (let j = 0; j < 122; j++) {
        const push = rand(0.38, 1.21);
        star(
          dir * push,
          -1.18 + push * 0.68 + rand(-0.14, 0.14),
          j % 5 ? color : accent,
          rand(1.72, 2.81),
          rand(0.64, 1.22),
          rand(0.8, 1.22),
          { x: -0.49 * dir, drag: rand(1.26, 2.22), glitter: true },
        );
      }
      break;
    }
    case "dragon": {
      for (let j = 0; j < 44; j++) {
        const u = j / 43;
        const x = 0.61 * Math.sin(tau * (1.28 * u - 0.14));
        const y = 0.72 - 1.89 * u;
        const delay = u * 1.02;
        for (let i = 0; i < 6; i++) {
          ray((tau * i) / 6, rand(0.025, 0.16), i % 2 ? accent : color, rand(0.54, 1.18), 0.25, 1.04, {
            x,
            y,
            delay,
            drag: 3.6,
            glitter: true,
          });
        }
        if (j === 43) sphere(73, 0.34, gold, 1.03, 0.17, { x, y, delay });
      }
      break;
    }
    case "bamboo": {
      for (let level = 0; level < 4; level++) {
        const y = 0.52 - level * 0.44;
        const delay = level * 0.21;
        for (const side of [-1, 1]) {
          for (let j = 0; j < 24; j++) {
            const d = rand(0.37, 1) * (1.04 - level * 0.15);
            star(side * d, -d * rand(0.32, 0.78), j % 4 ? color : accent, rand(1.13, 1.67), 0.48, 0.96, {
              y,
              delay,
              glitter: j % 2 === 0,
            });
          }
        }
        segment(0, 0, 0, -0.56, 11, gold, 0.81, { y, delay, drag: 4.75 });
      }
      break;
    }
    case "phoenix": {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const h = i / 7;
          for (let j = 0; j < 13; j++) {
            const u = j / 12;
            const x = side * (0.1 + 0.1 * h + u * (0.93 - h * h * 0.48));
            const y = -0.87 * u + h * (0.15 + 0.98 * u) - 0.21 * Math.sin(u * Math.PI);
            outline(x, y, j > 7 ? color : gold, 0.98, { delay: h * 0.16 });
          }
        }
        segment(0, 0, 0.095 * side, -0.38, 9, gold, 1.06);
        segment(0.095 * side, -0.38, 0, -0.5, 4, pearl, 1);
      }
      segment(-0.09, -0.41, -0.22, -0.38, 5, pearl, 0.87);
      for (let i = -1; i <= 1; i++) segment(0, -0.49, 0.15 * i, -0.69 + 0.05 * Math.abs(i), 5, gold, 0.87);
      for (let i = -3; i <= 3; i++) {
        for (let j = 1; j <= 12; j++) {
          const u = j / 12;
          outline(i * 0.17 * u * u, (1.06 - 0.15 * Math.abs(i)) * u, i % 2 ? color : gold, 0.99, {
            delay: 0.15,
            glitter: true,
          });
        }
      }
      break;
    }
    default:
      throw new Error("Unknown firework shape: " + kind);
  }
  return stars;
}
