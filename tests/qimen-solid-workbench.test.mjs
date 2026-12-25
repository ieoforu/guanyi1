import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { setImmediate as yieldTask } from "node:timers/promises";
import { mountDOM, nextTick } from "./solid-harness.mjs";

// The headless workbench has no scroll layout. Leave its form, chart engine,
// Web Crypto persistence and real Solid children intact.
const scroll = registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier === "../motion" &&
      context.parentURL?.endsWith("/QimenWorkbench.tsx")
    )
      return {
        shortCircuit: true,
        url: "data:text/javascript,export function scrollTo(){}",
      };
    return next(specifier, context);
  },
});
const { default: Workbench } =
  await import("../src/components/QimenWorkbench.tsx");
scroll.deregister();

const storage = "guanyi.qimen.records.v1";
const records = () => JSON.parse(localStorage.getItem(storage) || "[]");
async function fill(element, value, event = "input") {
  element.value = value;
  element.dispatchEvent(new window.Event(event, { bubbles: true }));
  await nextTick();
}
async function until(predicate, hint) {
  for (let i = 0; i < 100; i++) {
    await yieldTask();
    await nextTick();
    if (predicate()) return;
  }
  assert.fail(hint);
}

test("奇门逐题表单保留未改动的标准，重复提交只封存一次，回访保留盘面和输入节点", async (t) => {
  localStorage.removeItem(storage);
  const { root, unmount } = mountDOM(() => Workbench({}));
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.removeItem(storage);
  });
  root.querySelector(".qm-modes button:last-child").click();
  await nextTick();
  const form = root.querySelectorAll(".qm-case-form")[1];
  const questions = form.querySelector("textarea");
  await fill(questions, "这笔货款能否到账？\n能否全额到账？");
  const criteria = () => form.querySelectorAll(".qm-criteria input");
  const first = criteria()[0];
  await fill(first, "收到第一期");
  await fill(criteria()[1], "收到全款");
  await fill(questions, "这笔货款能否到账？\n能否在月底到账？");
  assert.ok(first === criteria()[0]);
  assert.equal(first.value, "收到第一期");
  assert.equal(criteria()[1].value, "");
  await fill(form.querySelector("input[type=date]"), "2099-01-01");
  await fill(
    form.querySelector("input[aria-describedby=qm-success-hint]"),
    "收到尾款",
  );
  for (let i = 0; i < 2; i++)
    form.dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );
  await until(
    () => root.querySelector(".qm-question-feedback article"),
    "未显示回访",
  );
  assert.equal(records().length, 1);
  const step = root.querySelector(".qm-professional-report ol li");
  assert.ok(step);
  const answer = root.querySelector(".qm-question-feedback article");
  const choice = answer.querySelector("select");
  await fill(choice, "达成", "change");
  const date = records()[0].report.chart.input.slice(0, 10);
  await fill(answer.querySelectorAll("input[type=date]")[1], date);
  await fill(choice, "尚未发生", "change");
  assert.equal(answer.querySelectorAll("input[type=date]").length, 1);
  assert.equal(answer.querySelectorAll("select")[1].value, "尚未发生");
  await fill(answer.querySelector("input[type=date]"), date);
  await fill(answer.querySelector("textarea"), "尚未收到书面通知");
  await fill(root.querySelector(".qm-feedback textarea"), "正在对账");
  root.querySelector(".qm-feedback button").click();
  await until(() => records()[0]?.events?.length === 2, "回访未保存");
  const saved = records()[0].feedback.questionResults.answers;
  assert.equal(saved[0].occurredOn, "");
  assert.equal(saved[0].outcome, "尚未发生");
  assert.equal(saved[1].outcome, "未记录");
  assert.ok(root.querySelector(".qm-question-feedback article") === answer);
  assert.ok(root.querySelector(".qm-professional-report ol li") === step);
});
