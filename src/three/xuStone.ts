import { getHex, hexagrams } from "../engine.js";
import { palaces } from "../data/palaceAtlas.ts";
import { ease } from "./dipperTimeline.ts";
import {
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

// The fourth line changes in 家人. Index zero is the lowest line.
const family = hexagrams.find((h) => h.number === 37)!;
const changed = getHex(family.bits.map((v, i) => (i === 3 ? 1 - v : v)))!;

function metal(
  c: Context,
  m: Materials,
  x: number,
  y: number,
  width: number,
  slope: number,
  i: number,
  t: number,
  lit: number,
) {
  c.save();
  c.translate(x, y);
  c.transform(1, slope, 0, 1, 0, 0);
  const h = 41,
    depth = 14;
  const shine = 246 + 122 * Math.sin(t * 0.78 + i * 0.46);
  const focus = shine - (x + 266);
  const v = 8 + i * 1.5;
  c.globalCompositeOperation = "source-over";
  path(c, [
    [0, h],
    [width, h],
    [width + depth, h + v],
    [depth, h + v],
  ]);
  c.fillStyle = ramp(
    c.createLinearGradient(0, h, width, h + v),
    "#0c0910",
    "#1d1118",
    "#47211c",
    "#140e12",
    "#0b090e",
  );
  c.fill();
  path(c, [
    [width, 0],
    [width + depth, v],
    [width + depth, h + v],
    [width, h],
  ]);
  c.fillStyle = "#100b13";
  c.fill();
  c.strokeStyle = "#ae7b6450";
  c.lineWidth = 0.9;
  c.stroke();
  const grain = m.stone!;
  c.save();
  if (i % 2) {
    c.translate(width, 0);
    c.scale(-1, 1);
  }
  c.drawImage(
    grain,
    ((x + 266) / 532) * grain.width,
    (i % 3) * 7,
    (width / 532) * grain.width,
    48,
    0,
    0,
    width,
    h,
  );
  c.restore();
  c.save();
  c.beginPath();
  c.rect(0, 0, width, h);
  c.clip();
  c.globalCompositeOperation = "lighter";
  // Tilt the key light across each face to expose the brushed inclusions.
  glow(c, focus, h * 0.43, 207, 123, "#ada0ce", 0.38);
  glow(c, focus - 23, -19, 79, 78, "#f6cdb1", 0.35);
  glow(c, focus + 200, h * 0.5, 112, 72, "#7972a4", 0.27);
  if (lit > 0) glow(c, -x, h * 0.9, 110, 44, copper, 0.62 * lit);
  c.restore();
  c.globalCompositeOperation = "lighter";
  const beam = ramp(
    c.createLinearGradient(0, 0, width, 0),
    "#ffddc3c7",
    "#f5d3c3",
    "#c1afc7b2",
    "#fff2dd",
    "#ffdbc8",
  );
  line(c, [0, 0], [width, 0], beam, 1.35);
  line(c, [0, 0.7], [0, h], "#d19680aa", 0.8);
  line(c, [width, 0.7], [width, h], "#ecb48e85", 0.9);
  line(
    c,
    [0, h],
    [width, h],
    ramp(
      c.createLinearGradient(0, 0, width, 0),
      "#d89b7838",
      "#eb9a76aa",
      "#b0797757",
      "#d58c8099",
      "#ba7a5350",
    ),
    1,
  );
  if (focus > 0 && focus < width) {
    glow(c, focus, 0, 98, 5, "#ffdaaf", 0.45);
    glow(c, focus, 0, 55, 21, "#fac69b", 0.28);
    glow(c, focus, 0, 23, 2.9, silk, 0.92);
  }
  if (lit > 0) {
    glow(c, x < 0 ? width : 0, h, 46, 14, copper, 0.62 * lit);
    m.spark(c, x < 0 ? width : 0, h, lit * 17, 2);
  }
  c.restore();
}

// A few trigrams in soft focus at a different depth, behind the six lines.
function distant(
  c: Context,
  bits: number[],
  x: number,
  y: number,
  scale: number,
  slope: number,
  t: number,
) {
  c.save();
  c.translate(x, y + Math.sin(t * 0.53 + x) * 10);
  c.transform(scale, slope, 0, scale, 0, 0);
  bits.forEach((yang, i) => {
    const y = (2 - i) * 27;
    for (let j = -2; j <= 2; j++) {
      c.fillStyle = ramp(
        c.createLinearGradient(0, y, 140, y),
        "#7d6eac13",
        "#f8c6a437",
        "#a69cbc1f",
      );
      c.fillRect(0, y + j * 3, yang ? 140 : 58, 10);
      if (!yang) c.fillRect(82, y + j * 3, 58, 10);
    }
    glow(c, 72 + 33 * Math.sin(t * 0.72 + x), y + 3, 42, 12, "#ffdbb3", 0.23);
  });
  c.restore();
}

export function drawChanges(
  c: Context,
  m: Materials,
  time: number,
  mobile: boolean,
) {
  const t = time % 9;
  const change = ease(3, 5.3, t) * (1 - ease(7.6, 9, t));
  const pulse = Math.sin(Math.PI * change);
  const sway = Math.cos(0.52 * time);
  m.mist(c, 320, -150, 1320, 315, -0.69 + 0.05 * sway, 0.24);
  m.mist(c, 63, 190, 1680, 407, -0.136 + 0.046 * sway, 0.14);
  glow(c, 127, 14, 454, 343, "#8370b1", 0.09);
  c.save();
  c.globalAlpha = 0.66;
  distant(c, family.lower!.bits, -464, -281, 0.87, 0.14, time);
  distant(c, family.upper!.bits, -448, 24, 0.62, 0.07, time);
  distant(c, changed.upper!.bits, 345, -243, 1.12, -0.16, time);
  distant(c, changed.lower!.bits, 455, 76, 0.74, -0.08, time);
  c.restore();

  // Low-angle floor reflection. The same moving key drives the reflection
  // and all six edges, with a soft falloff away from the horizon.
  const shine = 25 + 108 * Math.sin(time * 0.78);
  glow(c, 6, 276, 862, 134, "#8875a6", 0.19);
  glow(c, 16, 266, 704, 25, "#baaaa4", 0.18);
  glow(c, shine, 282, 92, 67, "#ffe2c6", 0.17);
  glow(c, shine, 268, 118, 2.2, "#ffe0ba", 0.61);
  glow(c, -280, 259, 65, 55, copper, 0.15);
  for (let i = 1; i < 35; i++) {
    const r = Math.sin(i * 427.1),
      y = 266 + i * 0.63 + r * 2.8;
    const x = shine + 276 * Math.sin(i * 213);
    line(
      c,
      [x - 161, y],
      [x + 161, y],
      ramp(
        c.createLinearGradient(x - 161, y, x + 161, y),
        "#ffdec500",
        "#ffe9dd23",
        "#ffedcf00",
      ),
      0.56,
    );
  }

  m.stream(
    c,
    [
      [-540, -174],
      [-87, -272 + sway * 12],
      [-320, 50],
      [60, -33],
    ],
    time * 0.137,
    0,
    35,
    411,
  );
  m.stream(
    c,
    [
      [0, -61],
      [190, 32],
      [429, -68 + sway * 15],
      [548, -162],
    ],
    time * 0.102,
    2,
    55,
    590,
  );

  for (let i = 0; i < 6; i++) {
    const at = i * 0.153;
    const form = 0.31 + 0.69 * ease(at, at + 1.09, time);
    const pos = 2.5 - i;
    const y = pos * 79 - 18 + 5 * Math.sin(time * 0.57 + i * 0.097);
    const slope = -0.012 - i * 0.018 + 0.011 * sway;
    const bit = family.bits[i] + (changed.bits[i] - family.bits[i]) * change;
    const gap = (1 - bit) * 36;
    const width = 266 * (0.76 + 0.24 * form);
    const lit = i === 3 ? pulse : 0;
    c.save();
    c.globalAlpha = form;
    c.translate(0, (1 - form) * pos * 34);
    if (gap > 0.52) {
      metal(c, m, -width, y - slope * width, width - gap, slope, i, time, lit);
      metal(c, m, gap, y + slope * gap, width - gap, slope, i, time, lit);
    } else
      metal(c, m, -width, y - slope * width, width * 2, slope, i, time, lit);
    c.restore();
  }
  // Dust threads cross in front only at the changing line and the two
  // lower gaps, so the division of every yin line remains readable.
  m.stream(
    c,
    [
      [-297, -172],
      [-142, -187],
      [-116, -51 + sway * 20],
      [94, 12],
    ],
    time * 0.164,
    2,
    26 + pulse * 18,
    840,
  );
  m.stream(
    c,
    [
      [-430, -129],
      [-372, -138],
      [-342, -209],
      [-213, -162],
    ],
    time * 0.13,
    0,
    23,
    362,
  );
  m.stream(
    c,
    [
      [-78, 160],
      [72, 28],
      [315, 185 + sway * 20],
      [515, -42],
    ],
    time * 0.14,
    0,
    35,
    875,
  );
  glow(c, -11, -26, 87, 26, copper, 0.16 + 0.36 * pulse);
  if (!mobile) {
    m.stream(
      c,
      [
        [-760, 325],
        [-481, 263],
        [-268, 317],
        [-228, 366],
      ],
      time * 0.083,
      2,
      43,
      330,
    );
  }
}

type Projection = (x: number, z: number, y?: number) => Point;
type Quad = [Point, Point, Point, Point];
const square = (
  project: Projection,
  x: number,
  z: number,
  r: number,
  h: number,
): Quad => [
  project(x - r, z - r, h),
  project(x + r, z - r, h),
  project(x + r, z + r, h),
  project(x - r, z + r, h),
];

// The far edge always corresponds to south. The camera moves through a
// small arc only, without reordering the board or changing its orientation.
function viewpoint(t: number): Projection {
  const yaw = 0.334 + 0.072 * Math.sin(t * 0.52);
  const a = Math.cos(yaw),
    b = Math.sin(yaw);
  const pitch = 0.708 + 0.06 * Math.cos(t * 0.46);
  const u = Math.cos(pitch),
    v = Math.sin(pitch);
  return (x, z, y = 0) => {
    const depth = x * b + z * a;
    const perspective = 2110 / (2110 - depth * u + y * v);
    return [(x * a - z * b) * perspective, (depth * v + y * u) * perspective];
  };
}

function pane(c: Context, m: Materials, points: Quad) {
  const [a, , b] = points;
  path(c, points);
  c.closePath();
  c.fillStyle = ramp(
    c.createLinearGradient(...a, ...b),
    "#efb78616",
    "#b8a6f104",
    "#d6b3ca07",
    "#fff1db14",
  );
  c.fill();
  c.strokeStyle = ramp(
    c.createLinearGradient(...a, ...b),
    "#ffe1aeca",
    "#e7b68937",
    "#b59dbd2d",
    "#ffe1bd86",
  );
  c.lineWidth = 1;
  c.stroke();
  for (const p of points) m.spark(c, ...p, 5);
}

function slab(
  c: Context,
  m: Materials,
  face: Quad,
  bottom: Quad,
  light: number,
  t: number,
  i: number,
) {
  c.save();
  const [a, b, d, e] = face;
  c.globalCompositeOperation = "source-over";
  for (let edge = 0; edge < 4; edge++) {
    const next = (edge + 1) % 4;
    const p = face[edge],
      q = face[next];
    path(c, [p, q, bottom[next], bottom[edge]]);
    c.closePath();
    c.fillStyle = ramp(
      c.createLinearGradient(...p, ...q),
      "#3c2426",
      "#130f16",
      "#08070d",
      "#120e11",
      "#251719",
    );
    c.fill();
    c.strokeStyle = "#efb79052";
    c.lineWidth = 0.8;
    c.stroke();
  }
  path(c, face);
  c.closePath();
  c.save();
  c.clip();
  c.fillStyle = "#0c0b12";
  c.fill();
  // Draw in a tangent plane with a slight overscan for the perspective
  // difference at the near edge, clipping to the true projected silhouette.
  c.save();
  c.transform(b[0] - a[0], b[1] - a[1], e[0] - a[0], e[1] - a[1], a[0], a[1]);
  c.translate(0.5, 0.5);
  c.rotate((i * Math.PI) / 2);
  const crop = 1.17 + 0.2 * Math.sin(i * 1.46) ** 2;
  c.drawImage(m.stone!, -crop / 2, -crop / 2, crop, crop);
  c.restore();
  c.globalCompositeOperation = "lighter";
  const spec = 0.5 + 0.5 * Math.cos(i * 1.1 + t * 0.58);
  const x = e[0] + (d[0] - e[0]) * spec;
  const y = e[1] + (d[1] - e[1]) * spec;
  glow(c, x, y, 141, 82, "#e7cbe4", 0.14 + spec * 0.21);
  glow(c, x, y, 49, 35, silk, 0.31);
  glow(c, a[0], a[1], 127, 97, "#dfc3a5", 0.37 * (1 - spec) + 0.06);
  glow(c, d[0], d[1], 120, 126, iris, 0.19);
  if (light > 0)
    glow(
      c,
      (d[0] + a[0]) * 0.5,
      (d[1] + a[1]) * 0.5,
      146,
      115,
      copper,
      light * 0.33,
    );
  c.restore();
  c.globalCompositeOperation = "lighter";
  for (let j = 0; j < 4; j++) {
    const p = face[j],
      q = face[(j + 1) % 4];
    line(
      c,
      p,
      q,
      ramp(
        c.createLinearGradient(...p, ...q),
        "#ffe8bbec",
        "#c2aabb4a",
        "#b6a4b579",
        "#ffe0cdb1",
      ),
      j === 2 ? 1.33 : 0.94,
    );
  }
  glow(c, x, y, 22, 5, "#ffcca7", 0.41);
  m.spark(c, x, y, 9);
  m.spark(c, ...a, 5 + 5 * (1 - spec));
  c.restore();
}

function crown(c: Context, m: Materials, project: Projection, seconds: number) {
  for (let j = 0; j < 3; j++) {
    const radius = 44 + 17 * j;
    const p: Point[] = [];
    for (let i = 0; i < 89; i++) {
      const angle = (tau * i) / 88;
      const v = project(radius * Math.cos(angle), radius * Math.sin(angle), -8);
      p.push(v);
      if (j === 1 && i % 2 === 0) m.spark(c, ...v, 2.8);
    }
    path(c, p);
    c.strokeStyle = "#ffcb9588";
    c.lineWidth = 0.8;
    c.stroke();
    const hot = seconds * (j % 2 === 0 ? 0.74 : -0.55) + j;
    const beacon = project(radius * Math.cos(hot), radius * Math.sin(hot), -8);
    m.spark(c, ...beacon, 14);
    glow(c, ...beacon, 24, 19, copper, 0.29);
  }
}

export function drawPalaces(
  c: Context,
  m: Materials,
  time: number,
  mobile: boolean,
) {
  const project = viewpoint(time);
  const swing = Math.sin(time * 0.54),
    t = time % 8;
  const layer = ease(1.9, 4.3, t) * (1 - ease(6.74, 8, t));
  const side = 192 + layer * 13;
  m.mist(c, 45, -142, 1280, 222, -0.39 + 0.08 * swing, 0.17);
  m.mist(c, 0, 185, 1270, 260, 0.25 + 0.13 * swing, 0.29);
  m.mist(c, -376, -336, 1155, 197, 0.55 + 0.02 * swing, 0.2);
  // A warm shaft and fine suspended dust behind the slabs.
  c.save();
  c.translate(-245, -174);
  c.rotate(0.52 + 0.03 * swing);
  glow(c, 0, 0, 511, 82, "#ffd9ac", 0.13);
  glow(c, -66, -7, 332, 31, "#ffd9ac", 0.1);
  glow(c, -46, 17, 430, 17, "#ffd9ac", 0.07);
  c.restore();
  glow(c, 82, 39, 357, 232, "#cb3626", 0.113);
  glow(c, -272, -229, 77, 43, "#e69b74", 0.09);
  glow(c, -305, 207, 89, 63, "#ed4c2e", 0.138);
  m.stream(
    c,
    [
      [-419, 338],
      [-351, -12],
      [588, -463],
      [426, -169],
    ],
    time * 0.136,
    2,
    36,
    970,
  );
  m.stream(
    c,
    [
      [-403, 303],
      [-302, 391],
      [112, 276],
      [431, -293],
    ],
    time * 0.109,
    2,
    28,
    663,
  );
  m.stream(
    c,
    [
      [-389, 264],
      [-362, 325],
      [-261, 365],
      [113, 224],
    ],
    time * 0.09,
    0,
    19,
    328,
  );
  c.save();
  c.globalAlpha = 0.46 + 0.47 * layer;
  const move = 80 + 92 * layer;
  pane(c, m, square(project, 0, 0, 310, 40));
  for (const direction of [-1, 1]) {
    const p = project(-283, -63 * direction, -move),
      q = project(278, -63 * direction, -move);
    pane(c, m, [
      p,
      q,
      project(278, -63 * direction, move),
      project(-283, -63 * direction, move),
    ]);
  }
  pane(c, m, [
    project(-109, -283, -move),
    project(-109, 284, -move),
    project(-109, 284, move),
    project(-109, -283, move),
  ]);
  c.restore();

  const distance = ease(4.48, 7.87, t) * 8;
  const positions = palaces.map(({ index }) => {
    const x = ((index % 3) - 1) * side,
      z = (Math.floor(index / 3) - 1) * side;
    const focus = ease(0.085 * index, 1.31 + 0.085 * index, time);
    const drop = (1 - focus) * (-120 + index * 21);
    const y = index === 4 ? 0 : drop + 4 * Math.sin(time * 0.92 + index * 0.78);
    return { x, z, y, focus };
  });
  const corners = positions.map(({ x, z, y, focus }) =>
    square(project, x, z, 83 * (0.61 + 0.39 * focus), y),
  );
  for (const { index: i, angle } of palaces) {
    const { x, z, y, focus } = positions[i];
    const step = angle / 45;
    const pulse =
      i === 4
        ? 0.68
        : Math.max(0, 1 - Math.abs(distance - step)) *
          ease(4.3, 4.9, t) *
          (1 - ease(7.35, 7.98, t));
    c.save();
    c.globalAlpha = 0.32 + 0.68 * focus;
    slab(
      c,
      m,
      corners[i],
      square(project, x, z, 83 * (0.61 + 0.39 * focus), y + 32),
      pulse,
      time,
      i,
    );
    if (i === 4) crown(c, m, project, time);
    c.restore();
  }
  const lower = project(0, 0, 378),
    upper = project(0, 0, -301);
  const left = project(-444, 0, -46),
    right = project(440, 0, -46);
  line(
    c,
    upper,
    lower,
    ramp(
      c.createLinearGradient(...upper, ...lower),
      "#ffceb1de",
      "#f9c38352",
      "#ffc29f00",
      "#fbac7a55",
      "#ffd19a82",
    ),
    1,
  );
  line(c, left, right, "#ffdb9748", 0.74);
  for (const p of [lower, upper, left, right]) m.spark(c, ...p, 14);
  for (let i = 0; i < 98; i++) {
    const u = (i / 98 + time * 0.085) % 1;
    m.spark(
      c,
      ...project(-444 + 884 * u, 0, -46),
      2.5 + 1.6 * Math.cos(i * 0.49),
    );
  }
  // Follow the actual compass angles. A smooth arc connects neighbouring
  // palaces without ever substituting a fictitious time-specific chart.
  if (t >= 4.3) {
    c.save();
    c.globalAlpha = ease(4.3, 4.96, t) * (1 - ease(7.35, 8, t));
    const angle = (distance * tau) / 8;
    for (let j = 0; j < 108; j++) {
      const a = angle - j * 0.009;
      const r = side / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const p = project(r * Math.sin(a), -r * Math.cos(a), -57);
      m.spark(c, ...p, (1 - j / 108) * (j === 0 ? 18 : 5), j % 8 === 0 ? 0 : 2);
      if (!j) glow(c, ...p, 38, 28, copper, 0.78);
    }
    c.restore();
  }
  for (const { index: i, name } of palaces) {
    const { x, z, y, focus } = positions[i];
    const center = project(x, z, y);
    c.save();
    c.globalAlpha = 0.4 + 0.6 * focus;
    c.translate(...center);
    c.rotate(0.198 + 0.047 * swing);
    c.font = (mobile ? 30 : 21) + 'px "Songti SC","Noto Serif CJK SC",serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = "#120d18ae";
    c.lineWidth = 4;
    c.strokeText(name, 0, 0);
    c.fillStyle = "#f8ddb9";
    c.fillText(name, 0, 0);
    c.restore();
  }
}
