import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { lifeTopics } from "../src/data/qimenLife.js";

test("生活提问在切换场景后重建选项，提交当前进展和回看日期", async () => {
  const calls = [];
  const { default: Form } = await import("../src/components/QimenLifeForm.tsx");
  const { root, unmount } = mountDOM(() =>
    Form({
      now: () => "2026-06-28T10:00",
      onSubmit: (payload) => calls.push(payload),
    }),
  );
  const input = root.querySelector("input[required]");
  function fill(value) {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  try {
    assert.equal(root.querySelector(".goal"), null);
    assert.equal(root.querySelector(".qm-scenes").open, true);
    root.querySelector('.topics button[aria-label="求职"]').click();
    await nextTick();
    assert.equal(root.querySelector(".qm-scenes").open, false);
    fill("一份工作");
    const rental = lifeTopics.find((t) => t.title === "租房");
    const button = Array.from(root.querySelectorAll(".topics button")).find(
      (el) => el.getAttribute("aria-label") === "租房",
    );
    button.click();
    await nextTick();
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.equal(input.value, "");
    const select = root.querySelector("select");
    assert.equal(select.value, rental.steps[0].id);
    select.value = rental.steps[1].id;
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
    fill("城南押金");
    root.querySelectorAll(".days button")[1].click();
    await nextTick();
    assert.equal(
      root.querySelector(".goal h3").textContent,
      rental.steps[1].question,
    );
    root
      .querySelector("form")
      .dispatchEvent(
        new window.Event("submit", { bubbles: true, cancelable: true }),
      );
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].life, {
      topicId: rental.id,
      stepId: rental.steps[1].id,
      evidence: "unknown",
    });
    assert.equal(calls[0].deadline, "2026-07-05");
    assert.equal(calls[0].subject, "城南押金");
  } finally {
    unmount();
  }
});

test("跨午夜选择回看期限用当前北京时间，手动起局则以指定日期为准", async (t) => {
  const { default: Form } = await import("../src/components/QimenLifeForm.tsx");
  let now = "2026-12-31T23:59";
  const calls = [];
  const { root, unmount } = mountDOM(() =>
    Form({ now: () => now, onSubmit: (value) => calls.push(value) }),
  );
  t.after(unmount);
  const change = (el, event) =>
    el.dispatchEvent(new window.Event(event, { bubbles: true }));
  const fill = (selector, value) => {
    const el = root.querySelector(selector);
    el.value = value;
    change(el, "input");
  };
  const submit = () =>
    root
      .querySelector("form")
      .dispatchEvent(
        new window.Event("submit", { bubbles: true, cancelable: true }),
      );
  root.querySelector('.topics button[aria-label="租房"]').click();
  await nextTick();
  fill("input[required]", "房东押金");
  now = "2027-01-01T00:01";
  root.querySelector(".days button").click();
  await nextTick();
  submit();
  assert.equal(calls[0].date, now);
  assert.equal(calls[0].deadline, "2027-01-04");
  const manual = root.querySelector("input[type=checkbox]");
  manual.checked = true;
  change(manual, "change");
  await nextTick();
  const seconds = root.querySelectorAll("input[type=checkbox]")[1];
  seconds.checked = true;
  change(seconds, "change");
  await nextTick();
  fill("input[type=datetime-local]", "2026-06-03T19:25:33");
  await nextTick();
  root.querySelector(".days button").click();
  await nextTick();
  submit();
  assert.equal(calls[1].date, "2026-06-03T19:25:33");
  assert.equal(calls[1].deadline, "2026-06-06");
  assert.equal(calls[1].timePrecision, "second");
  seconds.checked = false;
  change(seconds, "change");
  await nextTick();
  submit();
  assert.equal(calls[2].timePrecision, "minute");
  assert.equal(calls[2].date, "2026-06-03T19:25");
});

test("求职、合作、租房实例只带入当前节点和已有答复，等待用户确认代称与日期", async () => {
  const { default: Form } = await import("../src/components/QimenLifeForm.tsx");
  for (const [topicId, stepId, evidence] of [
    ["job", "offer", "verbal"],
    ["business", "contract", "verbal"],
    ["rent", "deposit", "pending"],
  ]) {
    const { root, unmount } = mountDOM(() =>
      Form({
        startCase: { topicId, stepId, evidence },
        now: () => "2026-06-17T11:30",
        onSubmit: () => assert.fail("预填不能自动提交"),
      }),
    );
    try {
      const selects = root.querySelectorAll("select");
      assert.equal(selects[0].value, stepId);
      assert.equal(selects[1].value, evidence);
      assert.equal(root.querySelector("input[required]").value, "");
      assert.equal(root.querySelector("input[type=date]").value, "");
      root.querySelector(".days button").click();
      await nextTick();
      assert.equal(
        root.querySelector(".days button").getAttribute("aria-pressed"),
        "true",
      );
    } finally {
      unmount();
    }
  }
});

test("同页点击生活实例只切换主题与进展，已填写的代称和回看日期仍保留", async () => {
  const { createSignal } = await import("solid-js");
  const { examples } = await import("../src/perspectives.ts");
  const { default: Form } = await import("../src/components/QimenLifeForm.tsx");
  const [entry, choose] = createSignal();
  const { root, unmount } = mountDOM(() =>
    Form({
      get startCase() {
        return entry();
      },
      now: () => "2026-06-28T10:00",
      onSubmit: () => assert.fail("案例不能自动起局"),
    }),
  );
  try {
    root.querySelector('.topics button[aria-label="求职"]').click();
    await nextTick();
    const input = root.querySelector("input[required]");
    input.value = "我的草稿";
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    root.querySelectorAll(".days button")[1].click();
    await nextTick();
    for (const select of [examples.rent, examples.business, examples.job]) {
      choose(select);
      await nextTick();
      assert.equal(
        root.querySelector(".qm-case-form select").value,
        select.stepId,
      );
      assert.equal(
        root.querySelectorAll(".qm-case-form select")[1].value,
        select.evidence,
      );
      assert.equal(input.value, "我的草稿");
      assert.equal(
        root.querySelector('input[type="date"]').value,
        "2026-07-05",
      );
    }
  } finally {
    unmount();
  }
});
