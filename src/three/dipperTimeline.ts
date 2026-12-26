import { dippers, stars } from "../data/dippers.ts";

export const filmSeconds = 40;
export const filmRoute = "#/explore/stars/film";
export const acts = [
  {
    at: 0,
    name: "北极",
    title: "北极居中",
    line: "北极星初明，左右两垣渐次浮现。",
  },
  {
    at: 5,
    name: "北斗",
    title: "北斗七星",
    line: "天枢、天璇、天玑、天权，四星成魁。",
  },
  {
    at: 17,
    name: "南斗",
    title: "南斗六星",
    line: "斗宿一至斗宿三，三星勾出斗柄。",
  },
  {
    at: 28,
    name: "同辉",
    title: "南北同辉",
    line: "北斗七星，南斗六星，遥相辉映。",
  },
] as const;

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export function ease(start: number, end: number, seconds: number) {
  const p = clamp((seconds - start) / (end - start));
  return p * p * (3 - 2 * p);
}

// A point ignites before its incoming stroke starts. Closing strokes are
// delayed so the four sides of each bowl are legible even during scrubbing.
export const ignition = stars.map((s, i) =>
  s.group === "north" ? 5.15 + i * 1.52 : 17.22 + (i - 7) * 1.58,
);
export const strokes = dippers.flatMap(({ group, path, handle }) =>
  [path, handle].flatMap((sequence) =>
    sequence.slice(1).map((to, index) => {
      const from = sequence[index];
      const closes = sequence[0] === to;
      const incoming = sequence[index + 2] === sequence[0];
      const at =
        Math.max(ignition[from], ignition[to]) + (closes ? 1.11 : 0.29);
      const duration = closes ? 0.67 : incoming ? 0.8 : 1.04;
      return { from, to, group, at, end: at + duration };
    }),
  ),
);

export function sampleDippers(position: number) {
  const t = Number.isFinite(position)
    ? Math.min(filmSeconds, Math.max(0, position))
    : 0;
  const stage = acts.findLastIndex((act) => t >= act.at);
  const chapter = acts[stage];
  const line =
    stage === 1 && t >= 10.92
      ? "玉衡、开阳、摇光，三星为柄。"
      : stage === 2 && t >= 21.75
        ? "斗宿四、五、六与斗宿一合围成斗。"
        : chapter.line;
  const rise = ease(3.12, 6.25, t);
  const cross = ease(14.95, 18.22, t);
  const join = ease(26.84, 32.54, t);
  const focusNorth = rise - cross,
    focusSouth = cross - join;
  const zoom = 1 + (1 - rise) * 1.12 + 0.31 * focusNorth + 0.2 * focusSouth;
  const light = ease(29.35, 31.96, t) * (1 - ease(32.1, 35.8, t));
  const north = 0.92 - 0.65 * focusSouth + light * 0.08;
  const south = 0.92 + light * 0.08;
  return {
    t,
    stage,
    chapter,
    line,
    light,
    join,
    north,
    south,
    zoom,
    cx: 320 + (4 + 18 * ease(7, 13, t)) * focusNorth - 3 * focusSouth,
    cy: 320 - 116 * focusNorth + 87 * focusSouth,
    pole: 1 - 0.69 * (focusNorth + focusSouth),
    points: ignition.map((at) => ease(at, at + 0.38, t)),
    segments: strokes.map(({ at, end }) => ease(at, end, t)),
  };
}
export type DipperFrame = ReturnType<typeof sampleDippers>;

// Keep the previously lit stars clear of the title bar on short screens.
// At full southern focus the nearest northern label reaches y=74.
export function camera(
  f: DipperFrame,
  heightOverSide: number,
  reduced: boolean,
) {
  if (reduced) return { cx: 320, cy: 320, zoom: 1 };
  const topLimit = (320 * heightOverSide) / f.zoom + 60;
  return {
    cx: f.cx,
    cy: Math.min(f.cy, Math.max(320, topLimit)),
    zoom: f.zoom,
  };
}
