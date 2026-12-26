import { test } from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import {
  elements,
  generation,
  restraint,
  laterHeaven,
} from "../src/data/cosmology.js";

const { laterHeavenBars } = await import("../src/three/xuPosters.ts");
const { default: XuPosters } = await import("../src/components/XuPosters.tsx");

test("八卦动画按引擎的自下而上三爻渲染，八个组合不重不漏，离南坎北震东兑西", () => {
  assert.equal(laterHeavenBars.length, 8);
  assert.equal(new Set(laterHeavenBars.map((g) => g.bits.join(""))).size, 8);
  for (const [i, g] of laterHeavenBars.entries()) {
    assert.equal(g.bits.length, 3);
    assert.deepEqual(g.bits, laterHeaven[i].bits);
    const direction = laterHeaven[i].direction;
    assert.equal(
      Math.round(Math.cos(g.angle)) || 0,
      direction.includes("东") ? -1 : direction.includes("西") ? 1 : 0,
    );
    assert.equal(
      Math.round(Math.sin(g.angle)) || 0,
      direction.includes("南") ? -1 : direction.includes("北") ? 1 : 0,
    );
  }
});

test("首页五行与八卦即使还未载入画布，也能逐项查看生克、方位、说卦原文与图卷入口", async (t) => {
  const { root, unmount } = mountDOM(() => XuPosters());
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  for (const kind of ["five", "bagua"]) {
    const section = root.querySelector("#xu-" + kind);
    assert.equal(
      section.querySelector("a").hash,
      kind === "five" ? "#/explore" : "#/explore/bagua",
    );
    const choices = [...section.querySelectorAll(".xu-poster-choices button")];
    const items = kind === "five" ? elements : laterHeaven;
    assert.equal(choices.length, items.length);
    for (const [i, choice] of choices.entries()) {
      choice.click();
      await nextTick();
      assert.equal(choice.getAttribute("aria-pressed"), "true");
      const text = section.querySelector(".xu-poster-detail").textContent;
      const item = items[i];
      assert.equal(choice.textContent, item.name);
      if (kind === "five") {
        for (const [edges, verb] of [
          [generation, "生"],
          [restraint, "克"],
        ]) {
          const target = edges.find(([from]) => from === i)[1];
          assert(text.includes(item.name + verb + items[target].name));
        }
      } else {
        assert(text.includes(item.name + "为" + item.image));
        assert(text.includes(item.direction + "方"));
        assert(text.includes(item.phrase));
      }
    }
    const last = choices.length - 1;
    for (const [from, key, to] of [
      [last, "ArrowRight", 0],
      [0, "ArrowLeft", last],
      [last, "Home", 0],
      [0, "End", last],
    ]) {
      choices[from].dispatchEvent(
        new window.KeyboardEvent("keydown", { key, bubbles: true }),
      );
      await nextTick();
      assert.equal(document.activeElement, choices[to]);
      assert.equal(choices[to].getAttribute("aria-pressed"), "true");
    }
  }
});
