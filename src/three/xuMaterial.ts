// Small procedural material library for the three introductory scenes.
// Texture generation happens once, in material space, independent of DPR.
export type Context = CanvasRenderingContext2D;
export type Point = [number, number];
export const tau = 2 * Math.PI;
export const silk = "#fff1df",
  copper = "#ff6743",
  iris = "#bd9eff";

export function sampler() {
  let seed = 794;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function tile(width: number, height: number) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return surface.getContext("2d")!;
}

export function ramp(g: CanvasGradient, ...colors: string[]) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function path(c: Context, points: Point[]) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
}
export function line(
  c: Context,
  a: Point,
  b: Point,
  color: string | CanvasGradient,
  width = 1,
) {
  path(c, [a, b]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function glow(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  opacity = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  c.globalAlpha *= opacity;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(0.28, color + "80");
  g.addColorStop(0.67, color + "20");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// A 128-cell periodic value field. Skewed octaves yield long, broken
// reflection lines in the stone, and smaller turbulence inside the mist.
function field(random: () => number) {
  const data = Float32Array.from({ length: 128 * 128 }, random);
  return (u: number, v: number) => {
    const x = Math.floor(u),
      y = Math.floor(v),
      dx = u - x,
      dy = v - y;
    const a = x & 127,
      b = (x + 1) & 127,
      h = (y & 127) << 7,
      k = ((y + 1) & 127) << 7;
    const f = dx * dx * (3 - 2 * dx),
      g = dy * dy * (3 - 2 * dy);
    return (
      (data[h + a] * (1 - f) + data[h + b] * f) * (1 - g) +
      (data[k + a] * (1 - f) + data[k + b] * f) * g
    );
  };
}

function texture(kind: "silk" | "brushed" | "obsidian" | "dust") {
  const random = sampler(),
    noise = field(random);
  const silkField = kind === "silk" || kind === "dust";
  const w = silkField ? 700 : kind === "brushed" ? 704 : 248;
  const h = silkField ? 116 : kind === "brushed" ? 64 : 248;
  const ctx = tile(w, h);
  const image = ctx.createImageData(w, h),
    rgba = image.data;
  let n = 0;
  for (let i = 0; i < h; i++)
    for (let j = 0; j < w; j++) {
      const x = j / w,
        y = i / h;
      let light = 0,
        alpha = 255;
      if (kind === "brushed") {
        const u = 22 * x + 2 * y;
        const vein = noise(u * 4, 13 * y);
        const grain = random() ** 6;
        light =
          13 +
          noise(u * 2, 2 * y) * 14 +
          grain * 21 +
          36 * Math.pow(vein, 6) +
          (noise(12 * u, 3 * y) > 0.82 ? 78 * grain : 0);
        light *= 0.46 + 0.95 * noise(7 * x, 1.3 * y) + 0.35 * y;
      } else {
        const u = x * (silkField ? 7 : 3),
          v = y * (silkField ? 2.6 : 3);
        const fold = noise(2 * u, v);
        const bend = v + noise(u * 0.87, v) * 0.67 + 0.2 * fold;
        const m = noise(2.7 * u, 3.4 * bend),
          f = noise(6 * u, 9 * bend);
        const fine = noise(15 * u, 31 * bend);
        const haze = 0.47 * fold + 0.33 * m + 0.14 * f + 0.06 * fine;
        if (kind === "dust") {
          // A translucent folded band. The vanishingly narrow ridge in
          // silhouette carries more light than the face-on portions.
          const wave = Math.sin(7.2 * x + 1.34);
          const distance =
            y -
            0.48 +
            0.225 * wave +
            0.081 * Math.sin(12.5 * x) +
            0.043 * (fold - 0.5);
          const width = 0.064 + 0.26 * Math.cos(8.35 * x + 0.64) ** 2;
          const across = Math.abs(distance / width);
          const rim = 1 / (1 + 1280 * (across - 1) ** 2);
          const silk = Math.max(0, 1 - across * across);
          const veil = Math.exp(-across);
          const diffuse = (0.21 + veil) * (0.15 + 3 * haze * haze);
          const bright =
            rim * 0.33 + silk * (0.16 + 0.33 * diffuse) + veil * 0.25;
          const hot =
            Math.exp(-148 * (x - 0.775) ** 2) +
            0.48 * Math.exp(-174 * (x - 0.17) ** 2);
          const flash = 1.37 + 0.65 * Math.cos(29 * x);
          rgba[n++] = 106 + 152 * hot + 29 * fine;
          rgba[n++] = 71 + 28 * fine;
          rgba[n++] = 201 - 153 * hot + 40 * haze;
          rgba[n++] =
            Math.sin(x * Math.PI) ** 0.62 * bright * flash * (0.78 + hot) * 119;
          continue;
        }
        if (kind === "silk") {
          const dist = y - 0.47 + 0.16 * (fold - 0.5) + 0.12 * Math.sin(x * 10);
          const weight = Math.max(0, 1 - Math.abs(dist) * 2.5) ** 1.7;
          const thread = Math.abs(
            dist + 0.12 * (m - 0.5) + 0.07 * Math.cos(x * 15),
          );
          light = 175 + 80 * fold;
          alpha =
            (weight * (haze ** 2 * 440 + 24 * fine) +
              (54 + 100 * f) * Math.exp(-thread * 72)) *
            Math.sin(x * Math.PI);
        } else {
          const fault =
            y + 0.62 * x - 0.79 + 0.42 * (haze - 0.5) + 0.11 * Math.sin(x * 7);
          const vein = Math.max(0, 1 - 3.6 * Math.abs(fault));
          light =
            9 +
            random() * 7 +
            8 * haze +
            vein ** 2 * (64 * haze ** 2 + 12 * fine) +
            Math.exp(-Math.abs(fault) * 56) * 33 * haze;
        }
      }
      rgba[n++] = light;
      rgba[n++] = light * 0.93;
      rgba[n++] = light * 1.33 + 4;
      rgba[n++] = alpha;
    }
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

function sprite(color: string) {
  const ctx = tile(80, 80);
  glow(ctx, 40, 40, 40, 40, color, 0.65);
  glow(ctx, 40, 40, 21, 21, color, 0.92);
  ctx.fillStyle = "#fff8f1";
  ctx.beginPath();
  ctx.arc(40, 40, 6, 0, tau);
  ctx.fill();
  return ctx.canvas;
}

export function makeMaterials(kind: "yi" | "ziwei" | "qimen") {
  const random = sampler();
  const grain = Array.from({ length: 1080 }, () => ({
    s: random(),
    phase: random() * tau,
    depth: random(),
    spread: random() + random() + random() - 1.5,
  }));
  const smoke = texture(kind === "ziwei" ? "dust" : "silk");
  const stone =
    kind === "ziwei"
      ? undefined
      : texture(kind === "yi" ? "brushed" : "obsidian");
  const colors = [silk, iris, copper];
  const sprites = colors.map(sprite);

  function spark(c: Context, x: number, y: number, size: number, key = 0) {
    c.drawImage(sprites[key], x - size, y - size, size * 2, size * 2);
  }

  // Emit on a cubic curve. Density and velocity vary continuously with
  // arc position. The bright front of the stream is followed by fine dust.
  function stream(
    c: Context,
    p: [Point, Point, Point, Point],
    t: number,
    key: number,
    width: number,
    count: number,
  ) {
    const [a, b, d, e] = p;
    const base = c.globalAlpha;
    const color = colors[key];
    c.fillStyle = color;
    // Fewer sparks at low resolution, where individual fragments merge.
    const density = c.canvas.width < 940 ? 0.62 : 1;
    for (let i = 0; i < count * density; i++) {
      const v = grain[i],
        u = (v.s + t) % 1,
        q = 1 - u;
      const weight = Math.sin(Math.PI * u);
      const ripple = Math.sin(u * 13 - t * 6);
      const x =
        q * q * q * a[0] +
        3 * q * q * u * b[0] +
        3 * q * u * u * d[0] +
        u * u * u * e[0];
      const y =
        q * q * q * a[1] +
        3 * q * q * u * b[1] +
        3 * q * u * u * d[1] +
        u * u * u * e[1];
      const dy =
        width *
        (0.15 + 0.82 * ripple * ripple) *
        (v.spread * v.depth + 0.09 * Math.sin(v.phase + t * 9));
      const alpha =
        weight * (0.22 + 0.77 * (0.5 + 0.5 * Math.sin(v.phase + t * 39)));
      const size = (0.64 + 1.46 * v.depth ** 4) * (density < 1 ? 1.32 : 1);
      c.globalAlpha = base * alpha;
      if (i % 23 === 0) spark(c, x, y + dy, size * 5, key);
      else c.fillRect(x, y + dy, size, size);
    }
    c.globalAlpha = base;
  }

  function stars(c: Context, t: number, key: number) {
    const base = c.globalAlpha;
    const stride = (kind === "ziwei" ? 1 : 3) * (c.canvas.width < 940 ? 2 : 1);
    for (let i = 0; i < grain.length; i += stride) {
      const v = grain[i];
      const x = 1650 * (v.s - 0.59) + 10 * Math.cos(v.phase + t * 0.33),
        y = 850 * (v.phase / tau - 0.5) + 8 * Math.sin(v.phase + t * 0.2);
      const factor = 0.54 + 0.46 * Math.sin(v.phase + v.s * 35 + t * 0.84);
      c.globalAlpha =
        base *
        (0.15 + 0.85 * factor) *
        Math.max(0, Math.min(1, (x + 610) / 370));
      const size = 0.5 + v.depth ** 5 * 6;
      if (size > 3.8) spark(c, x, y, size, v.spread < 0.5 ? 0 : key);
      else {
        c.fillStyle = silk;
        c.fillRect(x, y, 0.74, 0.74);
      }
    }
    c.globalAlpha = base;
  }
  function mist(
    c: Context,
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number,
    opacity: number,
  ) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha *= opacity;
    c.drawImage(smoke, -w / 2, -h / 2, w, h);
    c.restore();
  }
  return {
    spark,
    stream,
    stars,
    mist,
    stone,
    dispose() {
      for (const surface of [...sprites, smoke, stone])
        if (surface) surface.width = surface.height = 0;
    },
  };
}
export type Materials = ReturnType<typeof makeMaterials>;
