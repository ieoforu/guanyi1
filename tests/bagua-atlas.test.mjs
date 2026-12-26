import { test } from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { laterHeaven, cosmologySources } from "../src/data/cosmology.js";
const { default: Bagua } =
  await import("../src/components/LaterHeavenBagua.tsx");

test("南上北下、东左西右。手选八方同步更新卦画、时令和《说卦传》原文", async (t) => {
  let reads = 0;
  const { root, unmount } = mountDOM(() => Bagua({ onLibrary: () => reads++ }));
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const choices = [...root.querySelectorAll(".lh-choice")];
  assert.equal(choices.length, 8);
  assert(Number.parseFloat(choices[0].style.left) < 20);
  assert(Number.parseFloat(choices[2].style.top) < 20);
  assert(Number.parseFloat(choices[4].style.left) > 80);
  assert(Number.parseFloat(choices[6].style.top) > 80);
  const terms = [
    "春分",
    "立夏",
    "夏至",
    "立秋",
    "秋分",
    "立冬",
    "冬至",
    "立春",
  ];
  for (const [i, choice] of choices.entries()) {
    const g = laterHeaven[i];
    choice.click();
    await nextTick();
    const lines = [...choice.querySelectorAll("path")];
    assert.deepEqual(
      lines.map((line) => (line.getAttribute("d").includes("M25") ? 0 : 1)),
      g.bits,
    );
    assert.equal(
      root.querySelectorAll(".lh-choice[aria-pressed=true]").length,
      1,
    );
    assert.equal(choice.getAttribute("aria-pressed"), "true");
    assert.equal(
      root.querySelector(".lh-sign h3").textContent,
      g.name + "为" + g.image,
    );
    assert.equal(
      root.querySelector(".lh-sign p").textContent,
      terms[i] + "·" + g.direction + "方·属" + g.element,
    );
    assert.equal(root.querySelector(".lh-verse q").textContent, g.phrase);
  }
  assert.equal(
    root.querySelector(".lh-verse a").getAttribute("href"),
    cosmologySources.bagua,
  );
  root.querySelector(".lh-foot button").click();
  assert.equal(reads, 1);
});

test("键盘循序切换，手选会暂停播放，末尾可回到震卦", async (t) => {
  const { root, unmount } = mountDOM(() => Bagua());
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const buttons = root.querySelectorAll(".lh-choice");
  const toggle = root.querySelector(".lh-play");
  buttons[7].click();
  await nextTick();
  assert.match(toggle.getAttribute("aria-label"), /^播放/);
  toggle.click();
  await nextTick();
  assert.match(toggle.getAttribute("aria-label"), /^暂停/);
  for (const [from, key, to] of [
    [7, "ArrowRight", 0],
    [0, "ArrowLeft", 7],
    [7, "Home", 0],
    [0, "End", 7],
  ]) {
    buttons[from].dispatchEvent(
      new window.KeyboardEvent("keydown", { key, bubbles: true }),
    );
    await nextTick();
    assert.equal(document.activeElement, buttons[to]);
    assert.equal(buttons[to].getAttribute("aria-pressed"), "true");
    assert.match(toggle.getAttribute("aria-label"), /^播放/);
  }
});
