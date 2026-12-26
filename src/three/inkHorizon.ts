// The night landscape is a still plate. All measurements use CSS pixels, so
// the sky and the silhouettes keep their proportions across pixel densities.
export function drawHorizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
): void {
  if (w < 1 || h < 1) return;
  ctx.save();
  let seed = 72951;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const broad = clamp(w / h - 0.48);
  const unit = Math.min(w * 1.4, h);
  const center = 0.5 + 0.04 * broad;
  const field = new Float32Array(128 * 128);
  for (let i = 0; i < field.length; i++) field[i] = rand();
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const row = (j & 127) << 7,
      next = ((j + 1) & 127) << 7,
      l = i & 127,
      r = (i + 1) & 127;
    return mix(
      mix(field[row + l], field[row + r], u),
      mix(field[next + l], field[next + r], u),
      v,
    );
  }
  function wash(x: number, y: number, rx: number, ry: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function gradient(start: number, end: number, colors: [number, string][]) {
    const g = ctx.createLinearGradient(0, start * h, 0, end * h);
    for (const [fraction, color] of colors) g.addColorStop(fraction, color);
    return g;
  }
  // An irregular ribbon of fine stars with wisps of light and dark dust.
  ctx.fillStyle = gradient(0, 0.73, [
    [0, "#030812"],
    [0.38, "#081929"],
    [0.66, "#153349"],
    [0.8, "#275367"],
    [0.93, "#5b898c"],
    [1, "#9fb6a9"],
  ]);
  ctx.fillRect(0, 0, w, h);
  const band = (x: number) => 0.092 + 0.47 * x + 0.037 * Math.sin(x * 5 - 0.86);
  const tile = document.createElement("canvas");
  tile.width = Math.ceil(Math.min(w * 0.4, 226));
  tile.height = Math.ceil(Math.min(h * 0.36, 123));
  const paint = tile.getContext("2d");
  if (!paint) {
    ctx.restore();
    return;
  }
  const pixels = paint.createImageData(tile.width, tile.height);
  const arc = Float32Array.from({ length: tile.width }, (_, i) =>
    band(i / tile.width),
  );
  for (let j = 0, k = 0; j < tile.height; j++) {
    const y = (j / tile.height) * 0.7;
    for (let i = 0; i < tile.width; i++) {
      const x = i / tile.width,
        a = 5 * x * (0.74 + broad * 0.72),
        b = y * 7;
      const dx = noise(a * 0.8 + 13, b * 2.4);
      const f =
        noise(a + 5, b) * 0.46 +
        noise(a * 2, b * 2 + dx) * 0.28 +
        noise(a * 6, b * 6) * 0.14 +
        noise(a * 13, b * 13) * 0.08 +
        noise(a * 33, b * 33) * 0.04;
      const dist = (y - arc[i] - 0.1 * (dx - 0.5)) / 0.12;
      const opacity =
        Math.max(0, f - 0.3) *
        Math.max(0, 1 - y / 0.7) *
        (0.18 + 1.5 * Math.exp(-dist * dist));
      pixels.data[k++] = Math.max(30, 155 * f);
      pixels.data[k++] = 145;
      pixels.data[k++] = 186;
      pixels.data[k++] = 150 * opacity;
    }
  }
  paint.putImageData(pixels, 0, 0);
  ctx.drawImage(tile, 0, 0, w, h * 0.7);
  wash(w * 0.7, 0.33 * h, w * 0.56, h * 0.42, "#2e79941f");
  for (
    let i = 0, n = Math.min(6700, Math.max(2800, w * h * 0.0055));
    i < n;
    i++
  ) {
    const x = rand(),
      y =
        i % 3 === 0
          ? rand() * 0.65
          : band(x) + (rand() + rand() + rand() - 1.5) * 0.15;
    const r = rand() ** 5;
    ctx.fillStyle = i % 5 === 0 ? "#ffdf9c" : "#cce8ff";
    ctx.globalAlpha = (0.17 + 0.56 * rand()) * clamp(2.9 - 4.7 * y);
    const d = 0.36 + r * 1.08;
    ctx.fillRect(x * w, y * h, d, d);
  }
  ctx.globalAlpha = 1;
  wash(w * center, h * 0.707, w * 0.66, h * 0.175, "#edc992b0");
  wash(w * center, h * 0.683, w * 0.31, h * 0.048, "#ffe2a59a");

  // The river disappears behind alternating headlands. Fine horizontal
  // strokes pick up the colour of the last light above the valley.
  ctx.fillStyle = gradient(0.698, 0.93, [
    [0, "#a7b6a1"],
    [0.22, "#638387"],
    [0.53, "#254c5d"],
    [1, "#0d2631"],
  ]);
  ctx.fillRect(0, h * 0.698, w, h * 0.302);
  wash(w * center, h * 0.7, w * 0.2, h * 0.17, "#ffd89699");
  for (let i = 0; i < 880; i++) {
    const depth = rand();
    const x = (rand() + rand() - 1) * 0.35;
    const y = 0.7 + depth * 0.208;
    const glint = Math.abs(x) < (0.013 + 0.16 * depth) * rand();
    ctx.fillStyle = glint ? "#ffe9b4" : i % 2 ? "#103848" : "#b0cdc6";
    ctx.globalAlpha = (glint ? 0.65 : 0.26) * rand();
    ctx.fillRect(
      (center + x) * w,
      h * y,
      (0.01 + rand() * 0.04) * w * (0.25 + depth),
      0.22 + depth * 0.8,
    );
  }
  ctx.globalAlpha = 1;

  // Irregular outline, then ink washes and fine vertical fracture lines.
  // Coordinates alternate x / y as fractions of the frame. The last
  // y-value is the base of the wash, shared with the waterline.
  function ridge(
    points: number[],
    top: string,
    bottom: string,
    line: string,
    strength: number,
    forest = 0,
  ) {
    const end = points[points.length - 1] * h;
    const lift = Math.min(...points.filter((v, i) => i % 2 === 1)) * h;
    const n = Math.min(1536, Math.ceil(w * 0.92));
    const trace = new Float32Array(n + 1);
    const phase = rand() * 100;
    for (let i = 0, p = 2; i <= n; i++) {
      const u = i / n;
      while (p < points.length - 2 && u > points[p]) p += 2;
      const t = (u - points[p - 2]) / (points[p] - points[p - 2]);
      const base = mix(points[p - 1], points[p + 1], t) * h;
      const x = (u * w) / unit;
      const rough =
        (noise(x * 27, phase) - 0.5) * 0.022 +
        (noise(x * 88, phase) - 0.5) * 0.01 +
        (noise(x * 217, phase) - 0.5) * 0.005 +
        (rand() - 0.5) * 0.002;
      trace[i] =
        base + rough * strength * unit * clamp(((end - base) / h) * 23);
    }
    ctx.fillStyle = gradient(lift / h, end / h, [
      [0, top],
      [0.6, top],
      [1, bottom],
    ]);
    ctx.beginPath();
    for (let i = 0; i <= n; i++) ctx.lineTo((i / n) * w, trace[i]);
    ctx.lineTo(w, end);
    ctx.lineTo(0, end);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Loose tapered washes follow the fall of the terrain.
    const run = Math.floor(Math.max(2, w * 0.007));
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      for (let j = 0; j < Math.min(290, w * 0.18); j++) {
        const i = Math.floor(rand() * n),
          x = (i / n) * w,
          y = trace[i];
        if (y > end - 4) continue;
        const slope =
          ((trace[Math.min(n, i + run)] - trace[Math.max(0, i - run)]) / run) *
          0.5;
        if (pass === 1 && slope * (x < w * 0.5 ? 1 : -1) < 0) continue;
        const len = (0.08 + rand() ** 2 * 0.69) * (end - y);
        const dx = len * (Math.tanh(slope) * 0.5 + 0.25 * Math.sin(x * 0.037));
        const wide =
          pass === 0
            ? 3 + rand() * 11
            : pass === 1
              ? 0.7 + rand() * 2
              : 0.2 + rand() * 1;
        const mid = dx * (0.1 + rand() * 0.53);
        const tilt = Math.sign(dx) * wide;
        ctx.moveTo(x, y);
        ctx.lineTo(x + mid, y + len * 0.29);
        ctx.lineTo(x + dx, y + len);
        ctx.lineTo(x + mid + tilt, y + len * 0.29);
      }
      ctx.fillStyle = pass === 1 ? line : "#051222";
      ctx.globalAlpha = [0.115, 0.26, 0.21][pass];
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.73;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * w,
        y = trace[i];
      if (noise(x * 0.047, phase) < 0.22 || y >= end - 2) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (forest > 0) {
      ctx.beginPath();
      for (let i = 0; i <= n; i += 1 + Math.floor(rand() * 4)) {
        const x = (i / n) * w,
          y = trace[i];
        if (y > end - 2) continue;
        const size =
          forest * (0.2 + rand() * 0.8) * noise(x * 0.04, phase) * unit;
        ctx.moveTo(x - size * 0.29, y + 2);
        ctx.lineTo(x - size * 0.09, y - size * 0.51);
        ctx.lineTo(x - size * 0.19, y - size * 0.4);
        ctx.lineTo(x, y - size);
        ctx.lineTo(x + size * 0.17, y - size * 0.4);
        ctx.lineTo(x + size * 0.09, y - size * 0.51);
        ctx.lineTo(x + size * 0.28, y + 2);
      }
      ctx.fillStyle = top;
      ctx.fill();
    }
    return (x: number) => trace[Math.round(x * n)];
  }
  // Feathered mist between the ridges. Reuse the small sky texture buffer.
  const mist = (at: number, height: number, opacity: number) => {
    const rows = Math.min(33, tile.height);
    for (let j = 0, k = 0; j < rows; j++) {
      const y = j / rows;
      for (let i = 0; i < tile.width; i++) {
        const x = i / tile.width,
          u = x * (5 + 3 * broad),
          v = y * 2 + at * 83;
        const f =
          noise(u, v) * 0.49 +
          noise(u * 3, v * 2) * 0.28 +
          noise(u * 8, v * 5) * 0.17 +
          noise(u * 13, v * 9) * 0.06;
        const t = y - 0.61 + 0.71 * (f - 0.49);
        pixels.data[k++] = 166;
        pixels.data[k++] = 210;
        pixels.data[k++] = 205;
        pixels.data[k++] =
          opacity *
          clamp(f * 2.2 - 0.56) *
          Math.exp(-19 * t * t) *
          Math.sin(y * Math.PI);
      }
    }
    paint.putImageData(pixels, 0, 0, 0, 0, tile.width, rows);
    ctx.drawImage(
      tile,
      0,
      0,
      tile.width,
      rows,
      0,
      (at - height * 0.61) * h,
      w,
      height * h,
    );
  };
  ridge(
    [
      0, 0.62, 0.07, 0.58, 0.16, 0.61, 0.29, 0.6, 0.42, 0.65, 0.452, 0.655,
      0.48, 0.671, 0.52, 0.658, 0.57, 0.672, 0.61, 0.627, 0.64, 0.62, 0.69,
      0.604, 0.73, 0.624, 0.8, 0.57, 0.87, 0.6, 1, 0.58, 1, 0.7,
    ],
    "#487782",
    "#9db5aa",
    "#c2d5c44d",
    0.93,
  );
  ridge(
    [
      0, 0.55, 0.11, 0.58, 0.14, 0.576, 0.23, 0.612, 0.32, 0.588, 0.36, 0.608,
      0.385, 0.64, 0.428, 0.663, 0.45, 0.659, 0.495, 0.68, 0.53, 0.685, 0.555,
      0.7, 0.57, 0.713, 0.63, 0.68, 0.69, 0.61, 0.75, 0.62, 0.83, 0.535, 0.89,
      0.58, 1, 0.63, 1, 0.713,
    ],
    "#305969",
    "#86a5a0",
    "#c6e1d96b",
    1.15,
  );
  ridge(
    [
      0, 0.57, 0.14, 0.621, 0.22, 0.628, 0.286, 0.59, 0.33, 0.639, 0.38, 0.65,
      0.408, 0.688, 0.452, 0.706, 0.493, 0.723, 0.506, 0.728, 0.534, 0.728,
      0.576, 0.699, 0.611, 0.696, 0.669, 0.649, 0.701, 0.649, 0.744, 0.602,
      0.803, 0.584, 0.9, 0.59, 1, 0.46, 1, 0.728,
    ],
    "#204759",
    "#6c9596",
    "#c2cdb275",
    1.05,
    0.006,
  );
  wash(w * center, 0.703 * h, w * 0.33, 0.042 * h, "#f2ca906e");
  ridge(
    [
      0, 0.516, 0.043, 0.539, 0.07, 0.52, 0.099, 0.546, 0.112, 0.526, 0.174,
      0.495, 0.198, 0.512, 0.227, 0.567, 0.261, 0.584, 0.279, 0.636, 0.294,
      0.642, 0.349, 0.69, 0.412, 0.72, 0.486, 0.74, 0.571, 0.751, 0.599, 0.756,
      1, 0.756,
    ],
    "#133749",
    "#547e83",
    "#deb87991",
    1.4,
    0.009,
  );
  ridge(
    [
      0, 0.777, 0.46, 0.777, 0.492, 0.769, 0.541, 0.751, 0.594, 0.741, 0.63,
      0.705, 0.686, 0.682, 0.722, 0.65, 0.774, 0.614, 0.799, 0.57, 0.82, 0.582,
      0.859, 0.544, 0.882, 0.545, 0.93, 0.493, 0.971, 0.53, 1, 0.499, 1, 0.777,
    ],
    "#103044",
    "#416e78",
    "#e4c28382",
    1.38,
    0.009,
  );
  mist(0.712, 0.14, 77);
  ridge(
    [
      0, 0.62, 0.081, 0.649, 0.16, 0.683, 0.221, 0.669, 0.27, 0.7, 0.333, 0.737,
      0.357, 0.748, 0.413, 0.764, 0.456, 0.803, 0.525, 0.815, 1, 0.815,
    ],
    "#0b2a3b",
    "#2b5864",
    "#e0bd7e94",
    1.03,
    0.019,
  );
  ridge(
    [
      0, 0.865, 0.435, 0.865, 0.494, 0.849, 0.537, 0.828, 0.58, 0.812, 0.624,
      0.781, 0.671, 0.772, 0.734, 0.727, 0.795, 0.711, 0.856, 0.649, 0.936,
      0.607, 1, 0.567, 1, 0.865,
    ],
    "#0a2334",
    "#244a57",
    "#c3b88080",
    1.21,
    0.021,
  );
  mist(0.798, 0.135, 58);
  const near = ridge(
    [
      0, 0.621, 0.039, 0.638, 0.104, 0.698, 0.125, 0.735, 0.16, 0.722, 0.233,
      0.762, 0.281, 0.791, 0.298, 0.818, 0.38, 0.851, 0.44, 0.87, 0.55, 0.905,
      1, 0.905,
    ],
    "#071c2a",
    "#143647",
    "#ceac7592",
    1.16,
    0.026,
  );
  const right = ridge(
    [
      0, 0.94, 0.38, 0.94, 0.61, 0.904, 0.665, 0.865, 0.743, 0.81, 0.78, 0.821,
      0.844, 0.775, 0.908, 0.768, 0.932, 0.729, 1, 0.67, 1, 0.94,
    ],
    "#061724",
    "#102733",
    "#aaae884f",
    1.27,
    0.023,
  );

  // A few windswept pines on the nearest spurs.
  function pine(x: number, y: number, size: number, dir: number) {
    ctx.save();
    ctx.translate(x * w, y + 2);
    const lean = 0.56 + rand() * 0.32;
    ctx.scale(dir * size * lean, size);
    ctx.fillStyle = "#04131c";
    ctx.strokeStyle = "#04131c";
    const bend = (t: number) =>
      0.14 * t - 0.066 * Math.sin(6.4 * t) + 0.19 * t * t;
    ctx.beginPath();
    ctx.moveTo(-0.04, 0.04);
    for (let i = 0; i <= 8; i++)
      ctx.lineTo(bend(i / 8) - 0.03 * (1 - i / 8), -i / 8);
    for (let i = 8; i >= 0; i--)
      ctx.lineTo(bend(i / 8) + 0.035 * (1 - i / 8), -i / 8);
    ctx.lineTo(0.05, 0.04);
    ctx.fill();
    for (let i = 0; i < 11; i++) {
      const k = i / 11;
      const side = i % 2 ? 1 : -1;
      const branch = (0.23 + rand() * 0.39) * (1 - k * 0.69);
      const by = 0.22 + 0.73 * k,
        bx = bend(by);
      const tx = bx + side * branch,
        ty = -by - 0.06 - 0.12 * rand();
      ctx.lineWidth = 0.008 + 0.015 * (1 - k);
      ctx.beginPath();
      ctx.moveTo(bx, -by);
      ctx.quadraticCurveTo(tx, -by + 0.054, tx, ty);
      ctx.moveTo(bx + side * branch * 0.58, -by);
      ctx.lineTo(tx - side * branch * 0.18, ty);
      ctx.stroke();
      ctx.beginPath();
      const spread = 0.12 + 0.33 * branch;
      for (let j = 0; j <= 18; j++) {
        const dx = j / 9 - 1;
        ctx.lineTo(
          tx + dx * spread,
          ty + dx * dx * 0.054 - rand() * 0.047 - 0.03,
        );
      }
      for (let j = 18; j >= 0; j--) {
        const dx = j / 9 - 1;
        ctx.lineTo(tx + dx * spread, ty + rand() * 0.045);
      }
      ctx.fill();
    }
    ctx.restore();
  }
  for (const [x, s] of [
    [0.012, 0.099],
    [0.052, 0.043],
    [0.156, 0.126],
    [0.185, 0.046],
    [0.905, 0.06],
    [0.962, 0.16],
    [0.786, 0.034],
  ]) {
    const d = x < 0.5 ? 1 : -1;
    pine(x, d === 1 ? near(x) : right(x), s * unit, d);
  }

  ctx.fillStyle = gradient(0.77, 1, [
    [0, "#050a0e00"],
    [0.26, "#050a0e77"],
    [0.79, "#050a0efa"],
    [1, "#050a0e"],
  ]);
  ctx.fillRect(0, h * 0.77, w, h * 0.23);
  ctx.beginPath();
  ctx.restore();
}
