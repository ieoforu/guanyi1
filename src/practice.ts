// A user-approved note is deliberately separate from a chart or a Qimen record.
// No birth data, routing parameters or account identifiers are stored here.
export const PRACTICE_KEY = "guanyi.practice.v1";
export const sources = {
  ziwei: "紫微",
  qimen: "奇门",
  library: "易经",
  cases: "案例",
  personal: "手记",
} as const;
export type Source = keyof typeof sources;
export const outcomes = {
  met: "基本符合",
  part: "部分符合",
  missed: "与实际不符",
  unclear: "暂时说不清",
} as const;
export type Outcome = keyof typeof outcomes;
export type ReviewSeed = {
  due?: string;
  title: string;
  question: string;
  action: string;
  basis: string;
};
export type Draft = ReviewSeed & { source: Source };
export type FollowUp = {
  at: number;
  result: string;
  outcome: Outcome;
  next: string;
  revisit: string;
};
export type Practice = Draft & {
  id: string;
  at: number;
  due: string;
  decision: string;
  history: FollowUp[];
};
type StorageLike = Pick<Storage, "getItem" | "setItem">;
export function dayOf(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function dueAfter(days = 7) {
  const now = new Date();
  now.setDate(now.getDate() + days);
  return dayOf(now);
}
export function validDay(day: string) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const instant = new Date(day + "T00:00:00Z");
  return (
    Number.isFinite(instant.getTime()) &&
    instant.toISOString().slice(0, 10) === day
  );
}
const text = (s: unknown, length: number, empty = false) =>
  typeof s === "string" && s.length <= length && (empty || !!s.trim());
const stamp = (v: unknown) =>
  Number.isSafeInteger(v) && Number(v) > 0 && Number(v) < 8640000000000000;
function validFollow(x: FollowUp) {
  return (
    x &&
    stamp(x.at) &&
    typeof x.outcome === "string" &&
    Object.hasOwn(outcomes, x.outcome) &&
    text(x.result, 1600) &&
    text(x.next, 800, true) &&
    (x.revisit === "" || validDay(x.revisit))
  );
}
function valid(x: Practice) {
  return (
    x &&
    text(x.id, 80) &&
    stamp(x.at) &&
    typeof x.source === "string" &&
    Object.hasOwn(sources, x.source) &&
    text(x.title, 120) &&
    text(x.question, 800) &&
    text(x.action, 1200) &&
    text(x.decision, 800, true) &&
    text(x.basis, 2400, true) &&
    validDay(x.due) &&
    Array.isArray(x.history) &&
    x.history.every(validFollow)
  );
}
export function readPractice(store: Pick<StorageLike, "getItem">) {
  const raw = store.getItem(PRACTICE_KEY);
  if (raw === null) return [] as Practice[];
  const rows: Practice[] = JSON.parse(raw);
  if (
    !Array.isArray(rows) ||
    !rows.every(valid) ||
    new Set(rows.map((x) => x.id)).size !== rows.length
  )
    throw new Error("本机复盘记录格式异常，原始内容已保留。");
  return rows;
}
export function storePractice(store: StorageLike, row: Practice) {
  if (!valid(row)) throw new Error("请核对问题、下一步和回看日期。");
  const data = readPractice(store);
  if (data.some((v) => v.id === row.id))
    throw new Error("已有这份记录，请刷新后再试。");
  store.setItem(PRACTICE_KEY, JSON.stringify([row, ...data]));
}
export function updatePractice(
  store: StorageLike,
  previous: Practice,
  note: FollowUp | null,
) {
  const rows = readPractice(store);
  const current = rows.find((r) => r.id === previous.id);
  if (!current || JSON.stringify(current) !== JSON.stringify(previous))
    throw new Error("记录已变动，请刷新后再试。");
  if (note && !validFollow(note))
    throw new Error("请填写实际进展，检查下次回看日期。");
  if (note) current.history.push(note);
  const next = note ? rows : rows.filter((r) => r.id !== previous.id);
  store.setItem(PRACTICE_KEY, JSON.stringify(next));
  return next;
}
export const nextDue = (row: Practice) =>
  row.history.at(-1)?.revisit ?? row.due;
export function annualRecord(rows: Practice[], year: string) {
  const inYear = (at: number) => dayOf(new Date(at)).slice(0, 4) === year;
  const notes = rows
    .flatMap((r) =>
      r.history.filter((n) => inYear(n.at)).map((n) => ({ row: r, note: n })),
    )
    .sort((a, b) => b.note.at - a.note.at);
  return {
    started: rows.filter((r) => inYear(r.at)).length,
    notes,
    changed: notes.filter(
      ({ note }) => note.outcome === "missed" || note.outcome === "part",
    ).length,
  };
}
