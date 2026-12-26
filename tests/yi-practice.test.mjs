import assert from "node:assert/strict";
import test from "node:test";
import { mountDOM, nextTick } from "./solid-harness.mjs";

const { hexagrams, chart } = await import("../src/engine.js");
const { yiPractice } = await import("../src/data/yiPractice.ts");
const { yiCommentaries, benyiRevision, transcriptionURL } =
  await import("../src/data/yiCommentaries.ts");
const { lifeTopics } = await import("../src/data/qimenLife.js");
const { lessons } = await import("../src/data/practiceCases.ts");
const { perspectives } = await import("../src/perspectives.ts");
const { lineChange, relatedHexagrams, elementStudy, chapterExamples } =
  await import("../src/yiStudy.ts");
const { default: YiReading } = await import("../src/components/YiReading.tsx");

test("64 卦各有两种可切换的处境、条件改变、复盘和两家注疏", () => {
  const questions = new Set(),
    revisions = new Set();
  assert.equal(Object.keys(yiPractice).length, 64);
  assert.equal(Object.keys(yiCommentaries).length, 64);
  for (const h of hexagrams) {
    const choices = yiPractice[h.name],
      refs = yiCommentaries[h.name];
    assert.equal(choices.length, 2);
    assert.notEqual(choices[0].line, choices[1].line);
    for (const c of choices) {
      assert.ok(c.label && c.action && c.review && c.variation);
      assert.ok(
        h.yaoci[c.line - 1]?.text &&
          h.xiang[c.line] &&
          h.guide.lines[c.line - 1],
      );
      assert.notEqual(c.action, c.variation);
      questions.add(c.question);
    }
    assert.ok(refs.kong && refs.zhuxi);
    const url = new URL(transcriptionURL(refs.revision));
    assert.equal(url.hostname, "zh.wikisource.org");
    assert.equal(url.searchParams.get("oldid"), String(refs.revision));
    assert.equal(benyiRevision(h.number), h.number > 30 ? 12946250 : 12946249);
    revisions.add(refs.revision);
  }
  assert.equal(questions.size, 128);
  assert.equal(revisions.size, 64);
});

test("十个主题和跨模块案例选到对应情境，对其它卦保持独立", () => {
  for (const [id, p] of Object.entries(perspectives)) {
    const h = hexagrams[p.hex - 1],
      chapter = chapterExamples(h, id);
    assert.ok(chapter.contextual);
    assert.equal(chapter.selected, id === "job" ? 0 : 1);
  }
  for (const lesson of lessons) {
    const { topicId, stepId } = lesson.practice;
    const h = hexagrams[perspectives[topicId].hex - 1];
    const { examples, selected } = chapterExamples(h, topicId, stepId);
    assert.equal(examples[selected].question, lesson.question, lesson.name);
    assert.ok(h.yaoci[examples[selected].line - 1].text);
  }
  assert.equal(
    chapterExamples(hexagrams[0], "work", "mentor").contextual,
    false,
  );
  assert.equal(chapterExamples(hexagrams[45], "work", "toString").selected, 1);
  assert.equal(
    chapterExamples(hexagrams[19], undefined, undefined, "团队带教").selected,
    1,
  );
});

test("全部生活节点都有独立练习，搜索题面也能直接选中，包括备考和考后", () => {
  const stages = new Set();
  for (const { id, steps } of lifeTopics) {
    const h = hexagrams[perspectives[id].hex - 1];
    for (const step of steps) {
      const chapter = chapterExamples(h, id, step.id);
      const item = chapter.examples[chapter.selected];
      assert.ok(
        item.action &&
          item.review &&
          item.variation &&
          h.yaoci[item.line - 1]?.text &&
          h.xiang[item.line],
      );
      assert.ok(!stages.has(item.question), step.id);
      stages.add(item.question);
      const direct = chapterExamples(h, undefined, undefined, item.question);
      assert.equal(direct.examples[direct.selected], item);
    }
  }
  const all = hexagrams.flatMap((h) => chapterExamples(h).examples);
  assert.equal(new Set(all.map((item) => item.question)).size, all.length);
  assert.equal(all.length, 152);
  assert.equal(stages.size, 26);
  const exam = chapterExamples(hexagrams[3], "study", "exam");
  assert.match(exam.examples[exam.selected].label, /等成绩/);
});

test("64 卦 4096 种变爻组合、错综回转和互卦位置保持一致", () => {
  for (const h of hexagrams) {
    const original = [...h.bits];
    const [inner, opposite, reversed] = relatedHexagrams(h);
    const existing = chart(
      h.bits.map((b) => (b ? 7 : 8)),
      "2026-11-10T12:00",
    );
    assert.equal(inner.hex, existing.mutual);
    assert.equal(opposite.hex, lineChange(h, 63).changed);
    assert.equal(relatedHexagrams(opposite.hex)[1].hex, h);
    assert.deepEqual(reversed.hex.bits, h.bits.toReversed());
    assert.equal(relatedHexagrams(reversed.hex)[2].hex, h);
    const all = new Set();
    for (let mask = 0; mask < 64; mask++) {
      const { moving, changed } = lineChange(h, mask);
      all.add(changed.number);
      assert.equal(lineChange(changed, mask).changed, h);
      for (let i = 0; i < 6; i++) {
        const toggle = (mask >> i) & 1;
        assert.equal(changed.bits[i], original[i] ^ toggle);
        assert.equal(moving.includes(i), !!toggle);
      }
    }
    assert.equal(all.size, 64);
    assert.deepEqual(h.bits, original);
  }
  assert.equal(elementStudy(hexagrams[19]).name, "上卦巽木克下卦坤土");
  assert.match(elementStudy(hexagrams[0]).name, /同属金/);
  assert.equal(elementStudy(hexagrams[7]).name, "下卦坤土克上卦坎水");
  assert.equal(elementStudy(hexagrams[49]).name, "下卦巽木生上卦离火");
});

function render(hex, extra = {}) {
  const el = document.createElement("main");
  document.body.append(el);
  return mountDOM(
    () =>
      YiReading({
        hex,
        saved: [],
        learned: [],
        tab: "study",
        query: "",
        renderContext: () => null,
        ...extra,
      }),
    el,
  );
}
const button = (node, label) =>
  [...node.querySelectorAll("button")].find((b) =>
    b.textContent.includes(label),
  );

test("题目、切换后的条件和爻辞进入复盘草稿，更换例子时清除前一个条件和题目", async () => {
  let draft = null;
  const h = hexagrams[45],
    { root, unmount } = render(h, {
      subject: "work",
      stepId: "mentor",
      question: "我的带教邀请",
      onReview: (seed) => (draft = seed),
    });
  try {
    const holder = root.querySelector(".yi-now");
    assert.match(holder.textContent, /主管让我转带教岗/);
    assert.equal(
      holder.querySelector("select").value,
      String(chapterExamples(h, "work", "mentor").selected),
    );
    button(holder, "换个条件").click();
    await nextTick();
    assert.match(holder.textContent, /书面职责/);
    assert.equal(draft, null);
    button(holder, "用新条件写复盘").click();
    await nextTick();
    assert.equal(draft.question, "我的带教邀请");
    assert.match(draft.action, /书面职责/);
    assert.ok(draft.basis.includes(h.yaoci[4].text));
    const select = holder.querySelector("select");
    select.value = "0";
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
    await nextTick();
    assert.match(holder.textContent, /转行/);
    assert.doesNotMatch(holder.textContent, /书面职责/);
    button(holder, "写一则复盘").click();
    await nextTick();
    assert.equal(draft.question, yiPractice.升[0].question);
  } finally {
    unmount();
    root.remove();
  }
});

test("试变支持多爻、清除和打开之卦。只读原文隐藏练习、注疏与现代类比", async () => {
  let opened = null;
  const { root, unmount } = render(hexagrams[0], {
    onOpen: (h) => (opened = h),
  });
  try {
    const controls = root.querySelector('[aria-label="试变爻位"]');
    const buttons = controls.querySelectorAll("button");
    assert.equal(buttons.length, 6);
    const lab = controls.closest("details");
    lab.open = true;
    for (const b of buttons) b.click();
    await nextTick();
    assert.match(lab.textContent, /之卦 · 坤为地/);
    button(lab, "读坤为地").click();
    await nextTick();
    assert.equal(opened.name, "坤");
    button(lab, "还原").click();
    await nextTick();
    assert.equal(controls.querySelectorAll('[aria-pressed="true"]').length, 0);
    assert.match(lab.textContent, /未变 · 乾为天/);
    assert.equal(root.querySelectorAll('details a[href*="oldid="]').length, 2);
    button(root, "只读原文").click();
    await nextTick();
    assert.ok(!root.querySelector(".yi-now"));
    assert.ok(!root.querySelector('[aria-label="试变爻位"]'));
    assert.ok(!root.querySelector('details a[href*="oldid="]'));
    assert.ok(root.textContent.includes(hexagrams[0].guaci));
  } finally {
    unmount();
    root.remove();
  }
});

test("五行十五类生活例子全部有文案，试变的多爻选择在读经返回时保留", async () => {
  const { createSignal } = await import("solid-js");
  const explanations = new Set(
    hexagrams.map((h) => elementStudy(h).explanation),
  );
  assert.equal(explanations.size, 15);
  for (const explanation of explanations)
    assert.doesNotMatch(explanation, /undefined/);
  const [tab, setTab] = createSignal("study");
  const el = document.createElement("main");
  document.body.append(el);
  const { root, unmount } = mountDOM(
    () =>
      YiReading({
        hex: hexagrams[19],
        saved: [],
        learned: [],
        query: "",
        get tab() {
          return tab();
        },
        onTab: setTab,
        renderContext: () => null,
      }),
    el,
  );
  try {
    const lab = root.querySelector("#yi-move");
    lab.open = true;
    const toggles = lab.querySelectorAll("[aria-pressed]");
    toggles[1].click();
    toggles[2].click();
    await nextTick();
    button(lab, "读六三").click();
    await nextTick();
    assert.equal(tab(), "lines");
    button(root.querySelector("#yi-line-3"), "返回试变").click();
    await nextTick();
    assert.equal(tab(), "study");
    assert.equal(root.querySelector("#yi-move").open, true);
    assert.equal(
      root.querySelectorAll('#yi-move [aria-pressed="true"]').length,
      2,
    );
  } finally {
    unmount();
    root.remove();
  }
});
