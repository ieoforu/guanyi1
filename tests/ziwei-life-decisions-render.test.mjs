import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { birthDefaults } from "../src/ziweiHistory.js";
import { buildProfessionalChart } from "../src/ziweiProfessionalChart.js";

const { default: Insights } =
  await import("../src/components/ZiweiInsights.tsx");
const { createSignal } = await import("solid-js");
const candidate = buildProfessionalChart({
  ...birthDefaults(),
  date: "1990-06-15",
  time: "12:00",
  gender: "男",
  province: 110000,
  city: 110101,
  longitude: 116.4074,
}).candidates[0];

function mount(t) {
  const reviews = [],
    locations = [];
  const [question, setQuestion] = createSignal("口头录用，能辞职吗？");
  const [selectedDate, setDate] = createSignal("2026-07-01");
  const [topicId, setTopic] = createSignal("career");
  const { root, unmount } = mountDOM(() =>
    Insights({
      chart: candidate.chart,
      candidate,
      mode: "explore",
      get topicId() {
        return topicId();
      },
      onTopic: setTopic,
      get selectedDate() {
        return selectedDate();
      },
      get question() {
        return question();
      },
      onQuestion: setQuestion,
      onReview: (r) => reviews.push(r),
      onEvidence: (branch, source) => locations.push([branch, source]),
    }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const find = (s) => root.querySelector(s);
  const click = async (label) => {
    const button = [...root.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === label,
    );
    assert.ok(button, label);
    button.click();
    await nextTick();
  };
  return { root, click, find, question, setDate, reviews, locations };
}
test("编辑问题回传原话，核对后保存同一份行动和判断依据，反例保留至明确恢复", async (t) => {
  const { click, find, question, reviews, locations } = mount(t);
  assert.equal(
    find(".zi-scenarios [aria-pressed=true]").dataset.scene,
    "offer",
  );
  await click("修改问题");
  const input = find("textarea");
  input.value = "主管让我转带教，能接吗？";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  await nextTick();
  await click("使用这个问题");
  assert.equal(question(), input.value);
  assert.equal(find(".zi-original").textContent, input.value);
  assert.match(find("h2").textContent, /验收标准/);
  await click("还没有");
  assert.match(find(".zi-action p").textContent, /返工/);
  await click("是");
  const saved = find(".zi-action p").textContent;
  assert.match(saved, /独立交付/);
  assert.doesNotMatch(saved, /返工/);
  await click("记下这次观察");
  assert.equal(reviews[0].action, saved);
  assert.equal(reviews[0].question, input.value);
  assert.match(reviews[0].basis, /验收标准.*是$/);
  await click("与我情况不同");
  await click("转带教");
  assert.doesNotMatch(find("h2").textContent, /验收标准/);
  assert.match(find(".zi-observation").textContent, /撤下/);
  await click("记下这次观察");
  assert.match(reviews[1].basis, /撤下/);
  await click("恢复这条解读");
  assert.match(find("h2").textContent, /验收标准/);
  assert.equal(find(".zi-responses [aria-pressed=true]").textContent, "不确定");
  const source = find(".zi-insight");
  source.click();
  await nextTick();
  assert.equal(
    locations[0][0],
    candidate.chart.palaces.find((p) => p.name === "官禄").branchIndex,
  );
  assert.equal(locations[0][1], source);
});
test("改看他人、切题、切年龄不会沿用先前的选择", async (t) => {
  const { click, find, root, setDate } = mount(t);
  await click("转带教");
  await click("是");
  await click("改为陪家人看");
  assert.match(find(".zi-action p").textContent, /本人/);
  assert.doesNotMatch(find("h2").textContent, /验收标准/);
  await click("切回本人");
  await click("还没有");
  const picker = find("select");
  picker.value = "home";
  picker.dispatchEvent(new window.Event("change", { bubbles: true }));
  await nextTick();
  assert.equal(find(".zi-responses"), null);
  await click("退租押金");
  await click("是");
  assert.match(find(".zi-action p").textContent, /扣款依据/);
  setDate("2001-12-01");
  await nextTick();
  assert.equal(find(".zi-responses"), null);
  assert.doesNotMatch(root.textContent, /扣款依据|退租押金/);
  assert.match(root.textContent, /学习与成长/);
  setDate("1989-01-01");
  await nextTick();
  assert.match(find(".zi-action p").textContent, /出生记录/);
  assert.equal(find(".zi-insight"), null);
});
