import test from "node:test";
import assert from "node:assert/strict";
import { buildProfessionalChart } from "../src/ziweiProfessionalChart.js";
import { birthDefaults } from "../src/ziweiHistory.js";
import { adaptLiangCandidate } from "../src/ziweiLiangAdapter.js";
import { readLiangTopic } from "../src/ziweiLiangTopics.js";
import {
  chartAgreement,
  routeObservation,
  liangForTopic,
  lineageNote,
  calendarConflict,
} from "../src/ziweiReviewNotes.js";
import {
  timelineAt,
  focusAreas,
  compareTimeline,
} from "../src/ziweiLifeTimeline.js";
import { lifeSubjects } from "../src/ziweiLifeDecisions.js";

const form = {
  ...birthDefaults(),
  date: "1990-06-15",
  time: "12:00",
  gender: "男",
  province: 110000,
  city: 110101,
  longitude: 116.4074,
};
const c = buildProfessionalChart(form).candidates[0];
const at = "2027-07-01";
test("时间线依原盘核对大限、流年、流月。跨年对照保留宫位、星曜与取样日期", () => {
  const r = timelineAt(c, at, "career");
  assert.deepEqual(
    r.layers.map((x) => x.branch),
    ["申", "亥", "辰"],
  );
  assert.deepEqual(
    r.layers.map((x) => x.palace),
    ["疾厄", "夫妻", "田宅"],
  );
  assert.match(r.layers[1].caption, /天同生年忌.*流年天同化权/);
  const comparison = compareTimeline(c, at, "career", r);
  assert.equal(comparison.priorDate, "2026-07-01");
  assert.notEqual(comparison.old.branch, comparison.now.branch);
  const leap = "2028-02-29";
  assert.equal(
    compareTimeline(c, leap, "career", timelineAt(c, leap, "career")).priorDate,
    "2027-02-28",
  );
  assert.equal(
    timelineAt(c, "2027-08-01", "career").layers[1].branch,
    r.layers[1].branch,
  );
  assert.notEqual(
    timelineAt(c, "2027-08-01", "career").layers[2].branch,
    r.layers[2].branch,
  );
});
test("自我和十二专题主宫与读盘一致。退租留原话，儿童和跨成长阶段剔除成人问题", () => {
  for (const t of lifeSubjects)
    assert.equal(focusAreas[t.id][1], t.palaces[0], t.id);
  const question = "钥匙已经交了，押金迟迟没退怎么办？";
  const rent = timelineAt(c, at, "home", 0, question);
  assert.equal(rent.question, question);
  assert.match(rent.action, /押金|退款|扣费|明细/);
  const young = timelineAt(c, "1993-06-14", "home", 0, question);
  assert.ok(young.young);
  assert.equal(young.question, "");
  assert.doesNotMatch(young.background + young.action, /押金|工作|晋升/);
  const crossing = compareTimeline(
    c,
    "2008-07-01",
    "home",
    timelineAt(c, "2008-07-01", "home"),
  );
  assert.match(crossing.reason, /成长/);
});
test("案例盘飞星依据与星系分开核对。无直连、儿童和健康不补推测", () => {
  const ref = adaptLiangCandidate(c);
  const explain = (topic, stage = "不指定") =>
    routeObservation(
      readLiangTopic(ref, liangForTopic(topic)),
      stage,
      topic === "home" ? "deposit" : "",
    );
  const career = explain("career");
  assert.match(career, /官禄的太阳化权入命宫/);
  assert.match(career, /命宫的天梁化科入官禄/);
  assert.match(explain("home"), /财帛的紫微化科入田宅.*交接/);
  assert.match(explain("career", "儿童"), /照护者/);
  assert.match(explain("health"), /医疗/);
  assert.match(explain("self"), /没有直接/);
  for (const t of lifeSubjects)
    assert.doesNotMatch(explain(t.id), /undefined|null/);
  const palace = (name) => c.chart.palaces.find((p) => p.name === name);
  assert.equal(palace("官禄").branch, "巳");
  assert.equal(palace("田宅").branch, "辰");
  assert.equal(palace("财帛").majorStars.length, 0);
  assert.deepEqual(
    palace("田宅").majorStars.map((s) => s.name),
    ["紫微", "天相"],
  );
});
test("排盘取表分歧、历表区间与候选异同均可核对，不改变原盘", () => {
  const before = JSON.stringify(c.chart);
  assert.match(
    lineageNote(c.chart),
    /软件表取太阴在命宫.*天府在兄弟.*转录为太阴/,
  );
  assert.match(
    lineageNote({ ...c.chart, chineseDate: "壬" }),
    /软件表取左辅.*转录为天府/,
  );
  assert.equal(chartAgreement([c]), null);
  const alternate = buildProfessionalChart({ ...form, time: "15:00" })
    .candidates[0];
  const comparison = chartAgreement([c, alternate]);
  assert.ok(comparison.diff.includes("命宫"));
  assert.ok(comparison.shared.includes("生年四化"));
  assert.equal(JSON.stringify(c.chart), before);
  assert.deepEqual(
    ["2057-09-27", "2057-09-28", "2057-10-27", "2057-10-28"].map(
      calendarConflict,
    ),
    [false, true, true, false],
  );
});
test("晚子时取各候选实际换日口径，分歧区间前后各一天不混用", () => {
  for (const [date, forward] of [
    ["2057-09-27", true],
    ["2057-10-27", false],
  ]) {
    const candidates = buildProfessionalChart({
      ...form,
      date,
      time: "23:59",
      calculationBasis: "local-clock",
      dayBoundary: "compare",
    }).candidates;
    assert.equal(candidates.length, 2);
    for (const { options } of candidates)
      assert.equal(
        calendarConflict(options.dateStr, options),
        options.config.dayDivide === "forward" ? forward : !forward,
      );
  }
});
test("未成年风险求助优先，水电与退押金分开，没有可用大限不勉强比较", () => {
  for (const day of ["1994-07-01", "2002-07-01", "2026-07-01"]) {
    const r = timelineAt(c, day, "health", 0, "我被家暴，怎么办？");
    assert.match(r.blocked, /安全处/);
    assert.equal(r.layers.length, 0);
    const s = timelineAt(c, day, "home", 0, "怎么治病？");
    assert.match(s.blocked, /医护/);
    assert.equal(s.layers.length, 0);
  }
  const utilities = timelineAt(
    c,
    at,
    "home",
    0,
    "退租后房东需要我补交水费，怎样核对？",
  );
  assert.match(utilities.action, /表底/);
  assert.doesNotMatch(
    utilities.layers.map((l) => l.hint).join(""),
    /退款|带教|职责/,
  );
  const elder = buildProfessionalChart({ ...form, date: "1950-05-01" })
    .candidates[0];
  assert.match(
    compareTimeline(
      elder,
      "2099-12-31",
      "career",
      timelineAt(elder, "2099-12-31", "career"),
    ).change,
    /只对照流年/,
  );
});
