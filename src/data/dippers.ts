// Each asterism is projected separately (rounded J2000 equatorial coordinates
// in degrees). Each keeps its own stellar geometry. Their scales, rotations
// and positions around the central polar inset are purely compositional.
type Star = [
  name: string,
  bayer: string,
  ra: number,
  dec: number,
  size: number,
  dx: number,
  dy: number,
  note: string,
];
const north: Star[] = [
  [
    "天枢",
    "α",
    165.93,
    61.75,
    7,
    24,
    -30,
    "斗口外缘的一颗星。沿天璇指向天枢的方向延长约五倍两星间距，可以找到北极星。",
  ],
  [
    "天璇",
    "β",
    165.46,
    56.38,
    6,
    -18,
    44,
    "与天枢同在斗口外侧。这两颗星合称指极星，辨认北斗时可以先找这条短边。",
  ],
  [
    "天玑",
    "γ",
    178.46,
    53.69,
    5.6,
    -50,
    30,
    "从天璇沿斗底移过来，就到了天玑。它与天枢在斗魁的对角。",
  ],
  [
    "天权",
    "δ",
    183.86,
    57.03,
    4.3,
    -7,
    -29,
    "斗魁与斗柄在这里相接。天权是北斗七星中肉眼看起来最暗的一颗。",
  ],
  [
    "玉衡",
    "ε",
    193.51,
    55.96,
    7.2,
    1,
    49,
    "从斗魁向外数，玉衡是斗柄的第一颗，也是北斗七星中视亮度最高的一颗。",
  ],
  [
    "开阳",
    "ζ",
    200.98,
    54.93,
    5.9,
    -1,
    -31,
    "斗柄中间是开阳。夜空足够暗时，仔细看它旁边还有一颗较暗的辅星。",
  ],
  [
    "摇光",
    "η",
    206.89,
    49.31,
    6.6,
    -5,
    45,
    "又写作瑶光。走到斗柄末端，沿着弯曲的弧线继续找，春夜里可以认出大角星。",
  ],
];
const south: Star[] = [
  [
    "斗宿一",
    "φ",
    281.41,
    -26.99,
    5,
    -13,
    45,
    "南斗的斗柄与斗身在这里相接。从斗宿一出发，可以向斗宿二、斗宿三依次找到斗柄。",
  ],
  [
    "斗宿二",
    "λ",
    276.99,
    -25.42,
    6.5,
    -2,
    47,
    "沿着斗柄看，斗宿二位于斗宿一与斗宿三之间。它也在人马座「茶壶」的壶盖顶上。",
  ],
  [
    "斗宿三",
    "μ",
    273.44,
    -21.06,
    5.5,
    19,
    47,
    "斗柄尽头的一颗。它在六星中赤纬最高，也是南斗里最靠北的一颗。",
  ],
  [
    "斗宿四",
    "σ",
    283.82,
    -26.3,
    7.2,
    -15,
    -31,
    "南斗六星中肉眼看起来最亮的一颗。它与斗宿一、五、六围成南斗的斗身。",
  ],
  [
    "斗宿五",
    "τ",
    286.74,
    -27.67,
    5,
    20,
    -27,
    "斗身外侧的一颗，夹在斗宿四与斗宿六之间。把它们连起来，就勾出了斗身的转角。",
  ],
  [
    "斗宿六",
    "ζ",
    285.65,
    -29.88,
    6.2,
    -31,
    45,
    "南斗六星中最靠南的一颗。从这里连回斗宿一，就能看全四星围成的斗身。",
  ],
];
const rad = Math.PI / 180;
function project(
  stars: Star[],
  group: "north" | "south",
  ra0: number,
  dec0: number,
  angle: number,
  scale: number,
  cx: number,
  cy: number,
) {
  return stars.map(([name, letter, ra, dec, r, dx, dy, note]) => {
    const a = (ra - ra0) * rad,
      d = dec * rad,
      d0 = dec0 * rad,
      turn = angle * rad;
    const u = Math.cos(d) * Math.sin(a),
      v = Math.sin(d0) * Math.cos(d) * Math.cos(a) - Math.cos(d0) * Math.sin(d);
    return {
      name,
      group,
      bayer: (group === "north" ? "大熊座 " : "人马座 ") + letter,
      note,
      r,
      dx,
      dy,
      x: Math.round(
        cx + (scale / rad) * (u * Math.cos(turn) - v * Math.sin(turn)),
      ),
      y: Math.round(
        cy + (scale / rad) * (u * Math.sin(turn) + v * Math.cos(turn)),
      ),
    };
  });
}
export const stars = [
  ...project(north, "north", 185, 56, -19, 14.65, 319, 175),
  ...project(south, "south", 280, -26, -25, 30, 310, 429),
];
export const dippers = [
  {
    name: "北斗七星",
    group: "north",
    path: [0, 1, 2, 3, 0],
    handle: [3, 4, 5, 6],
  },
  {
    name: "南斗六星",
    group: "south",
    path: [7, 10, 11, 12, 7],
    handle: [7, 8, 9],
  },
] as const;

// Stylised gates on the north polar inset. Two separate walls of eight
// and seven stars, kept visually distinct from the two highlighted Dippers.
export const walls = [
  [
    [-35, -73],
    [-64, -66],
    [-71, -39],
    [-89, -16],
    [-83, 18],
    [-64, 30],
    [-55, 57],
    [-26, 73],
  ],
  [
    [39, -73],
    [62, -49],
    [84, -31],
    [79, -5],
    [86, 17],
    [56, 39],
    [31, 72],
  ],
];
