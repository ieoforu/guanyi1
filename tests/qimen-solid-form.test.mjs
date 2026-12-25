import test from "node:test";
import assert from "node:assert/strict";
import { fixture, mountDOM, nextTick } from "./solid-harness.mjs";
import { lifeTopics } from "../src/data/qimenLife.js";

test("生活提问在切换场景后重建选项，提交当前进展和回看日期", async () => {
  const calls = [];
  const Form = fixture("QimenLifeForm");
  const { root, unmount } = mountDOM(() =>
    Form.setup({
      now: () => "2026-06-28T10:00",
      onSubmit: (payload) => calls.push(payload),
    }).mountView(),
  );
  const input = root.querySelector("input[required]");
  function fill(value) {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  try {
    fill("一份工作");
    const rental = lifeTopics.find((t) => t.title === "租房");
    const button = Array.from(root.querySelectorAll(".topics button")).find(
      (el) => el.textContent === "租房",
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
      .dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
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
