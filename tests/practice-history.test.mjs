import assert from "node:assert/strict";
import test from "node:test";
import {
  PRACTICE_KEY,
  readPractice,
  storePractice,
  updatePractice,
  validDay,
  annualRecord,
  nextDue,
  dayOf,
} from "../src/practice.ts";
import {
  perspectives,
  qimenVisit,
  reviseQuestion,
} from "../src/perspectives.ts";
import { lessons } from "../src/data/practiceCases.ts";
import { lifeTopics } from "../src/data/qimenLife.js";
import { PROFESSIONAL_TOPICS } from "../src/ziweiTopicCatalog.js";
function storage() {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
}
const first = new Date(2025, 11, 31, 21);
const item = {
  id: "a",
  source: "cases",
  at: +first,
  due: "2026-01-07",
  question: "押金何时退？",
  title: "退租",
  action: "留交接单",
  decision: "先核实",
  basis: "合同和聊天记录",
  history: [],
};
const follow = {
  at: +new Date(2026, 0, 1, 7),
  result: "对方发来了扣费明细。",
  outcome: "part",
  next: "核对明细",
  revisit: "2026-01-04",
};
test("复盘按本地日期跨年，保留原判断、每次反馈与续期，能完成和删除", () => {
  const store = storage();
  store.setItem("guanyi.qimen.records.v1", "保留");
  assert.equal(dayOf(first), "2025-12-31");
  storePractice(store, item);
  assert.throws(() => storePractice(store, item));
  const [open] = updatePractice(store, item, follow);
  assert.equal(nextDue(open), follow.revisit);
  assert.deepEqual(annualRecord([open], "2025"), {
    started: 1,
    notes: [],
    changed: 0,
  });
  const [done] = updatePractice(store, open, {
    ...follow,
    at: follow.at + 1,
    outcome: "met",
    result: "已结清",
    revisit: "",
  });
  assert.equal(nextDue(done), "");
  assert.equal(open.history.length, 1);
  assert.equal(done.question, item.question);
  const year = annualRecord([done], "2026");
  assert.equal(year.notes[0].note.result, "已结清");
  assert.equal(year.notes.length, 2);
  assert.equal(year.changed, 1);
  assert.equal(year.started, 0);
  assert.throws(() => updatePractice(store, open, null), /变动/);
  assert.throws(() => updatePractice(store, done, { ...follow, result: " " }));
  assert.deepEqual(readPractice(store), [done]);
  assert.deepEqual(updatePractice(store, done, null), []);
  assert.equal(store.getItem("guanyi.qimen.records.v1"), "保留");
});
test("损坏数据、非法时间、类型伪装或存储异常时保留原件，不覆盖", () => {
  const store = storage();
  assert.equal(validDay("2024-02-29"), true);
  for (const day of [["2024-02-29"], "2025-02-29", "2024-01-32", null])
    assert.equal(validDay(day), false);
  for (const raw of [
    "{",
    "[]oops",
    "null",
    JSON.stringify([item, item]),
    JSON.stringify([{ ...item, source: ["cases"] }]),
    JSON.stringify([{ ...item, history: [{ ...follow, outcome: "fake" }] }]),
  ]) {
    store.setItem(PRACTICE_KEY, raw);
    assert.throws(() => storePractice(store, { ...item, id: "b" }));
    assert.equal(store.getItem(PRACTICE_KEY), raw);
  }
  assert.throws(
    () =>
      storePractice(
        {
          getItem: () => null,
          setItem: () => {
            throw Error("限额");
          },
        },
        item,
      ),
    /限额/,
  );
});
test("案例的两种条件产生不同动作，题目能在奇门、紫微和易经找到对应入口", () => {
  assert.equal(new Set(lessons.map((x) => x.id)).size, 10);
  for (const lesson of lessons) {
    const { topicId, stepId } = lesson.practice;
    const link = perspectives[topicId];
    assert.ok(link.hex >= 1 && link.hex <= 64);
    assert.ok(
      PROFESSIONAL_TOPICS.some((t) => t.id === (lesson.topic ?? link.topic)),
    );
    assert.ok(
      lifeTopics
        .find((t) => t.id === topicId)
        ?.steps.some((s) => s.id === stepId),
      stepId,
    );
    assert.equal(new Set(lesson.choices.map((c) => c[1])).size, 2);
    assert.ok(lesson.after && lesson.check);
  }
  assert.equal(lessons.find((t) => t.id === "exam").practice.stepId, "prepare");
});
test("同一主题切换分账与试单，不能带入上个案例、原局、分支或旧问题", () => {
  const lesson = lessons.find((x) => x.id === "share");
  const prev = {
    subject: "business",
    caseKey: lesson.id,
    ziTopic: lesson.topic,
    question: lesson.question,
    practice: lesson.practice,
  };
  const keep = qimenVisit(prev, "business", "A", prev.question, prev.practice);
  assert.equal(keep.ziTopic, "dispute");
  const change = qimenVisit(keep, "business", "B", prev.question, {
    ...prev.practice,
    stepId: "pilot",
  });
  assert.equal(change.recordId, "B");
  assert.equal(change.caseKey, undefined);
  assert.equal(change.ziTopic, undefined);
  assert.equal(change.practice.stepId, "pilot");
  const edited = reviseQuestion(keep, "我想换个问题");
  assert.equal(edited.recordId, undefined);
  assert.equal(edited.practice, undefined);
  assert.equal(edited.subject, keep.subject);
  assert.equal(keep.question, prev.question);
});
