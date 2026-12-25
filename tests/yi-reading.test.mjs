import assert from "node:assert/strict";
import test from "node:test";
import { mountDOM, nextTick } from "./solid-harness.mjs";

const { hexagrams } = await import("../src/engine.js");
const { yiCases } = await import("../src/data/yiCases.ts");
const { default: YiReading } = await import("../src/components/YiReading.tsx");
const { createSignal } = await import("solid-js");

test("六十四卦各有生活例子，每例可回到对应的爻辞和小象", () => {
  const questions = new Set();
  assert.equal(Object.keys(yiCases).length, 64);
  for (const h of hexagrams) {
    const item = yiCases[h.name];
    assert.ok(item?.question && item.action, h.name);
    assert.ok(
      item.line >= 1 &&
        item.line <= 6 &&
        h.yaoci[item.line - 1].text &&
        h.xiang[item.line],
      h.name,
    );
    questions.add(item.question);
  }
  assert.equal(questions.size, 64);
});

test("观卦从生活场景读到六三，摘录时保留旧笔记且不重复插入", async () => {
  const [tab, setTab] = createSignal("study");
  const [note, setNote] = createSignal("我的原笔记");
  const el = document.createElement("main");
  document.body.append(el);
  const { root, unmount } = mountDOM(
    () =>
      YiReading({
        hex: hexagrams[19],
        learned: [],
        saved: [],
        get tab() {
          return tab();
        },
        get note() {
          return note();
        },
        onTab: setTab,
        onNote: setNote,
        renderContext: () => null,
      }),
    el,
  );
  try {
    const jump = root.querySelector(".yi-now button");
    assert.match(jump.textContent, /六三/);
    jump.click();
    await nextTick();
    assert.equal(root.querySelectorAll('[id^="yi-line-"]').length, 6);
    for (let turn = 0; turn < 2; turn++) {
      root.querySelector("#yi-line-3 .yi-annotate").click();
      await nextTick();
      const text = root.querySelector("#hex-note").value;
      assert.ok(text.startsWith("我的原笔记"));
      assert.equal(text.split("观我生，进退。").length, 2);
      setTab("lines");
      await nextTick();
    }
    root.querySelector(".yi-prefs button").click();
    await nextTick();
    assert.equal(root.querySelectorAll(".yi-reading aside").length, 0);
    assert.equal(root.querySelectorAll(".yi-small-xiang").length, 6);
  } finally {
    unmount();
    el.remove();
  }
});

test("检索生活情境、古文与上卦可叠加，切换收藏只显示已标记的卦", async () => {
  const [query, setQuery] = createSignal("求职");
  const [trigram, setTrigram] = createSignal("all");
  const [saved, setSaved] = createSignal(false);
  const { root, unmount } = mountDOM(() =>
    YiReading({
      hex: null,
      saved: [1],
      learned: [],
      order: "wen",
      get query() {
        return query();
      },
      get trigram() {
        return trigram();
      },
      get onlySaved() {
        return saved();
      },
    }),
  );
  const entries = () =>
    [...root.querySelectorAll(".yi-entry strong")].map((el) => el.textContent);
  try {
    assert.ok(entries().includes("风地观"));
    setQuery("潜龙");
    await nextTick();
    assert.ok(entries().includes("乾为天"));
    setQuery("");
    setTrigram("坤");
    await nextTick();
    assert.equal(entries().length, 8);
    setSaved(true);
    await nextTick();
    assert.equal(entries().length, 0);
    setTrigram("all");
    await nextTick();
    assert.deepEqual(entries(), ["乾为天"]);
  } finally {
    unmount();
  }
});
