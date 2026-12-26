import {
  makeMaterials,
  glow,
  ramp,
  tau,
  iris,
  silk,
  copper,
  line,
  path,
  type Point,
  type Context,
  type Materials,
} from "./xuMaterial.ts";
import { dippers, stars, walls } from "../data/dippers.ts";
import { sampleDippers, strokes, ease } from "./dipperTimeline.ts";
import { drawChanges, drawPalaces } from "./xuStone.ts";

type Subject = "ziwei" | "yi" | "qimen";

// The same two local projections, translated as groups around a larger
// polar inset. No synthetic connections between the two constellations.
const sky = stars.map((s) =>
  s.group === "north"
    ? {
        x: 54 + (s.x - 319) * 0.99,
        y: -178 + (s.y - 175) * 0.99,
      }
    : {
        x: 49 + (s.x - 310) * 0.97,
        y: 176 + (s.y - 429) * 0.97,
      },
);

function flare(c: Context, x: number, y: number, r: number) {
  glow(c, x, y, r, r, "#b59be9", 0.28);
  glow(c, x, y, r * 0.38, r * 0.38, silk, 0.58);
  glow(c, x, y, r * 1.27, r * 0.019, "#fff4ef");
  glow(c, x, y, r * 0.019, r * 1.04, "#fff4ef");
  c.fillStyle = "#fff9f9";
  c.beginPath();
  c.arc(x, y, Math.max(1.9, r * 0.075), 0, tau);
  c.fill();
}

function starWheel(c: Context, t: number, open: number) {
  c.save();
  c.scale(1, 0.37 + 0.015 * Math.sin(0.36 * t));
  c.rotate(t * 0.015);
  c.lineWidth = 1.3;
  const sweep = tau / 12;
  for (let i = 0; i < 12; i++) {
    const w = 0.5 + 0.5 * Math.sin(i * 1.8 + t * 0.45);
    const radius = 152 + 338 * open;
    c.rotate(sweep);
    c.beginPath();
    c.arc(0, 0, radius, 0, sweep);
    c.arc(0, 0, 151, sweep, 0, true);
    c.closePath();
    const g = c.createRadialGradient(0, 0, 145, 0, 0, radius);
    g.addColorStop(0, "#8544fc32");
    g.addColorStop(0.43, "#826ed105");
    g.addColorStop(0.82, "#8c5cf719");
    g.addColorStop(1, "#ac79ff53");
    c.fillStyle = g;
    c.globalAlpha *= 0.32 + w * 0.52;
    c.fill();
    const edge = ramp(
      c.createLinearGradient(142, 0, radius, 0),
      "#cfb5ff36",
      "#e7d7ffd6",
      "#b694ff33",
    );
    line(c, [149, 0], [radius, 0], edge, 1.35);
    c.globalAlpha /= 0.32 + w * 0.52;
  }
  for (const radius of [151, 245, 490]) {
    c.save();
    c.scale(1, 1 / 0.37);
    c.lineWidth = radius === 245 ? 0.93 : 0.76;
    c.strokeStyle = ramp(
      c.createLinearGradient(-radius, 0, radius, 0),
      "#bb9bff42",
      "#d3bbffa3",
      "#a98bfa2c",
      "#dfc7ff9f",
      "#9e7ffb43",
    );
    c.beginPath();
    c.ellipse(0, 0, radius, 0.37 * radius, 0, 0, tau);
    c.stroke();
    c.restore();
  }
  c.restore();
}

function drawSky(c: Context, m: Materials, t: number, narrow: boolean) {
  const cycle = t % 17;
  const time = cycle * 3.15;
  const state = sampleDippers(time);
  const fade = 1 - ease(15.3, 17, cycle);
  const expand = ease(7.9, 11.8, cycle) * fade;
  const shift = 28 * Math.sin(t * 0.27);
  m.mist(c, 80, -201 + shift, 1330, 247, 0.112, 0.45);
  m.mist(c, -370, -216, 774, 215, 0.96 + 0.074 * Math.sin(t * 0.33), 0.33);
  m.mist(
    c,
    -235,
    293 + shift,
    1770,
    246,
    0.19 + 0.05 * Math.cos(t * 0.4),
    0.76,
  );
  m.mist(
    c,
    -127,
    260 - shift,
    1640,
    221,
    -0.2 + 0.04 * Math.sin(t * 0.36),
    0.48,
  );
  glow(c, 331, 188 + shift, 88, 54, copper, 0.065);
  m.stream(
    c,
    [
      [-923, 166],
      [-412, 149 + shift],
      [-117, 418],
      [417, 330],
    ],
    t * 0.054,
    1,
    93,
    755,
  );
  m.stream(
    c,
    [
      [-602, -245],
      [-189, -36 + shift],
      [98, -356],
      [650, -91],
    ],
    t * 0.053,
    0,
    104,
    622,
  );
  m.stream(
    c,
    [
      [42, 351],
      [258, 183],
      [463, 313 - shift],
      [642, -189],
    ],
    t * 0.061,
    2,
    44,
    386,
  );
  m.stream(
    c,
    [
      [-559, -27],
      [-493, -112],
      [-374, -160],
      [-295, -361],
    ],
    t * 0.069,
    2,
    51,
    206,
  );
  c.save();
  c.globalAlpha = 0.47 + 0.44 * expand;
  starWheel(c, t, 0.78 + 0.22 * expand);
  c.restore();
  glow(c, 0, 0, 296, 135, iris, 0.22);
  glow(c, 0, 0, 210, 51, silk, 0.19);
  for (const wall of walls) {
    const points = wall.map(([x, y]): Point => [x * 1.28, y * 0.82]);
    path(c, points);
    c.strokeStyle = "#d9c0ff60";
    c.lineWidth = 0.9;
    c.stroke();
    for (const p of points) m.spark(c, ...p, 6, 1);
  }
  flare(c, 0, 0, 84 + Math.sin(t * 1.33) * 4);
  for (const [i, s] of strokes.entries()) {
    const a = sky[s.from],
      b = sky[s.to],
      p = state.segments[i];
    c.globalAlpha = 1;
    line(c, [a.x, a.y], [b.x, b.y], "#d9c4ff39", 0.98);
    if (p > 0) {
      const x = a.x + (b.x - a.x) * p,
        y = a.y + (b.y - a.y) * p;
      c.globalAlpha = fade;
      line(c, [a.x, a.y], [x, y], "#b791fe49", 3);
      line(c, [a.x, a.y], [x, y], "#fff4fad3", 1.15);
      if (p < 1) m.spark(c, x, y, 12);
    }
  }
  for (const [i, { x, y }] of sky.entries()) {
    const lit = state.points[i] * fade;
    c.globalAlpha = 0.33 + 0.67 * lit;
    const r = stars[i].r * (0.46 + 1.6 * lit + 0.24 * Math.sin(i + t * 1.4));
    m.spark(c, x, y, r * 1.56);
    if (lit > 0) {
      c.globalAlpha *= lit;
      flare(c, x, y, r * 1.25);
    }
  }
  c.globalAlpha = 1;
  c.font = (narrow ? 31 : 20) + 'px "Songti SC","Noto Serif CJK SC",serif';
  c.fillStyle = "#e9e0f6";
  for (const group of dippers) {
    const north = group.group === "north";
    const from = sky[north ? 6 : 11];
    const x = 301,
      y = north ? -233 : 215;
    path(c, [
      [from.x + 14, from.y],
      [x, y],
      [x + 29, y],
    ]);
    c.strokeStyle = "#e1d2f89f";
    c.lineWidth = 0.96;
    c.stroke();
    c.fillText(group.name, x + 39, y + 7);
  }
}

export function createModuleArt(canvas: HTMLCanvasElement, kind: Subject) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  const ctx = context;
  const portrait = matchMedia("(max-aspect-ratio: 1/1)");
  const materials = makeMaterials(kind);
  const backdrop = document.createElement("canvas");
  backdrop.width = 0;
  const ground = backdrop.getContext("2d", { alpha: false });
  if (!ground) throw new Error("Backdrop unavailable");
  const bg = ground;
  // The light field is static. Rasterise it at half resolution on resize
  // to avoid evaluating a full-screen radial gradient on every frame.
  function paintBackground(w: number, h: number, mobile: boolean) {
    const ratio = Math.min(0.5, 780 / Math.max(w, h));
    const width = Math.max(1, Math.round(w * ratio));
    const height = Math.max(1, Math.round(h * ratio));
    if (backdrop.width !== width || backdrop.height !== height) {
      backdrop.width = width;
      backdrop.height = height;
      const x = width * (mobile ? 0.5 : 0.65),
        y = height * (mobile ? 0.68 : 0.51);
      const background = bg.createRadialGradient(
        x,
        y,
        0,
        x,
        y,
        Math.min(width * 0.63, height * 0.82),
      );
      background.addColorStop(0, kind === "ziwei" ? "#211737" : "#1b1425");
      background.addColorStop(1, "#090812");
      bg.fillStyle = background;
      bg.fillRect(0, 0, width, height);
    }
    ctx.drawImage(backdrop, 0, 0, w, h);
  }
  const render =
    kind === "yi" ? drawChanges : kind === "qimen" ? drawPalaces : drawSky;
  const poster = kind === "yi" ? 2.7 : kind === "ziwei" ? 12.9 : 5.6;
  function draw(seconds: number, still: boolean) {
    const w = canvas.width,
      h = canvas.height;
    if (!w || !h) return;
    const t = still ? poster : seconds;
    const mobile = portrait.matches;
    const span = kind === "yi" ? 710 : kind === "ziwei" ? 1040 : 952;
    const scale = mobile
      ? Math.min(w / span, (h * 0.61) / 672)
      : Math.min(w / 1430, h / 694);
    paintBackground(w, h, mobile);
    ctx.save();
    ctx.translate(w * (mobile ? 0.5 : 0.65), h * (mobile ? 0.671 : 0.49));
    ctx.scale(scale, scale);
    ctx.globalCompositeOperation = "lighter";

    ctx.save();
    ctx.globalAlpha = kind === "ziwei" ? 0.72 : 0.43;
    materials.stars(ctx, t, kind === "ziwei" ? 1 : 2);
    ctx.restore();
    render(ctx, materials, t, mobile);
    ctx.restore();

    // A transparent reading area for the real heading and controls.
    const shade = mobile
      ? ctx.createLinearGradient(0, 0, 0, h * 0.5)
      : ctx.createLinearGradient(0, 0, w * 0.48, 0);
    shade.addColorStop(0, "#090812dc");
    shade.addColorStop(0.52, "#090812b1");
    shade.addColorStop(1, "#09081200");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, mobile ? w : w * 0.48, mobile ? h * 0.5 : h);
  }
  return {
    draw,
    dispose() {
      materials.dispose();
      backdrop.width = backdrop.height = 0;
    },
  };
}
