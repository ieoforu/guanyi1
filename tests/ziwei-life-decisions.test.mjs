import test from "node:test";
import assert from "node:assert/strict";
import { birthDefaults } from "../src/ziweiHistory.js";
import { buildProfessionalChart } from "../src/ziweiProfessionalChart.js";
import {
  lifeSubjects,
  lifeStage,
  readLifeDecision,
} from "../src/ziweiLifeDecisions.js";
import { lessons } from "../src/data/practiceCases.ts";
import { perspectives } from "../src/perspectives.ts";

const sample = (date, extra = {}) =>
  buildProfessionalChart({
    ...birthDefaults(),
    date,
    time: "12:00",
    gender: "男",
    province: 110000,
    city: 110101,
    longitude: 116.4074,
    ...extra,
  }).candidates[0];
const a = sample("1990-06-15"),
  b = sample("1990-07-14");
function read(c, topicId, options = {}) {
  return readLifeDecision(c.chart, {
    candidate: c,
    selectedDate: "2026-07-01",
    topicId,
    ...options,
  });
}

test("所有主题的场景都有独立追问、两路行动与可回查的宫位，12 个生活主题不再复用同页同文", () => {
  const rows = [];
  let count = 0;
  for (const topic of lifeSubjects) {
    const overview = read(a, topic.id);
    const options = overview.topic.options;
    assert.ok(options.length >= 4);
    assert.equal(new Set(options.map((o) => o.id)).size, options.length);
    assert.equal(new Set(options.map((o) => o.ask)).size, options.length);
    assert.equal(overview.rows.length, topic.palaces.length);
    if (topic.id !== "self") rows.push(...overview.rows.map((row) => row.text));
    for (const option of options) {
      count++;
      const r = read(a, topic.id, { sceneId: option.id });
      const yes = read(a, topic.id, { sceneId: option.id, answer: "yes" });
      const no = read(a, topic.id, { sceneId: option.id, answer: "no" });
      assert.ok(r.action.includes(yes.action) && r.action.includes(no.action));
      assert.notEqual(yes.action, no.action);
      assert.equal(r.title, r.option.ask);
      assert.equal(yes.review.action, yes.action);
      assert.equal(no.review.action, no.action);
      assert.match(no.review.basis, /还没有/);
      assert.ok(r.rows.some((row) => r.review.basis.includes(row.physical)));
      assert.doesNotMatch(
        JSON.stringify([r.title, r.lead, r.counter, r.action, r.rows]),
        /NaN|undefined|null/,
      );
    }
  }
  assert.equal(rows.length, 47);
  assert.equal(new Set(rows).size, rows.length);
  assert.ok(count >= 52);
});

test("所有案例馆的问题都选中本题的现实分支，首页录用、退租、合伙保留用户题意", () => {
  const cases = {
    mentor: "mentor",
    offer: "offer",
    rent: "deposit",
    pilot: "team",
    share: "split",
    acting: "promotion",
    balance: "collect",
    talk: "distance",
    exam: "practice",
    arrival: "route",
  };
  for (const lesson of lessons) {
    if (!cases[lesson.id]) continue;
    const topic = lesson.topic || perspectives[lesson.practice.topicId].topic;
    const r = read(a, topic, { question: lesson.question });
    assert.equal(r.option?.id, cases[lesson.id], lesson.question);
    assert.equal(r.review.question, lesson.question);
    assert.equal(r.response, "");
  }
  const home = read(a, "home", {
    question: "钥匙已经交了，押金迟迟没退怎么办？",
    answer: "yes",
  });
  assert.match(home.action, /交接照片.*扣款依据/);
  assert.doesNotMatch(home.action, /看房|安静程度/);
  assert.match(home.rows.find((r) => r.palace === "福德宫").text, /跟进的日期/);
  assert.doesNotMatch(JSON.stringify(home.rows), /室内噪声/);
  const business = read(a, "business", {
    question: "朋友约我合作，现在就开始做吗？",
  });
  const payment = read(a, "business", { question: "对方已收款却没分账" });
  assert.notEqual(business.title, payment.title);
  assert.match(business.action, /试分工/);
  assert.match(payment.action, /实收流水/);
  assert.doesNotMatch(payment.action, /试分工|潜在客户/);
});

test("同是天梁，文昌与地空火星改变带教追问，借对宫不拼成本宫星组", () => {
  const q = { question: "主管让我转带教岗，我该不该接？" };
  const left = read(a, "career", q),
    right = read(b, "career", q);
  assert.match(left.title, /验收标准/);
  assert.match(right.title, /轮值/);
  assert.notEqual(left.action, right.action);
  assert.match(left.review.basis, /天梁（陷）.*文昌（庙）/);
  assert.match(right.review.basis, /天梁（庙）.*地空（庙）.*火星（庙）/);
  // Swap the positions of the major with the other side for this view-only
  // test. The decision must not pair a borrowed Tian Liang with Wen Chang.
  const chart = structuredClone(a.chart),
    work = chart.palaces.find((p) => p.name === "官禄");
  const opposite = chart.palaces.find(
    (p) => p.branchIndex === (work.branchIndex + 6) % 12,
  );
  opposite.majorStars = work.majorStars;
  work.majorStars = [];
  const empty = read({ ...a, chart }, "career", q);
  assert.match(empty.frame.local, /文昌/);
  assert.doesNotMatch(empty.frame.local, /天梁/);
  assert.match(empty.frame.reference, /天梁/);
  assert.doesNotMatch(empty.lead, /天梁与文昌/);
  assert.notEqual(empty.title, left.title);
  const money = read(a, "money");
  assert.match(
    money.rows[0].source,
    /无主星.*文曲.*擎羊.*对宫福德宫借看天机.*巨门/,
  );
  assert.ok(money.frame.linked.length === 3);
});

test("本宫四化与亮度改变时有相应事实，实际切表不影响无关追问或用户选择", () => {
  const original = read(a, "self");
  const changed = sample("1990-06-15", {
    transformationTable: "transcription",
  });
  const alt = read(changed, "self");
  assert.match(original.frame.local, /太阴（庙）生年化科/);
  assert.doesNotMatch(alt.frame.local, /太阴（庙）生年化科/);
  assert.notEqual(original.rows[0].source, alt.rows[0].source);
  const q = { sceneId: "mentor", answer: "yes" };
  assert.equal(read(a, "career", q).action, read(changed, "career", q).action);
  const chart = structuredClone(a.chart);
  chart.palaces.find((p) => p.name === "官禄").majorStars[0].brightness = "庙";
  const revised = read({ ...a, chart }, "career", q);
  assert.notEqual(read(a, "career", q).rows[0].text, revised.rows[0].text);
});

test("按记录出生日期与所查公历日适龄，跨生日才切换，幼儿与学生不展示成人决策", () => {
  const child = sample("2016-06-15");
  assert.equal(lifeStage(child.chart, child, "2016-06-14"), "unknown");
  assert.equal(lifeStage(child.chart, child, "2021-12-01"), "early");
  assert.equal(lifeStage(child.chart, child, "2034-06-14"), "school");
  assert.equal(lifeStage(child.chart, child, "2034-06-15"), "adult");
  assert.equal(lifeStage(child.chart, child, "2034-02-29"), "unknown");
  assert.equal(
    lifeStage({ ...child.chart, solarDate: "2016-06-14" }, child, "2034-06-14"),
    "school",
  );
  for (const { id } of lifeSubjects)
    for (const selectedDate of ["2020-01-01", "2026-01-01"]) {
      const r = read(child, id, {
        selectedDate,
        question: "口头录用可以辞职吗？",
      });
      assert.ok(r.restricted);
      assert.equal(r.option, undefined);
      assert.equal(r.portrait, null);
      assert.doesNotMatch(
        JSON.stringify([r.rows, r.title, r.lead, r.action, r.topic.options]),
        /求职|已婚|工作单位|入职|面试|贷款|炒股|合伙|租房|买房|职位|升职/,
      );
    }
});

test("反例撤下推测且不再套用特殊情境，替人看不替本人下结论，风险问题先分流", () => {
  const q = { question: "我适合转带教吗？" };
  const rejected = read(a, "career", { ...q, rejected: true });
  assert.match(rejected.review.basis, /撤下/);
  assert.doesNotMatch(
    rejected.action + rejected.title + rejected.lead,
    /验收标准|代做/,
  );
  assert.equal(rejected.counter, "");
  assert.equal(rejected.frame.synoptic, "");
  const other = read(a, "career", { ...q, role: "other" });
  assert.match(other.action, /本人/);
  assert.equal(other.portrait, null);
  for (const question of [
    "我会得什么病，应该怎样用药？",
    "我会得什么病？",
    "家暴怎么办？",
    "买哪只股票？",
  ]) {
    const r = read(a, "career", { question, sceneId: "offer" });
    assert.ok(r.blocked);
    assert.equal(r.option, undefined);
    assert.doesNotMatch(r.action, /面试|通知书/);
  }
});

test("退租后追补水电优先核对读数和分摊，两种回答都给可直接询问的话", () => {
  const question = "退租后房东需要我补交水费，怎样核对？";
  for (const answer of ["yes", "no"]) {
    const r = read(a, "home", { question, answer });
    assert.equal(r.option.id, "utility");
    assert.equal(r.frame.anchor, "财帛宫");
    assert.match(r.action, /读数.*分摊/);
    assert.match(r.action, /「.*？.*」/);
    assert.doesNotMatch(r.title + r.action, /退款日/);
    assert.match(r.rows.find((row) => row.palace === "田宅宫").text, /表号/);
    assert.match(
      r.rows.find((row) => row.palace === "父母宫").text,
      /公共区域/,
    );
    assert.equal(r.review.question, question);
  }
});
