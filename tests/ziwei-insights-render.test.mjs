import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import {
  addHistory,
  birthDefaults,
  birthRecord,
  readHistory,
} from "../src/ziweiHistory.js";
import {
  buildProfessionalChart,
  professionalFormInput,
} from "../src/ziweiProfessionalChart.js";

const { default: Workbench } =
  await import("../src/components/ZiweiWorkbench.tsx");
const storageKey = "guanyi.ziwei.history.v1";
const form = {
  ...birthDefaults(),
  date: "1990-06-15",
  time: "12:00",
  gender: "男",
  province: 110000,
  city: 110101,
  longitude: 116.4074,
};
const candidate = buildProfessionalChart(professionalFormInput(form))
  .candidates[0];

function mount(t, props = {}) {
  const { root, unmount } = mountDOM(() => Workbench(props));
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.removeItem(storageKey);
  });
  return root;
}
async function waitFor(test, hint) {
  for (let n = 0; n < 150; n++) {
    await delay(5);
    await nextTick();
    if (test()) return;
  }
  assert.fail(hint);
}
async function click(root, text) {
  const button = [...root.querySelectorAll("button")].find(
    (el) => el.textContent.trim() === text && !el.closest("[hidden]"),
  );
  assert.ok(button, text + "按钮未找到");
  button.click();
  await nextTick();
}

test("示例首看性格，按主题读到宫位原文，来回切换保留原主题", async (t) => {
  const root = mount(t);
  assert.equal(root.querySelector(".zr-save input").checked, false);
  await click(root, "查看示例");
  await waitFor(() => root.querySelector(".zi-insight"), "认识自己未加载");
  assert.equal(
    root.querySelector(".zr-modes [aria-pressed=true]").textContent,
    "认识自己",
  );
  await click(root, "探索人生");
  const select = root.querySelector(".zi-topic select");
  select.value = "home";
  select.dispatchEvent(new window.Event("change", { bubbles: true }));
  await nextTick();
  const tile = root.querySelector(".zi-insight");
  assert.equal(tile.dataset.palace, "田宅宫");
  tile.click();
  await nextTick();
  await waitFor(() => root.querySelector(".zr-reading"), "深入研习未打开");
  const target = candidate.chart.palaces.find((p) => p.name === "田宅");
  assert.equal(
    root.querySelector(".zp-palace.is-selected").dataset.branchIndex,
    String(target.branchIndex),
  );
  assert.equal(
    root.querySelector(".zr-modes [aria-pressed=true]").textContent,
    "深入研习",
  );
  root.querySelector(".zr-evidence button").click();
  await nextTick();
  await waitFor(() => root.querySelector(".zi-topic select"), "未返回原主题");
  assert.equal(root.querySelector(".zi-topic select").value, "home");
  assert.deepEqual(readHistory(localStorage), []);
});

test("从我的观易调出所选排盘，求职场景优先打开官禄宫，不重写或新增记录", async (t) => {
  const row = birthRecord(form, candidate.id, "本机样本", 1700000000000);
  addHistory(localStorage, row);
  const before = localStorage.getItem(storageKey);
  const root = mount(t, {
    topic: "career",
    historySaved: row.saved,
    renderPerspectives: () => "换个角度看",
  });
  await waitFor(() => root.querySelector(".zi-insight"), "未自动打开已选命盘");
  assert.equal(
    root.querySelector(".zr-result-bar strong").textContent,
    "本机样本",
  );
  assert.equal(
    root.querySelector(".zw-perspectives").textContent,
    "换个角度看",
  );
  assert.equal(root.querySelector(".zi-insight").dataset.palace, "官禄宫");
  assert.equal(localStorage.getItem(storageKey), before);
  await click(root, "清空资料");
  assert.equal(root.querySelector(".zp-form").hidden, false);
  assert.equal(
    root.querySelector(".zp-birth-fields input[type=date]").value,
    "",
  );
  assert.equal(localStorage.getItem(storageKey), before);
});

test("历史条目已删除时不打开其它排盘，也不自动保存", async (t) => {
  const row = birthRecord(form, candidate.id, "另一份", 1700000000000);
  addHistory(localStorage, row);
  const root = mount(t, { historySaved: row.saved - 1 });
  await nextTick();
  assert.match(root.querySelector("[role=alert]").textContent, /已移除/);
  assert.equal(root.querySelector(".zp-form").hidden, false);
  assert.equal(
    root.querySelector(".zp-birth-fields input[type=date]").value,
    "",
  );
  assert.equal(readHistory(localStorage).length, 1);
});

test("个人排盘默认不落盘，取消后不留记录，二次确认仅保存本机出生资料", async (t) => {
  const root = mount(t);
  async function fill(selector, value, event = "input") {
    const node = root.querySelector(selector);
    node.value = value;
    node.dispatchEvent(new window.Event(event, { bubbles: true }));
    await nextTick();
  }
  await fill(".zp-birth-fields input[type=date]", form.date);
  await fill(".zp-birth-fields input[type=time]", form.time);
  root.querySelector('.zp-gender input[value="男"]').click();
  await nextTick();
  await fill(".zp-location-selects select", String(form.province), "change");
  await fill(
    ".zp-location-selects label:last-child select",
    String(form.city),
    "change",
  );
  await click(root, "生成命盘");
  await waitFor(() => root.querySelector(".zi-insight"), "个人命盘未生成");
  assert.equal(readHistory(localStorage).length, 0);
  await click(root, "保存到本机");
  await click(root, "取消");
  assert.equal(readHistory(localStorage).length, 0);
  await click(root, "保存到本机");
  await fill(".zr-consent input", "测试别名");
  await click(root, "确认保存");
  const saved = readHistory(localStorage);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].label, "测试别名");
  assert.equal(saved[0].form.date, form.date);
  assert.equal(saved[0].slot, candidate.id);
  assert.deepEqual(
    Object.keys(JSON.parse(localStorage.getItem(storageKey))[0]).sort(),
    ["form", "label", "saved", "slot"],
  );
});
