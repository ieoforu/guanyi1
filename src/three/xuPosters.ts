import { untrack } from "solid-js";
import { trigrams } from "../engine.js";
import { generation, laterHeaven } from "../data/cosmology.js";
import { createElements } from "./xuElements.ts";
import {
  glow,
  line,
  makeMaterials,
  path,
  ramp,
  sampler,
  silk,
  tau,
  type Context,
  type Point,
} from "./xuMaterial.ts";

const { sin, cos, PI } = Math;
function smooth(start: number, end: number, t: number) {
  const v = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return v * v * (3 - 2 * v);
}
type Anchor = { x: number; y: number; size: number };

function reflect(
  c: Context,
  x: number,
  y: number,
  width: number,
  color: string,
) {
  c.save();
  c.globalCompositeOperation = "lighter";
  glow(c, x, y, width, 0.105 * width, color, 0.12);
  glow(c, x, y, width * 0.57, 0.011 * width, color, 0.23);
  const random = sampler(),
    opacity = c.globalAlpha;
  c.fillStyle = color;
  for (let i = 0; i < 36; i++) {
    const offset = random() + random() - 1;
    const u = random() ** 2;
    c.globalAlpha = opacity * (1 - u) * (1 - Math.abs(offset)) * 0.19;
    c.fillRect(
      x + offset * width * 0.7,
      y + u * width * 0.16,
      random() * width * 0.16,
      width * 0.0018,
    );
  }
  c.restore();
}

async function createFlow() {
  const materials = await createElements();
  const random = sampler();
  const particles = Array.from({ length: 147 }, () => ({
    t: random(),
    u: random(),
    f: random(),
  }));
  function connect(
    c: Context,
    a: Anchor,
    b: Anchor,
    i: number,
    j: number,
    t: number,
    pulse: number,
    arc: boolean,
  ) {
    const color = materials.colors[i],
      next = materials.colors[j];
    const unit = a.size / 100;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy);
    c.save();
    c.translate(a.x, a.y);
    c.rotate(Math.atan2(dy, dx));
    const y = (u: number) =>
      arc
        ? -(85 + 21 * sin(t * 0.65)) * unit * sin(PI * u)
        : unit * 36 * sin(PI * u) * cos(PI * u * 1.55 + 3 * i + t * 0.53);
    const g = ramp(
      c.createLinearGradient(0, 0, len, 0),
      color + "00",
      color,
      "#ffe0bc",
      next,
      next + "00",
    );
    const opacity = c.globalAlpha * (arc ? 0.51 : 1);
    c.globalCompositeOperation = "lighter";
    c.strokeStyle = g;
    c.fillStyle = g;
    for (let k = 0; k < 6; k++) {
      c.beginPath();
      for (let m = 0; m <= 36; m++) {
        const u = m / 36;
        const offset =
          sin(t * 0.91 + u * 10.7 + k * 0.27) * unit * (k - 2) * 2.5;
        c.lineTo(u * len, y(u) + offset);
      }
      c.lineWidth = unit * (k === 0 ? 21 : k === 1 ? 8 : 1);
      c.globalAlpha = opacity * (k === 0 ? 0.045 : k === 1 ? 0.08 : 0.21);
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    for (const p of particles) {
      const u = (p.t + t * (0.13 + p.f * 0.26)) % 1;
      const head = Math.max(0, 1 - Math.abs(u - pulse) * 4);
      const d = (p.u - 0.5) * (55 * p.f + 5) * unit;
      const width = (0.94 + 2.2 * p.f ** 6 + head) * unit;
      c.globalAlpha = opacity * sin(PI * u) * (0.72 + 0.28 * head);
      c.fillRect(u * len, y(u) + d, width, width);
    }
    if (pulse >= 0 && pulse < 1) {
      const x = len * pulse,
        v = y(pulse);
      c.globalAlpha = opacity;
      glow(c, x, v, unit * 48, unit * 21, color, 0.8);
      glow(c, x, v, unit * 18, unit * 9, silk, 0.93);
    }
    c.restore();
  }
  function draw(c: Context, w: number, h: number, t: number, active: number) {
    // A pentagon retains readable detail in portrait. In the wide study
    // the final edge of the cycle curves back underneath the other four.
    const row = w / h > 1.77;
    const size = row ? Math.min(w * 0.096, h * 0.347) : Math.min(w, h) * 0.159;
    const points = materials.colors.map((_, i) => {
      const a = (tau * i) / 5;
      return {
        x: row ? w * (0.107 + 0.1965 * i) : w * (0.5 + 0.317 * sin(a)),
        y: row ? h * 0.45 : h * (0.501 - 0.268 * cos(a)),
        size,
      };
    });
    const phase = t % 10;
    const light = points.map((_, i) =>
      Math.max(0, 1 - Math.abs(phase - 2 - i) * 1.1),
    );
    c.save();
    c.globalAlpha = 0.23 + 0.77 * smooth(0, 2, t);
    for (const [a, b] of generation)
      connect(
        c,
        points[a],
        points[b],
        a,
        b,
        t,
        phase - (2 + a),
        row && a === 4,
      );
    c.restore();
    for (const [i, p] of points.entries()) {
      const material = materials.colors[i];
      const reveal = smooth(i * 0.18, i * 0.18 + 1.26, t);
      const power = (i === active ? 0.61 : 0) + 0.42 * light[i];
      c.save();
      c.globalAlpha = 0.13 + 0.87 * reveal;
      if (row) reflect(c, p.x, p.y + size * 1.1, size * 1.55, material);
      c.translate(p.x, p.y);
      const scale = (size * (0.68 + 0.32 * reveal + power * 0.07)) / 100;
      c.scale(scale, scale);
      materials.draw(c, i, t, power, reveal);
      c.restore();
    }
    return points;
  }
  return { draw, dispose: materials.dispose };
}

// The angular order is the same one used by the chapter in the atlas.
// The first bit is the *bottom* bar, even on the far side of the ellipse.
export const laterHeavenBars = laterHeaven.map((station, i) => {
  const { bits } = trigrams.find((g) => g.name === station.name)!;
  return { bits, angle: PI + (i * tau) / 8 };
});

// An orthographic camera keeps all three lines equally legible at every
// position. The top and end faces are drawn independently from the front.
function ingot(
  c: Context,
  stone: HTMLCanvasElement,
  from: number,
  to: number,
  y: number,
  yaw: number,
  shine: number,
) {
  const cx = cos(yaw),
    sx = sin(yaw),
    pitch = 0.406;
  const project = (x: number, row: number, z: number): Point => [
    x * cx - z * sx,
    row + pitch * (x * sx + z * cx),
  ];
  const a = project(from, y, -0.196),
    b = project(to, y, -0.196),
    d = project(to, y, 0),
    e = project(from, y, 0);
  const g = project(to, y + 0.151, 0),
    h = project(from, y + 0.151, 0);
  const face = (p: Point[], paint: string | CanvasGradient) => {
    path(c, p);
    c.closePath();
    c.fillStyle = paint;
    c.fill();
  };
  face(
    [a, b, d, e],
    ramp(
      c.createLinearGradient(...a, ...b),
      "#685754",
      "#fff0dc",
      "#a9937b",
      "#62554a",
      "#d8bc9c",
    ),
  );
  const end = sx > 0 ? to : from;
  face(
    [
      project(end, y, 0),
      project(end, y, -0.196),
      project(end, y + 0.151, -0.196),
      project(end, y + 0.151, 0),
    ],
    ramp(c.createLinearGradient(...a, ...e), "#41372f", "#130f13", "#3f332e"),
  );
  c.save();
  c.transform(cx, pitch * sx, 0, 1, 0, 0);
  c.drawImage(stone, from, y, to - from, 0.151);
  const brush = c.createLinearGradient(-1, y + 0.08, 1, y - 0.08);
  const v = 0.5 + 0.21 * sin(shine);
  brush.addColorStop(0, "#9f756a33");
  brush.addColorStop(v - 0.25, "#21151a24");
  brush.addColorStop(v, "#ffe3bd52");
  brush.addColorStop(v + 0.25, "#a3887260");
  brush.addColorStop(1, "#e2c7af24");
  c.fillStyle = brush;
  c.fillRect(from, y, to - from, 0.151);
  c.restore();
  line(c, a, b, "#ffe4d59c", 0.009);
  line(
    c,
    e,
    d,
    ramp(
      c.createLinearGradient(...e, ...d),
      "#c19f81",
      "#fffbe9",
      "#e1af8a",
      "#ffe6c6",
    ),
    0.013,
  );
  line(c, h, g, "#cabbb07b", 0.006);
  line(c, d, g, "#dbc6a8aa", 0.007);
  line(c, e, h, "#e6c9aaa1", 0.009);
  if (shine > 0) {
    const u = 0.54 + 0.37 * sin(shine);
    const [x0, y0] = project(from + (to - from) * u, y, 0);
    glow(c, x0, y0, 0.37, 0.072, silk, 0.72);
  }
}

function createCompass() {
  const mat = makeMaterials("yi");
  const stone = mat.stone!;
  const random = sampler();
  const dust = Array.from({ length: 240 }, () => ({
    x: random(),
    y: random(),
    r: random(),
  }));
  // A soft brushed ground plane with three pools of light. Render once,
  // rather than scattering the same thousands of specks on every frame.
  const floor = document.createElement("canvas");
  floor.width = 1050;
  floor.height = 135;
  const base = floor.getContext("2d")!;
  for (const x of [264, 525, 786]) {
    glow(base, x, 75, 215, 51, "#e3bfa4", 0.27);
    glow(base, x, 83, 111, 40, "#ffe1c8", 0.26);
  }
  for (let i = 0; i < 5300; i++) {
    const x = random() * 1050,
      y = random() * 135;
    base.fillStyle = i % 3 === 0 ? "#edcba4" : "#151019";
    base.globalAlpha =
      0.22 * random() * sin((PI * x) / 1050) * sin((PI * y) / 135);
    base.fillRect(x, y, random() ** 3 * 33, 0.36 + random());
  }
  // The light shaft and atmospheric veil have a fixed aspect in camera
  // space, so they can share a single low-resolution backing surface.
  const veil = document.createElement("canvas");
  veil.width = 840;
  veil.height = 388;
  const back = veil.getContext("2d")!;
  back.translate(420, 184);
  back.globalCompositeOperation = "lighter";
  for (let i = 0; i < 22; i++) {
    const x = 840 * (0.224 + 0.203 * random()),
      tip = x - 0.33 * 840,
      width = random();
    const beam = ramp(
      back.createLinearGradient(x, -186, tip, 124),
      "#f7e1d000",
      "#ffdec6",
      "#ffddbd57",
      "#ffcf9b00",
    );
    back.globalAlpha = 0.049 * random();
    path(back, [
      [x, -186],
      [x + width * 100, -186],
      [tip + width * 168, 171],
      [tip, 171],
    ]);
    back.fillStyle = beam;
    back.fill();
  }
  back.globalAlpha = 1;
  glow(back, 0, 0, 350, 169, "#ab8983", 0.115);
  mat.mist(back, -126, 4, 571, 155, -0.28, 0.18);
  mat.mist(back, 117, 54, 546, 112, 0.1, 0.1);
  function draw(c: Context, w: number, h: number, t: number, active: number) {
    const points: Anchor[] = [];
    const wide = w / h > 1.77,
      dx = w * 0.342,
      dy = h * (wide ? 0.29 : 0.302);
    const radius = Math.min(w * (wide ? 0.069 : 0.087), h * 0.154);
    c.save();
    c.translate(w / 2, h * 0.475);
    c.save();
    c.globalAlpha = 0.94 + 0.06 * sin(t * 0.57);
    c.drawImage(veil, -w * 0.5, -h * 0.475, w, h);
    for (const p of dust) {
      c.globalAlpha =
        (0.4 + 0.32 * cos(t * 0.83 + p.x * 17)) * sin(p.x * PI) * sin(p.y * PI);
      const x = w * (p.x - 0.5 + 0.009 * cos(t + p.y * 5)),
        y = h * (p.y - 0.47 + 0.017 * sin(t * 0.45 + p.x * 8));
      const s = radius * (0.005 + 0.013 * p.r ** 3);
      c.fillStyle = "#e7c7ad";
      c.fillRect(x, y, s, s);
    }
    c.globalAlpha = 1;
    c.restore();
    if (wide) {
      const top = dy - radius * 0.42;
      c.drawImage(floor, -0.5 * w, top, w, 1.74 * radius);
      // Each foreground symbol masks part of the reflected shaft.
      for (const i of [-1, 0, 1]) {
        const x = i * dx * 0.73;
        c.save();
        c.translate(x, dy + radius * (i ? 0.59 : 0.84));
        c.transform(1, 0, i * 0.8, 1, 0, 0);
        const mask = ramp(
          c.createLinearGradient(0, 0, 0, radius * 0.78),
          "#080610ca",
          "#08061050",
          "#08061000",
        );
        c.fillStyle = mask;
        c.fillRect(-radius, 0, 2 * radius, radius * 0.78);
        c.restore();
      }
    }
    reflect(c, 0, dy + radius * 0.72, w * 0.38, "#ddad86");
    glow(c, 0, dy + radius * 0.75, w * 0.301, h * 0.1, "#f0c8ab", 0.15);
    const opening = smooth(1.64, 4.86, t);
    const turn = smooth(4.8, 8, t);
    // Dust is drawn on inclined tracks, separately from the symbols.
    c.save();
    c.globalAlpha = 0.15 + 0.78 * opening;
    for (let j = 0; j < 3; j++) {
      const angle =
        j === 0 ? 0 : (j === 1 ? 1 : -1) * (0.13 + 0.022 * cos(0.35 * t));
      c.save();
      c.rotate(angle);
      const rx = dx * (j ? 1.27 : 1),
        ry = dy * (j ? 0.73 : 1);
      c.strokeStyle = ramp(
        c.createLinearGradient(-rx, 0, rx, 0),
        "#ce947352",
        "#ffc18211",
        "#c58e7820",
        "#fcd3ac88",
        "#db9f6754",
      );
      c.lineWidth = Math.max(0.62, radius * 0.012);
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, tau);
      c.stroke();
      for (let k = 0; k < 90; k++) {
        const a = 0.29 * t + j * 2.1 - k * 0.009;
        const x = rx * cos(a),
          y = ry * sin(a);
        const alpha = c.globalAlpha;
        c.globalAlpha *= 0.56 * (1 - k / 90);
        const s = radius * 0.018;
        c.fillStyle = silk;
        if (k === 0) mat.spark(c, x, y, s * 7);
        else c.fillRect(x, y + radius * 0.036 * (dust[k].x - 0.5), s, s);
        c.globalAlpha = alpha;
      }
      c.restore();
    }
    c.restore();
    c.save();
    const src = 1 - smooth(1.86, 2.66, t);
    const star = radius * (0.143 + 0.034 * cos(t * 1.7) + 0.61 * src);
    glow(c, 0, 0, star * 7, star * 6, "#ffb06c", 0.35);
    glow(c, 0, 0, star * 3.3, star * 3.3, "#ffcd8b", 0.8);
    line(
      c,
      [0, -dy * 0.93],
      [0, dy * 0.92],
      ramp(
        c.createLinearGradient(0, -dy, 0, dy),
        "#fff0dd00",
        "#f5d5afda",
        "#fff0dd00",
      ),
      0.011 * radius,
    );
    glow(c, 0, 0, radius, 0.035 * radius, "#ffcc9c", 0.86);
    mat.spark(c, 0, 0, star * 1.2);
    c.fillStyle = ramp(
      c.createLinearGradient(0, -star * 0.55, 0, star * 0.55),
      "#fffdef",
      "#eac5a0",
      "#a17965",
      "#ffedd6",
    );
    c.beginPath();
    c.arc(0, 0, star * 0.48, 0, tau);
    c.fill();
    // During assembly, the two streams resolve into an unbroken line
    // above and two half-lines beneath before travelling out to the dial.
    if (t < 4.9) {
      const settled = smooth(0.1, 1.79, t),
        spread = smooth(1.9, 4.9, t);
      c.save();
      c.fillStyle = "#ffeacb";
      for (const [i, p] of dust.entries()) {
        const slot = i % 8,
          angle = laterHeavenBars[slot].angle - 0.81;
        const side = p.y > 0.5 ? 1 : -1;
        const x = (p.x - 0.5) * 2;
        const u =
          (side > 0 ? 0.13 * Math.sign(x) + 0.87 * x : x) * radius * 1.42;
        const farX = dx * cos(angle),
          farY = dy * sin(angle);
        const ease = spread ** (1 + p.r);
        const px = (1 - settled) * x * w * 0.32 + (1 - ease) * u + ease * farX;
        const py =
          (1 - settled) * sin(9 * x + t * 1.7) * h * 0.28 +
          (1 - ease) * side * radius * 0.31 +
          ease * farY;
        const size = radius * (0.012 + 0.029 * p.r);
        c.globalAlpha = (1 - spread) * (0.19 + 0.71 * p.r);
        c.fillRect(px, py, size, size);
      }
      c.restore();
    }
    if (src > 0) {
      const extend = 0.04 + 0.96 * smooth(0.04, 1.74, t);
      c.globalAlpha = src;
      c.scale(radius * 1.42 * extend, radius * 1.42 * extend);
      ingot(c, stone, -1, 1, -0.29, -0.13, t);
      ingot(c, stone, -1, -0.13, 0.14, -0.13, t);
      ingot(c, stone, 0.13, 1, 0.14, -0.13, t);
    }
    c.restore();
    const symbols = laterHeavenBars
      .map(({ angle, bits }, i) => {
        const a = angle - 0.81 * (1 - turn);
        const scale = radius * (1 + 0.151 * sin(a)) * (i === active ? 1.08 : 1);
        const form = smooth(1.76 + i * 0.107, 3.73 + i * 0.132, t);
        const x = dx * cos(a) * form,
          y = dy * sin(a) * form + 0.047 * scale * sin(0.96 * t + i);
        const yaw = 0.952 * cos(a) + 0.065 * sin(t * 0.61 + i);
        points[i] = {
          x: w / 2 + x,
          y: h * 0.475 + y,
          size: form > 0.48 ? scale * 1.15 : 0,
        };
        return { x, y, bits, yaw, scale, form, i };
      })
      .sort((a, b) => a.y - b.y);
    for (const { x, y, bits, yaw, scale, form, i } of symbols) {
      if (form <= 0) continue;
      c.save();
      c.translate(x, y);
      c.scale(scale * form, scale * form);
      c.globalAlpha = form;
      if (i === active) {
        glow(c, 0, -0.02, 1.62, 1.4, "#f6ab6f", 0.31);
        glow(c, 0, 0.72, 1, 0.08, "#ffcd95", 0.51);
      }
      for (let k = 0; k < 3; k++) {
        const y0 = (1 - k) * (0.339 + 0.15 * (1 - form)) - 0.075;
        const light =
          i === active
            ? t * 0.76 + k * 0.42
            : -3.2 + cos(k + t * 0.43 + i * 0.62);
        if (bits[k] === 1) ingot(c, stone, -1, 1, y0, yaw, light);
        else {
          ingot(c, stone, -1, -0.123, y0, yaw, light);
          ingot(c, stone, 0.123, 1, y0, yaw, light);
        }
      }
      c.restore();
    }
    c.restore();
    return points;
  }
  return {
    draw,
    dispose() {
      floor.width = floor.height = veil.width = veil.height = 0;
      mat.dispose();
    },
  };
}
export async function createPoster(
  canvas: HTMLCanvasElement,
  kind: "five" | "bagua",
  read: () => number,
  choose: (index: number) => void,
) {
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas unavailable");
  const art = kind === "five" ? await createFlow() : createCompass();
  let anchors: Anchor[] = [];
  function tap(e: MouseEvent) {
    const bounds = canvas.getBoundingClientRect();
    const x = ((e.clientX - bounds.left) * canvas.width) / bounds.width,
      y = ((e.clientY - bounds.top) * canvas.height) / bounds.height;
    let closest = Infinity,
      index = -1;
    for (const [i, p] of anchors.entries()) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= p.size && p.size > 0 && d < closest) {
        closest = d;
        index = i;
      }
    }
    if (index >= 0) choose(index);
  }
  canvas.addEventListener("click", tap);
  return {
    draw(seconds: number, still: boolean) {
      c.clearRect(0, 0, canvas.width, canvas.height);
      anchors = art.draw(
        c,
        canvas.width,
        canvas.height,
        still ? 8.5 : seconds,
        untrack(read),
      );
    },
    dispose() {
      canvas.removeEventListener("click", tap);
      art.dispose();
    },
  };
}
