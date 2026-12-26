import {
  glow,
  path,
  ramp,
  sampler,
  type Context,
  type Point,
} from "../src/three/xuMaterial.ts";

// Material studies in object space, drawn at a fixed density. The animated
// parts are independent layers so neither resizing nor seeking bakes a frame.
const { sin, cos, abs } = Math;
const tau = Math.PI * 2;
type Knot = [x: number, y: number, width: number];

function texture(radius: number, paint: (c: Context) => void) {
  const surface = document.createElement("canvas");
  surface.width = surface.height = 4 * radius;
  const c = surface.getContext("2d")!;
  c.setTransform(2, 0, 0, 2, radius * 2, radius * 2);
  paint(c);
  return surface;
}

function trail(
  c: Context,
  points: Point[],
  color: string | CanvasGradient,
  width: number,
) {
  path(c, points);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// A local spline with an explicit width and normal at each sample. Wood
// fibres and liquid ribbons can then run along the sweep instead of XY.
function sweep(knots: Knot[], segments = 16) {
  const knotsAt: Knot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[Math.max(0, i - 1)],
      b = knots[i],
      d = knots[i + 1],
      e = knots[Math.min(knots.length - 1, i + 2)];
    for (let k = 0; k < segments; k++) {
      const t = k / segments;
      const sample = (j: number) =>
        b[j] +
        0.5 *
          t *
          (d[j] -
            a[j] +
            t *
              (2 * a[j] -
                5 * b[j] +
                4 * d[j] -
                e[j] +
                t * (3 * (b[j] - d[j]) + e[j] - a[j])));
      knotsAt.push([sample(0), sample(1), Math.max(0, sample(2))]);
    }
  }
  knotsAt.push(knots[knots.length - 1]);
  return knotsAt.map(([x, y, r], i) => {
    const a = knotsAt[Math.max(0, i - 1)],
      b = knotsAt[Math.min(knotsAt.length - 1, i + 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return {
      x,
      y,
      dx: -r * sin(angle),
      dy: r * cos(angle),
      u: i / (knotsAt.length - 1),
    };
  });
}

// Seeded, smoothly interpolated noise for chisel marks and fluid turbulence.
function grains(random: () => number) {
  const field = Float32Array.from({ length: 65536 }, () => random() - 0.5);
  return (x: number, y: number) => {
    const ix = Math.floor(x),
      iy = Math.floor(y);
    const a = ix & 255,
      b = (ix + 1) & 255,
      c = (iy & 255) << 8,
      d = ((iy + 1) & 255) << 8;
    const x0 = x - ix,
      y0 = y - iy;
    const u = x0 * x0 * (3 - 2 * x0),
      v = y0 * y0 * (3 - 2 * y0);
    return (
      (field[a + c] * (1 - u) + field[b + c] * u) * (1 - v) +
      (field[a + d] * (1 - u) + field[b + d] * u) * v
    );
  };
}
function weather(c: Context, kind: "rock" | "flame" | "water" | "wood") {
  const side = c.canvas.width;
  const src = c.getImageData(0, 0, side, side),
    dst = c.createImageData(side, side);
  const noise = grains(sampler());
  const hard = kind === "rock" || kind === "wood";
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const x = col / side,
        y = row / side;
      const z = noise(x * 17, y * 17);
      const mid = noise(x * 36, y * 31);
      const thread = noise(x * 87, y * 84);
      const rough = mid + thread * 0.55 + noise(x * 196, y * 196) * 0.33;
      const grain = rough + z * 2;
      const amp = hard ? (kind === "wood" ? 1.4 : 1.4) : 6;
      const rx = Math.round(col + amp * grain),
        ry = Math.round(row + amp * (noise(21 * x, 19 * y) * 1.6 + rough));
      if (rx < 0 || ry < 0 || rx >= side || ry >= side) continue;
      const i = 4 * (rx + ry * side),
        k = 4 * (col + row * side);
      if (!src.data[i + 3]) continue;
      let opacity = src.data[i + 3];
      const d = noise(373 * x, 374 * y);
      if (hard) {
        const contrast = kind === "rock" ? 1.63 : 1;
        const light = 1 + contrast * (0.13 * grain + 0.42 * rough + 0.58 * d);
        const grit = Math.max(0, z + rough + d - 0.78) ** 2 * 62;
        dst.data[k] = src.data[i] * light + grit;
        dst.data[k + 1] = src.data[i + 1] * light + grit * 0.91;
        dst.data[k + 2] = src.data[i + 2] * light + grit * 0.81;
      } else {
        const bright = src.data[i + (kind === "water" ? 2 : 0)] / 255;
        const edge = 1 + grain * 0.46 + rough * 0.27 + d * 0.34;
        const local = bright * edge;
        const highlight = Math.max(0, local - 0.43) ** 2 * 424;
        if (kind === "flame") {
          dst.data[k] = src.data[i] * (0.96 + 0.21 * edge);
          dst.data[k + 1] = src.data[i + 1] * 0.54 + highlight * 0.33;
          dst.data[k + 2] = src.data[i + 2] * 0.51 + highlight * 0.2;
          opacity *= 1.22;
        } else {
          dst.data[k] = src.data[i] * 0.78 + highlight * 0.32;
          dst.data[k + 1] = src.data[i + 1] * 0.83 + highlight * 0.29;
          dst.data[k + 2] = src.data[i + 2] * 0.8 + highlight * 0.31;
          opacity *= 1.65;
        }
      }
      dst.data[k + 3] = opacity;
    }
  }
  c.putImageData(dst, 0, 0);
}

function tree(random: () => number) {
  return texture(125, (c) => {
    function limb(knots: Knot[]) {
      const width = knots[0][2];
      const samples = sweep(knots, width > 4 ? 11 : 5);
      const side = (v: number): Point[] =>
        samples.map(({ x, y, dx, dy }) => [x + v * dx, y + v * dy]);
      path(c, side(-1).concat(side(1).reverse()));
      c.fillStyle = "#100e0c";
      c.fill();
      for (let j = 0; j < 8 * width + 2; j++) {
        const edge = 2 * random() - 1;
        const phase = random() * tau,
          twist = random() * 13;
        const track: Point[] = samples.map(({ x, y, dx, dy, u }) => {
          const f =
            edge +
            0.11 * sin(phase + 6 * u) +
            0.04 * cos(u * twist * 1.6) +
            0.026 * sin(u * 47 + phase) +
            0.052 * (random() - 0.5);
          return [x + dx * f, y + dy * f];
        });
        const rim = abs(edge) ** 6;
        const value =
          13 +
          random() ** 2 * (edge < 0 ? 82 : 46) +
          rim * (edge < 0 ? 140 : 79);
        const tone = (v: number) =>
          "rgb(" + v + " " + v * 0.82 + " " + v * 0.63 + ")";
        const gradient = ramp(
          c.createLinearGradient(...track[0], ...track[track.length - 1]),
          tone(value * 0.42),
          tone(value),
          tone(value * 0.36),
          tone(value * (0.7 + random())),
          tone(value * 0.62),
        );
        trail(
          c,
          track,
          gradient,
          0.35 + random() * Math.min(1.5, width * 0.09),
        );
      }
    }
    function buds(x: number, y: number, n: number) {
      for (let j = 0; j < n; j++) {
        c.save();
        c.translate(x + 20 * (random() - 0.5), y + 17 * (random() - 0.5));
        c.rotate((random() - 0.5) * 2.6);
        const length = 2.5 + random() ** 1.5 * 9;
        const tone = random();
        c.fillStyle = ramp(
          c.createLinearGradient(0, 0, length, -length),
          "#241f10",
          tone < 0.5 ? "#35481a" : "#6b942c",
          tone > 0.76 ? "#ebf79d" : "#3a5520",
        );
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(0, -length * 0.85, length, -length);
        c.quadraticCurveTo(length * 0.72, -length * 0.14, 0, 0);
        c.fill();
        trail(
          c,
          [
            [0, 0],
            [length * 0.87, -length * 0.87],
          ],
          "#edfbb681",
          0.47,
        );
        c.restore();
      }
    }
    function fork(
      x: number,
      y: number,
      d: number,
      angle: number,
      depth: number,
    ) {
      const x1 = x + d * cos(angle),
        y1 = y + d * sin(angle);
      limb([
        [x, y, depth * 0.65 + 0.36],
        [
          x + (x1 - x) * 0.41 + 9 * (random() - 0.5),
          y + (y1 - y) * 0.53 + 10 * (random() - 0.5),
          depth * 0.36 + 0.36,
        ],
        [x1, y1, depth * 0.2],
      ]);
      if (depth) {
        fork(x1, y1, d * 0.58, angle + 0.18 + random() * 0.82, depth - 1);
        fork(x1, y1, d * 0.68, angle - 0.15 - random() * 0.62, depth - 1);
      } else if (random() > 0.42) buds(x1, y1, 2 + random() * 4);
    }
    for (let j = 0; j < 15; j++) {
      const x = (random() - 0.5) * 153 + 4;
      limb([
        [0, 72, random() * 10 + 3],
        [x * 0.34, 78 + random() * 9, 2 + random() * 6],
        [x * 0.72, 82 + random() * 9, 1 + random() * 2],
        [x, 92, 0],
      ]);
    }
    limb([
      [-44, -20, 7],
      [-59, -28, 5],
      [-64, -44, 3],
      [-76, -59, 1],
      [-77, -83, 0],
    ]);
    limb([
      [0, 83, 18],
      [-9, 63, 12],
      [-37, 38, 17],
      [-48, 12, 19],
      [-43, -14, 15],
      [-24, -33, 10],
      [8, -47, 9],
      [31, -51, 6],
      [47, -41, 4],
      [62, -35, 3],
      [72, -18, 1],
      [88, -11, 0],
    ]);
    limb([
      [13, 82, 6],
      [-16, 58, 9],
      [-28, 41, 8],
      [-24, 21, 5],
      [-7, 6, 3],
      [-4, -8, 1],
      [1, -13, 0],
    ]);
    limb([
      [-13, -34, 7],
      [14, -52, 6],
      [24, -66, 4],
      [35, -70, 2],
      [44, -89, 0],
    ]);
    limb([
      [54, -39, 3],
      [65, -57, 2],
      [76, -65, 1],
      [79, -77, 0],
    ]);
    limb([
      [-31, 12, 4],
      [-19, -12, 3],
      [4, -30, 2],
      [2, -44, 0],
    ]);
    for (const [x, y, ang, len] of [
      [-54, -24, 3.51, 22],
      [-32, -31, -1.48, 27],
      [5, -48, -1.6, 24],
      [40, -43, -1.31, 18],
      [63, -35, -0.2, 20],
      [72, -63, -0.45, 12],
      [-30, 34, 3.87, 26],
      [-16, -14, -0.5, 16],
    ]) {
      fork(x, y, len, ang, 2);
    }
    weather(c, "wood");
  });
}

// Fine illumination on the edges of falling mineral fragments. Individual
// triangular faces use different lighting even on the same piece of rock.
function rock(random: () => number) {
  return texture(53, (c) => {
    const n = 9;
    const pts: Point[] = Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n,
        rr = 33 + random() * 12;
      return [rr * cos(a), 0.81 * rr * sin(a)];
    });
    const inset: Point[] = pts.map(([x, y]) => [
      x * 0.57 + random() * 9 - 9,
      y * 0.46 + random() * 8 - 10,
    ]);
    function facet(points: Point[], light: number) {
      c.save();
      path(c, points);
      c.closePath();
      c.clip();
      const color = (v: number) =>
        "rgb(" + v + " " + v * 0.78 + " " + v * 0.53 + ")";
      c.fillStyle = ramp(
        c.createLinearGradient(...points[0], ...points[2]),
        color(light),
        color(light * (0.44 + random() * 0.45)),
      );
      c.fillRect(-50, -50, 100, 100);
      for (let j = 0; j < 480; j++) {
        c.fillStyle = j % 2 ? "#331e1398" : "#ffeecc5d";
        c.fillRect(
          random() * 100 - 50,
          random() * 100 - 50,
          random() * 1.6,
          random() * 1.2,
        );
      }
      c.strokeStyle = "#ffdfb02e";
      c.lineWidth = 0.5;
      c.stroke();
      c.restore();
    }
    for (const [i, p] of pts.entries()) {
      const j = (i + 1) % n;
      const light =
        27 + random() * 68 + 167 * Math.max(0, -p[1] / 27 + (0.27 * p[0]) / 33);
      facet([p, pts[j], inset[j]], light);
      facet([p, inset[j], inset[i]], light * (random() * 0.9 + 0.51));
    }
    facet(inset, 95);
    weather(c, "rock");
  });
}

// The normal of a smooth union of droplets samples high contrast strips
// of reflected light. Near the silhouette the environment wraps into a rim.
function mercury() {
  return texture(116, (c) => {
    const size = c.canvas.width;
    const img = c.createImageData(size, size);
    const blobs = [
      [-53, 21, 8],
      [-40, 15, 10],
      [-25, 10, 13],
      [-10, 5, 14],
      [6, 1, 15],
      [23, -5, 17],
      [34, -16, 17],
      [38, -32, 16],
      [29, -43, 13],
      [16, 14, 13],
      [22, 25, 8],
      [16, 34, 5],
      [9, 39, 3],
      [-64, 28, 5],
      [-70, 35, 3],
      [4, -11, 6],
      [48, -17, 7],
    ];
    const f = new Float32Array(size * size);
    for (const [x, y, r] of blobs) {
      const cx = 232 + x * 2,
        cy = 232 + y * 2,
        rr = 4 * r;
      for (let j = Math.max(0, cy - rr); j < Math.min(size, cy + rr); j++) {
        for (let i = Math.max(0, cx - rr); i < Math.min(size, cx + rr); i++) {
          const a = Math.max(
            0,
            1 - ((i - cx) ** 2 + (j - cy) ** 2) / (rr * rr),
          );
          f[j * size + i] += a * a * a;
        }
      }
    }
    for (let i = size; i < size * size - size; i++) {
      const a = f[i] - 0.42;
      if (a < 0) continue;
      const u = f[i + 1] - f[i - 1],
        v = f[i + size] - f[i - size];
      const z = 0.145 * Math.sqrt(a);
      const m = 1 / Math.hypot(u, v, z),
        x = u * m,
        y = v * m;
      const nx = z * m * x * 2,
        ny = z * m * y * 2;
      const line = ny - 0.33 * nx + 0.15 * cos(4 * nx) + 0.02;
      const spec =
        245 * Math.exp(-line * line * 1260) +
        128 * Math.exp(-((line - 0.17) ** 2) * 96) +
        174 * Math.exp(-((line + 0.25) ** 2) * 312) +
        83 * Math.exp(-((line + 0.29) ** 2) * 126);
      const diffuse =
        15 +
        126 * abs(y) ** 2 +
        54 * Math.max(0, nx) +
        42 * Math.max(0, x) ** 2;
      const rim = 215 * Math.max(0, 1 - a * 8);
      const cold = 156 * Math.max(0, -ny) ** 4;
      const value = spec + diffuse + rim + 31 * sin(ny * 3 + nx);
      img.data[i * 4] = value + cold;
      img.data[i * 4 + 1] = value * 0.96 + cold;
      img.data[i * 4 + 2] = value * 1.1 + cold;
      img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  });
}

function fluid(random: () => number, water: boolean) {
  const guides: Knot[][] = water
    ? [
        [
          [-75, 13, 0],
          [-32, 36, 6],
          [11, 35, 12],
          [29, 10, 9],
          [17, -23, 21],
          [-9, -29, 11],
          [-47, -15, 8],
          [-79, 0, 0],
        ],
        [
          [-93, -6, 0],
          [-72, -36, 7],
          [-29, -47, 18],
          [12, -47, 19],
          [54, -36, 12],
          [73, -9, 16],
          [66, 19, 21],
          [45, 54, 14],
          [12, 78, 13],
          [-19, 69, 0],
        ],
        [
          [-82, 65, 0],
          [-34, 75, 3],
          [21, 73, 12],
          [79, 31, 9],
          [90, -29, 0],
        ],
        [
          [-76, -11, 0],
          [-57, -51, 12],
          [-28, -65, 8],
          [18, -69, 5],
          [44, -75, 0],
        ],
      ]
    : [
        [
          [-92, -2, 0],
          [-55, -31, 11],
          [-10, -38, 19],
          [24, -24, 16],
          [22, 5, 11],
          [8, 19, 6],
          [-10, 20, 0],
        ],
        [
          [-66, 55, 0],
          [-32, 66, 6],
          [-7, 44, 14],
          [-7, 17, 13],
          [13, -9, 14],
          [47, -52, 18],
          [27, -81, 7],
          [-16, -90, 0],
        ],
        [
          [-61, -9, 0],
          [-69, 17, 5],
          [-43, 60, 14],
          [3, 69, 9],
          [40, 46, 9],
          [45, 21, 0],
        ],
        [
          [-8, -5, 0],
          [-12, 23, 10],
          [10, 40, 17],
          [46, 34, 18],
          [72, 27, 6],
          [94, 16, 0],
        ],
        [
          [73, 6, 0],
          [57, -6, 8],
          [39, -34, 10],
          [49, -61, 16],
          [14, -93, 0],
        ],
        [
          [-70, -32, 0],
          [-26, -53, 6],
          [9, -60, 10],
          [15, -76, 6],
          [6, -93, 0],
        ],
      ];
  return texture(125, (c) => {
    c.globalCompositeOperation = "lighter";
    for (const knots of guides) {
      const points = sweep(knots, 14);
      for (let j = 0; j < 178; j++) {
        const v = 2 * random() - 1,
          phase = random() * tau;
        const positions: Point[] = points.map(({ x, y, dx, dy, u }) => {
          const p =
            v +
            0.36 * sin(8 * u + phase) +
            0.22 * sin(21 * u + phase * 0.4) +
            0.095 * sin(45 * u + phase * 0.2) +
            0.056 * (random() - 0.5);
          return [x + dx * p, y + dy * p];
        });
        const glint = random() > (water ? 0.97 : 0.93);
        const color = water
          ? glint
            ? "#c4caff"
            : "#6257ce"
          : glint
            ? "#ffd299"
            : "#f42609";
        const opacity = glint ? "6e" : water ? "19" : "14";
        const g = ramp(
          c.createLinearGradient(
            ...positions[0],
            ...positions[positions.length - 1],
          ),
          color + "00",
          color + opacity,
          color + opacity,
          color + "00",
        );
        trail(c, positions, g, 0.3 + random() ** 2 * 1.4);
      }
      const energy = water ? "#a69aff" : "#ff4f1f";
      for (let i = 0; i < 360; i++) {
        const p = points[Math.floor(random() * points.length)];
        const strength = 4 * (random() - 0.5),
          r = 0.4 + 2 * random() ** 7;
        c.fillStyle = energy + (r > 1.4 ? "b0" : "60");
        c.fillRect(p.x + p.dx * strength, p.y + p.dy * strength, r, r);
      }
    }
    weather(c, water ? "water" : "flame");
  });
}

// Rebuild the local material atlas with the existing Vite dev server.
// In a Chromium console on the local project, run
//   (await import("/scripts/bake-xu-elements.ts")).download()
// and replace src/assets/xu-elements.webp with the downloaded file.
// All paths, grain, light and droplets are generated here. No art boards,
// screenshots, fonts or external images are read.
export function bake() {
  const random = sampler();
  const c = document.createElement("canvas");
  c.width = 1060;
  c.height = 1212;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(tree(random), 0, 0);
  ctx.drawImage(fluid(random, false), 500, 0);
  ctx.drawImage(fluid(random, true), 500, 500);
  ctx.drawImage(mercury(), 0, 500);
  for (let i = 0; i < 5; i++) ctx.drawImage(rock(random), 212 * i, 1000);
  // Quantise only the alpha plane, keeping opaque edges intact.
  const image = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < image.data.length; i += 4)
    image.data[i] = Math.round(image.data[i] / 17) * 17;
  ctx.putImageData(image, 0, 0);
  return c.toDataURL("image/webp", 0.82);
}

export function download() {
  const link = document.createElement("a");
  link.href = bake();
  link.download = "xu-elements.webp";
  link.click();
}
