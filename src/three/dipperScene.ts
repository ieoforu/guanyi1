import { stars, walls } from "../data/dippers.ts";
import { createDipperNight } from "./dipperNight.ts";
import {
  type DipperFrame,
  camera,
  clamp,
  ease,
  ignition,
  strokes,
} from "./dipperTimeline.ts";

const tau = Math.PI * 2;
const tint = { north: "#ffc264", south: "#64d9ff", pole: "#ffdc94" };
const ink = { north: "#ffdc96", south: "#9feaff", pole: "#ffe4af" };
type Context = CanvasRenderingContext2D;

function dot(c: Context, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function ring(c: Context, r: number, color: string, width = 1, progress = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, r, -tau / 4, tau * (progress - 0.25));
  c.stroke();
}
function stroke(
  c: Context,
  x: number,
  y: number,
  u: number,
  v: number,
  color: string,
  width: number,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function halo(c: Context, r: number, color: string) {
  const bloom = c.createRadialGradient(0, 0, 0, 0, 0, r);
  bloom.addColorStop(0, color + "f8");
  bloom.addColorStop(0.12, color + "99");
  bloom.addColorStop(0.34, color + "37");
  bloom.addColorStop(0.62, color + "0f");
  bloom.addColorStop(1, color + "00");
  c.fillStyle = bloom;
  c.fillRect(-r, -r, 2 * r, 2 * r);
}

// A bright core and two fans of tapered rays. The ignition wave travels
// farther than the steady light, then leaves the printed star name clear.
function star(
  c: Context,
  x: number,
  y: number,
  r: number,
  color: string,
  age: number,
  still: boolean,
) {
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = "lighter";
  const wave = still ? 1 : clamp(age / 1.6);
  const pulse = still ? 0 : Math.sin(Math.PI * ease(0, 1.16, age));
  const shimmer = still ? 1 : 1 + 0.06 * Math.sin(age * 2.3);
  const radius = r * shimmer * (1 + 0.55 * pulse);
  if (wave < 1) {
    c.save();
    c.globalAlpha *= 0.55 * (1 - wave);
    ring(c, r * (1 + 8 * Math.sqrt(wave)), color, 1.1);
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4,
        d = r * (2 + wave * (5 + 5 * Math.cos(j * 4.62)));
      dot(c, Math.cos(a) * d, Math.sin(a) * d, 1 + (j % 3) * 0.46, color);
    }
    c.restore();
  }
  halo(c, radius * 8, color);
  c.fillStyle = color + "b8";
  for (let i = 0; i < 8; i++) {
    const length = radius * (i % 2 ? 3.15 : i % 4 ? 5.3 : 5.7);
    c.beginPath();
    c.moveTo(-radius * 0.45, 0);
    c.lineTo(0, length);
    c.lineTo(radius * 0.45, 0);
    c.fill();
    c.rotate(tau / 8);
  }
  dot(c, 0, 0, radius * 0.87, "#fff9e5");
  c.restore();
}

function label(
  c: Context,
  x: number,
  y: number,
  name: string,
  size: number,
  color: string,
  font: string,
) {
  c.font = size + "px " + font;
  c.lineWidth = 5.5;
  c.strokeStyle = "#050d1dd9";
  c.strokeText(name, x, y);
  c.fillStyle = color;
  c.fillText(name, x, y);
}

function polarInset(c: Context, f: DipperFrame, still: boolean, font: string) {
  c.save();
  c.translate(320, 320);
  c.globalAlpha = f.pole;
  const trace = ease(0.42, 3.9, f.t);
  c.save();
  c.globalAlpha *= 0.46 * trace;
  halo(c, 153, "#935fc5");
  ring(c, 104, "#b6a0d980", 0.8, trace);
  ring(c, 49, "#f7c87aa1", 0.8, trace);
  c.setLineDash([0.8, 6.3]);
  ring(c, 112, "#d2b4f7", 1.5, trace);
  c.restore();
  for (const wall of walls) {
    const head = trace * (wall.length - 1);
    wall.forEach(([x, y], i) => {
      if (i > head) return;
      const [u, v] = wall[i + 1] ?? [x, y],
        p = clamp(head - i);
      stroke(c, x, y, x + (u - x) * p, y + (v - y) * p, "#c3a4f29a", 1.2);
      dot(c, x, y, 3.1 * ease(0, 0.23, trace), "#dbccff");
      if (i === Math.floor(head) && trace < 1)
        star(
          c,
          x + (u - x) * p,
          y + (v - y) * p,
          2.7 * trace,
          "#c4a0ff",
          2,
          still,
        );
    });
  }
  star(
    c,
    0,
    0,
    (5.4 + 3.6 * ease(0, 1, f.t)) * (1 + 0.45 * f.light),
    tint.pole,
    f.t,
    still,
  );
  c.globalAlpha *= ease(0.3, 1.25, f.t);
  label(
    c,
    0,
    -46,
    "北极星",
    still ? 22 : 22 - 6 * (1 - ease(3.3, 6, f.t)),
    ink.pole,
    font,
  );
  c.restore();
}

// The two tracks are inclined circles seen in projection. Near-side dust
// moves faster across the image and grows brighter as it comes forward.
function orbit(
  c: Context,
  angle: number,
  phase: number,
  color: string,
  trail: number,
) {
  c.save();
  c.rotate(angle);
  c.strokeStyle = color + "55";
  c.lineWidth = 0.9;
  c.beginPath();
  c.ellipse(0, 0, 326, 86, 0, 0, tau);
  c.stroke();
  c.globalAlpha *= trail;
  for (let i = 0; i < 60; i++) {
    const a = phase - i * 0.012;
    const z = Math.sin(a);
    const r = (2.25 + z * 0.7) * (1 - i / 60);
    dot(c, 326 * Math.cos(a), 86 * z, r, color + "77");
  }
  star(c, 326 * Math.cos(phase), 86 * Math.sin(phase), 3.1, color, 2, true);
  c.restore();
}

function engraving(c: Context, f: DipperFrame, still: boolean) {
  c.save();
  c.translate(320, 320);
  const time = still ? 0 : f.t;
  const fade = ease(0.6, 4.4, f.t);
  c.globalAlpha = fade * (0.13 + 0.75 * f.join);
  ring(c, 295, "#f5c67e", 1.3);
  ring(c, 302, "#dfbd7a80", 0.9);
  ring(c, 273, "#d9ae7266", 0.8);
  c.save();
  c.rotate(time * 0.012);
  c.beginPath();
  for (let i = 0; i < 240; i++) {
    const r = i % 10 === 0 ? 279 : i % 5 === 0 ? 284 : 288;
    const a = (tau * i) / 240;
    const x = Math.cos(a),
      y = Math.sin(a);
    c.moveTo(x * r, y * r);
    c.lineTo(x * 292, y * 292);
  }
  c.lineWidth = 1.2;
  c.strokeStyle = "#f1c07e";
  c.stroke();
  c.restore();
  c.save();
  c.setLineDash([0.7, 7]);
  ring(c, 184, "#afd6fb92", 1.4);
  ring(c, 241, "#c6adff87", 1.2);
  c.restore();
  if (f.join > 0) {
    c.globalAlpha = f.join;
    const trail = still ? 0 : 1 - ease(36, 39.5, time);
    orbit(c, -0.49, (time - 33) * 0.35, tint.north, trail);
    orbit(c, 0.49, Math.PI - (time - 33) * 0.35, tint.south, trail);
    const sweep = ease(28, 34, f.t);
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      const lit = ease(i / 14, (i + 2) / 14, sweep);
      if (!lit) continue;
      const size = (i % 3 === 2 ? 1.28 : 1) * lit;
      c.save();
      c.translate(0, -303);
      c.scale(size, size);
      c.fillStyle = "#f7d69d";
      c.beginPath();
      c.moveTo(0, -9);
      c.lineTo(-5, 0);
      c.lineTo(0, 9);
      c.lineTo(5, 0);
      c.fill();
      c.restore();
    }
    if (!still && sweep < 1) {
      c.rotate(sweep * tau);
      star(c, 0, -296, 4, tint.pole, 2, still);
    }
  }
  c.restore();
}

function traceDippers(
  c: Context,
  f: DipperFrame,
  still: boolean,
  font: string,
) {
  for (const [i, { from, to, group }] of strokes.entries()) {
    const p = f.segments[i];
    if (!p) continue;
    const a = stars[from],
      b = stars[to];
    const x = a.x + (b.x - a.x) * p,
      y = a.y + (b.y - a.y) * p;
    const color = tint[group];
    c.globalAlpha = f[group];
    stroke(c, a.x, a.y, x, y, color + "1b", 8 + f.light * 5);
    stroke(c, a.x, a.y, x, y, color + "57", 3.9);
    stroke(c, a.x, a.y, x, y, ink[group], 1.55 + f.light);
    if (p < 1) {
      const tail = Math.max(0, p - 0.3);
      stroke(
        c,
        a.x + (b.x - a.x) * tail,
        a.y + (b.y - a.y) * tail,
        x,
        y,
        "#fffceb",
        2.25,
      );
      star(c, x, y, 3.3, color, 2, still);
    }
  }
  for (const [i, s] of stars.entries()) {
    if (!f.points[i]) continue;
    const age = f.t - ignition[i];
    c.globalAlpha = f[s.group] * f.points[i];
    star(c, s.x, s.y, s.r * (1 + 0.36 * f.light), tint[s.group], age, still);
    c.globalAlpha *= ease(0.33, 1, age);
    label(c, s.x + s.dx, s.y + s.dy - 5, s.name, 23, ink[s.group], font);
  }
  c.globalAlpha = ease(30.8, 34, f.t);
  label(c, 139, 306, "北斗七星", 25, ink.north, font);
  label(c, 500, 326, "南斗六星", 25, ink.south, font);
}

export function createDipperScene(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas unavailable");
  const c = ctx;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paintNight: ReturnType<typeof createDipperNight>;
  let centerX = 0,
    centerY = 0,
    heightOverSide = 1,
    scale = 1;
  const font = getComputedStyle(stage).fontFamily;
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const area = stage.getBoundingClientRect();
    const w = bounds.width,
      h = bounds.height;
    if (!w || !h || !area.width || !area.height) return;
    centerX = area.left - bounds.left + area.width / 2;
    centerY = area.top - bounds.top + area.height / 2;
    scale = Math.min(area.width, area.height) / 640;
    heightOverSide = area.height / (640 * scale);
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(3600000 / (w * h)),
    );
    const width = Math.round(w * dpr),
      height = Math.round(h * dpr);
    if (paintNight && canvas.width === width && canvas.height === height)
      return;
    canvas.width = width;
    canvas.height = height;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineCap = "round";
    paintNight = createDipperNight(w, h, dpr);
  }
  function draw(f: DipperFrame) {
    if (!paintNight) return;
    const still = reduced.matches;
    paintNight(c, still ? 0 : f.t);
    c.save();
    c.translate(centerX, centerY);
    const { cx, cy, zoom } = camera(f, heightOverSide, still);
    const factor = scale * zoom;
    c.scale(factor, factor);
    c.translate(-cx, -cy);
    engraving(c, f, still);
    polarInset(c, f, still, font);
    traceDippers(c, f, still, font);
    c.restore();
  }
  resize();
  return { resize, draw };
}
