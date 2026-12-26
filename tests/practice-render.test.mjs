import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import {
  storePractice,
  readPractice,
  PRACTICE_KEY,
  dayOf,
} from "../src/practice.ts";
const { default: PracticeShelf } =
  await import("../src/components/PracticeShelf.tsx");
const { default: PracticeDialog } =
  await import("../src/components/PracticeDialog.tsx");
const { createSignal } = await import("solid-js");
const entry = {
  source: "personal",
  title: "退租",
  question: "何时转账",
  action: "请对方核对",
  basis: "付款明细",
};
function dom(t, render) {
  t.mock.property(globalThis, "FormData", window.FormData);
  localStorage.removeItem(PRACTICE_KEY);
  const { root, unmount } = mountDOM(render);
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.removeItem(PRACTICE_KEY);
  });
  return root;
}
const item = {
  ...entry,
  id: "case",
  at: +new Date(2020, 11, 12),
  decision: "明天核实",
  due: "2020-12-13",
  history: [],
};
test("连按提交只保存一次，手动确认前没有草稿写入", async (t) => {
  let n = 0;
  const root = dom(t, () =>
    PracticeDialog({ draft: entry, onSaved: () => n++, onClose: () => {} }),
  );
  await nextTick();
  assert.equal(localStorage.getItem(PRACTICE_KEY), null);
  const form = root.querySelector("form");
  for (let i = 0; i < 2; i++)
    form.dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );
  await nextTick();
  assert.equal(n, 1);
  assert.equal(readPractice(localStorage).length, 1);
});
test("隐藏后 DOM 不含问题和进展，筛选与重新展开保留未提交进展并能完成", async (t) => {
  const [hidden, mask] = createSignal(true);
  const root = dom(t, () => {
    storePractice(localStorage, item);
    return PracticeShelf({
      get hidden() {
        return hidden();
      },
      onUnlock: () => mask(false),
    });
  });
  await nextTick();
  assert.doesNotMatch(root.textContent, /何时转账/);
  mask(false);
  await nextTick();
  assert.match(root.textContent, /何时转账/);
  async function fill(name, value) {
    const el = root.querySelector("[name=" + name + "]");
    el.value = value;
    el.dispatchEvent(new window.Event("input", { bubbles: true }));
    await nextTick();
  }
  await fill("result", "转账成功");
  await fill("outcome", "met");
  mask(true);
  await nextTick();
  assert.equal(root.querySelector(".practice-record"), null);
  assert.doesNotMatch(root.textContent, /何时转账|转账成功/);
  assert.equal(readPractice(localStorage)[0].history.length, 0);
  mask(false);
  await nextTick();
  assert.equal(root.querySelector("[name=result]").value, "转账成功");
  assert.equal(root.querySelector("[name=outcome]").value, "met");
  const controls = [...root.querySelectorAll(".journal-filters button")];
  controls.at(-1).click();
  await nextTick();
  assert.equal(root.querySelector(".practice-record"), null);
  controls[0].click();
  await nextTick();
  assert.equal(root.querySelector("[name=result]").value, "转账成功");
  root
    .querySelector("form")
    .dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );
  await nextTick();
  assert.equal(readPractice(localStorage)[0].history[0].result, "转账成功");
  assert.equal(root.querySelector("[name=result]").value, "");
  assert.match(
    root.querySelector(".practice-record summary").textContent,
    /已完成/,
  );
});
test("删除选定年份最后一条后，回顾年份和汇总一起回到可用年份", async (t) => {
  const root = dom(t, () => {
    storePractice(localStorage, item);
    storePractice(localStorage, {
      ...item,
      id: "new",
      at: Date.now(),
      due: dayOf(),
    });
    return PracticeShelf({ hidden: false, onUnlock() {} });
  });
  await nextTick();
  const year = root.querySelector(".practice-year select");
  year.value = "2020";
  year.dispatchEvent(new window.Event("change", { bubbles: true }));
  await nextTick();
  assert.match(
    root.querySelector(".practice-year summary").textContent,
    /2020/,
  );
  globalThis.confirm = () => true;
  t.after(() => {
    delete globalThis.confirm;
  });
  root.querySelector(".practice-record button[type=button]").click();
  await nextTick();
  assert.equal(readPractice(localStorage).length, 1);
  const now = dayOf().slice(0, 4);
  assert.match(
    root.querySelector(".practice-year summary").textContent,
    new RegExp(now),
  );
  assert.equal(year.value, now);
  assert.match(root.querySelector(".practice-year").textContent, /写下 1 件事/);
});
