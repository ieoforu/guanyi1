import { mountDOM, nextTick } from "./solid-harness.mjs";
import { birthDefaults } from "../src/ziweiHistory.js";
import test from "node:test";
import assert from "node:assert/strict";

import { load } from "cheerio";

test("公开命盘逐宫展示辅煞亮度和杂曜，未评亮度的星不补值", async (t) => {
  const { default: Reader } = await import("../src/components/ZiweiReader.tsx");
  const { buildProfessionalChart } =
    await import("../src/ziweiProfessionalChart.js");
  const { chart } = buildProfessionalChart({
    ...birthDefaults(),
    date: "1990-06-15",
    time: "12:00",
    gender: "男",
    province: 110000,
    city: 110101,
    longitude: 116.4074,
  }).candidates[0];
  const { root, unmount } = mountDOM(Reader);
  t.after(unmount);
  assert.equal(root.querySelector(".zp-board"), null);
  const click = async (text) => {
    [...root.querySelectorAll("button")]
      .find((node) => node.textContent.trim() === text)
      .click();
    await nextTick();
  };
  await click("查看示例");
  await click("深入研习");
  const $ = load(root.innerHTML);
  assert.equal($(".zp-palace").length, 12);
  for (const palace of chart.palaces) {
    const cell = $(
      '.zp-palace[data-branch-index="' + palace.branchIndex + '"]',
    );
    assert.deepEqual(
      cell
        .find(".zr-star-name")
        .toArray()
        .map((el) => $(el).text()),
      palace.supportStars.map((star) => star.name + (star.brightness || "")),
    );
    assert.deepEqual(
      cell
        .find(".zp-adjectives > span")
        .toArray()
        .map((el) => $(el).text()),
      palace.adjectiveStars.map((star) => star.name + (star.brightness || "")),
    );
  }
  assert.equal($(".zp-minor small").length, 14);
  assert.equal(
    $(".zp-adjectives > span").filter((_, el) => $(el).text() === "红鸾旺")
      .length,
    1,
  );
  assert.equal(
    $(".zp-adjectives > span").filter((_, el) => $(el).text() === "华盖平")
      .length,
    1,
  );
});
