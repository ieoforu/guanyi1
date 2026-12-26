import { mountDOM, nextTick } from "./solid-harness.mjs";
import { birthRecord } from "../src/ziweiHistory.js";
import test from "node:test";
import assert from "node:assert/strict";

async function renderReader(t) {
  const { default: Reader } = await import("../src/components/ZiweiReader.tsx");
  const { root, unmount } = mountDOM(Reader);
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const field = (selector) => root.querySelector(selector);
  const set = async (selector, value) => {
    const node = field(selector);
    assert.ok(node, selector);
    node.value = value;
    node.dispatchEvent(
      new window.Event(node.tagName === "SELECT" ? "change" : "input", {
        bubbles: true,
      }),
    );
    await nextTick();
  };
  async function overseas(date, time, zone) {
    await set('input[type="date"]', date);
    await set('input[type="time"]', time);
    const radio = field(".zp-gender input");
    radio.checked = true;
    radio.dispatchEvent(new window.Event("change", { bubbles: true }));
    await nextTick();
    await set(".zp-location-selects select", "overseas");
    await set(".zp-location-selects input", zone);
  }
  async function submit() {
    field(".zp-form").dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );
    for (
      let i = 0;
      i < 100 && !field(".zr-calculation,.zr-candidates,.zp-error");
      i++
    ) {
      await new Promise((done) => setTimeout(done, 5));
      await nextTick();
    }
  }
  return { root, field, set, overseas, submit };
}

test("示例明确区分原始夏令时、真太阳时及命主算法", async (t) => {
  const { root, field } = await renderReader(t);
  [...root.querySelectorAll("button")]
    .find((b) => b.textContent.trim() === "查看示例")
    .click();
  await nextTick();
  const info = field(".zr-calculation").textContent;
  assert.match(info, /真太阳时 10:45 · 巳时/);
  assert.match(info, /12:00:00 UTC\+09:00.*夏令时/);
  assert.match(info, /10:45:19.*116.4074°/);
  assert.match(info, /命宫在丑，身宫在亥.*生年支取命主/);
  assert.match(info, /运限按农历年、月，正月初一加岁/);
});

test("海外可输入西经，改回钟表时后回拨候选显示不同偏移", async (t) => {
  const { root, field, set, overseas, submit } = await renderReader(t);
  await overseas("2024-11-03", "01:30", "America/New_York");
  const clock = ".zp-settings select:has(option[value='true-solar'])";
  await set(clock, "true-solar");
  const longitude = "input[placeholder*='-74.006']";
  await set(longitude, "−74.006");
  assert.equal(field(longitude).value, "-74.006");
  await set(longitude, "-");
  await set(clock, "local-clock");
  assert.equal(field(longitude), null);
  await submit();
  const rows = [...root.querySelectorAll(".zr-candidates option")].filter(
    (o) => o.value,
  );
  assert.equal(rows.length, 2, root.querySelector(".zp-error")?.textContent);
  assert.match(rows[0].textContent, /UTC−04:00/);
  assert.match(rows[1].textContent, /UTC−05:00/);
  await set(".zr-candidates select", rows[1].value);
  assert.match(
    field(".zr-calculation").textContent,
    /UTC−05:00.*America\/New_York/,
  );
});

test("海外零度经线可排太阳时，辛年提示魁钺差异", async (t) => {
  const { field, set, overseas, submit } = await renderReader(t);
  await overseas("2011-12-06", "12:00", "Europe/London");
  await set(
    ".zp-settings select:has(option[value='true-solar'])",
    "mean-solar",
  );
  await set("input[placeholder*='-74.006']", "0");
  await submit();
  assert.match(
    field(".zr-calculation").textContent,
    /平太阳时 12:00.*经度 0°.*天魁在午、天钺在寅/,
  );
});

test("时区缺失的海外历史记录待核实", () => {
  const old = birthRecord(
    { calendarType: "solar", gender: "男", province: "overseas" },
    "old",
  );
  assert.equal(old.form.timeZone, "");
});
