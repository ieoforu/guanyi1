import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { readJournal, studyEntries } from "../src/journal.ts";
import { examples, perspectives, isSubject } from "../src/perspectives.ts";
import { lifeTopics } from "../src/data/qimenLife.js";
import { PROFESSIONAL_TOPICS } from "../src/ziweiTopicCatalog.js";
import { birthRecord, birthDefaults, addHistory } from "../src/ziweiHistory.js";
const { default: Journal } = await import("../src/components/Journal.tsx");
const { default: Perspectives } =
  await import("../src/components/Perspectives.tsx");

const key = "guanyi.qimen.records.v1";
const time = "2026-06-18T12:00:00+08:00";
function record(id, subject, feedback, events) {
  return {
    id,
    report: {
      createdAt: time,
      chart: { input: "2026-06-18T12:00" },
      caseInfo: { subject, deadline: "2026-06-19" },
      questions: [{ question: "收到书面录用了吗？" }],
    },
    feedback,
    events,
  };
}
test("十个场景都有真实主题、选读卦与可返回的原局。首页范例均对应实际进展", async (t) => {
  assert.equal(Object.hasOwn(perspectives, "constructor"), false);
  assert.equal(isSubject("__proto__"), false);
  for (const topic of lifeTopics) {
    assert(isSubject(topic.id));
    const item = perspectives[topic.id];
    assert(PROFESSIONAL_TOPICS.some((t) => t.id === item.topic));
    assert(item.hex >= 1 && item.hex <= 64);
    if (examples[topic.id])
      assert(topic.steps.some((step) => step.id === examples[topic.id].stepId));
  }
  const visit = { subject: "job", recordId: "private" };
  const calls = [];
  const { root, unmount } = mountDOM(() =>
    Perspectives({
      from: "library",
      visit,
      hexName: "风地观",
      onFollow: (to, info) => calls.push([to, info]),
    }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  assert(!root.innerHTML.includes("private"));
  for (const btn of root.querySelectorAll("button")) btn.click();
  await nextTick();
  assert.deepEqual(calls, [
    ["qimen", visit],
    ["ziwei", visit],
  ]);
});

test("回看保留每次追加的日期与依据，旧条目不补时间，不改原档", () => {
  const feedback = {
    actual: "邮件到了",
    questionResults: { answers: [{ outcome: "达成", evidence: "邮件到了" }] },
  };
  const earlier = {
    actual: "审批中",
    questionResults: { answers: [{ outcome: "尚未发生", evidence: "审批中" }] },
  };
  const events = [
    { type: "created", at: time },
    {
      type: "feedback",
      at: "2026-06-19T10:00:00+08:00",
      payload: { feedback: earlier },
    },
    {
      type: "feedback",
      at: "2026-06-20T16:05:00+08:00",
      payload: { feedback },
    },
  ];
  const raw = JSON.stringify([
    record("A", "已收", feedback, events),
    record("B", "等审批", earlier),
    record("C", "只逐题", { questionResults: feedback.questionResults }),
    record("D", "未回看"),
    null,
  ]);
  const storage = { getItem: (k) => (k === key ? raw : null) };
  const data = readJournal(storage);
  assert.deepEqual(data.issues, ["奇门"]);
  assert.equal(data.questions.length, 4);
  assert.deepEqual(
    data.questions.filter((e) => e.pending).map((e) => e.recordId),
    ["B", "D"],
  );
  assert.deepEqual(
    data.visits.filter((e) => e.recordId === "A").map((e) => e.detail),
    ["收到书面录用了吗？", "审批中", "邮件到了"],
  );
  assert.equal(data.visits.filter((e) => e.recordId === "B").at(-1).date, 0);
  assert.deepEqual(
    readJournal({
      getItem: () => {
        throw Error("denied");
      },
    }).issues,
    ["奇门", "紫微"],
  );
  const entries = studyEntries({
    saved: [20],
    learned: [20],
    notes: { 20: "先确认条件" },
    times: { "notes.20": 333 },
  });
  assert.deepEqual(
    entries.map((e) => e.date),
    [333, 0, 0],
  );
});
test("个人记录首屏和重新隐藏后没有私密文字。检索并回到指定命盘、原局与札记", async (t) => {
  localStorage.clear();
  localStorage.setItem(key, JSON.stringify([record("r", "城南应聘")]));
  addHistory(
    localStorage,
    birthRecord(
      { ...birthDefaults(), gender: "女", date: "1998-03-16", time: "12:30" },
      "slot",
      "私人命盘",
      1750000000000,
    ),
  );
  const calls = [];
  const { root, unmount } = mountDOM(() =>
    Journal({
      saved: [],
      learned: [],
      notes: { 20: "私人札记" },
      times: {},
      go: (...args) => calls.push(args),
      openHex: (...args) => calls.push(args),
      onExport() {},
      onImport() {},
    }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.clear();
  });
  const hide = root.querySelector(".journal-status button:last-child");
  const hidden = () => {
    assert.doesNotMatch(root.textContent, /私人|城南|1998/);
    assert.equal(root.querySelector(".journal-entry"), null);
  };
  hidden();
  hide.click();
  await nextTick();
  const search = root.querySelector(".journal-search input");
  for (const term of ["城南", "命盘", "札记"]) {
    search.value = term;
    search.dispatchEvent(new window.Event("input", { bubbles: true }));
    await nextTick();
    assert.equal(root.querySelectorAll(".journal-entry").length, 1);
    root.querySelector(".journal-entry").click();
    await nextTick();
  }
  assert.deepEqual(calls, [
    ["qimen", { recordId: "r" }],
    ["ziwei", { historySaved: 1750000000000 }],
    [20, "notes"],
  ]);
  window.dispatchEvent(new window.Event("pagehide"));
  await nextTick();
  hidden();
  hide.click();
  await nextTick();
  assert.equal(root.querySelector(".journal-search input").value, "");
  hide.click();
  await nextTick();
  hidden();
});
