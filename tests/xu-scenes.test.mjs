import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { getHex, hexagrams } from "../src/engine.js";
import { GRID, PALACES } from "../src/qimen.js";

const { default: XuScene, observeStage } =
  await import("../src/components/XuScene.tsx");
const { palaces } = await import("../src/data/palaceAtlas.ts");

test("分站示意用下爻在前的卦画和南上北下的洛书宫位", () => {
  assert.equal(hexagrams.length, 64);
  assert.equal(new Set(hexagrams.map((h) => h.bits.join(""))).size, 64);
  for (const h of hexagrams) {
    assert.equal(h.bits.length, 6);
    assert.deepEqual(h.bits, [...h.lower.bits, ...h.upper.bits]);
    assert.equal(getHex(h.bits).number, h.number);
  }
  const family = hexagrams.find((h) => h.number === 37);
  const result = getHex(family.bits.map((v, i) => (i === 3 ? 1 - v : v)));
  assert.equal(result.number, 13);
  assert.equal(result.bits.join(""), "101111");
  assert.deepEqual(
    palaces.map((p) => p.n),
    GRID,
  );
  for (const p of palaces) assert.equal(p.direction, PALACES[p.n].direction);
});

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

test("场景仅在约 55% 可见时运行，中间过渡、菜单遮挡和卸载都停止", async (t) => {
  const nodes = [
    document.createElement("section"),
    document.createElement("section"),
  ];
  const active = [false, false];
  const height = window.innerHeight;
  let offset = 0;
  const stops = nodes.map((n, i) => {
    n.getBoundingClientRect = () => ({
      height,
      top: (i - offset) * height,
      bottom: (i + 1 - offset) * height,
    });
    return observeStage(
      n,
      (v) => {
        active[i] = v;
      },
      () => {},
    );
  });
  const menu = document.createElement("nav");
  menu.className = "mobile-navigation";
  t.after(() => {
    menu.remove();
    stops.forEach((stop) => stop());
  });
  async function move(fraction, expected) {
    offset = fraction;
    window.dispatchEvent(new window.Event("scroll"));
    await frame();
    assert.deepEqual(active, expected);
  }
  await move(0, [true, false]);
  await move(0.52, [false, false]);
  await move(0.56, [false, true]);
  document.body.append(menu);
  await move(1, [false, false]);
  menu.remove();
  await move(1, [false, true]);
  stops.forEach((stop) => stop());
  active.fill(false);
  await move(0, [false, false]);
});

test("离开路由后返回的异步画布立即释放，既不绘制也不保留循环", async () => {
  let resolve,
    draws = 0,
    disposals = 0;
  const pending = new Promise((r) => {
    resolve = r;
  });
  const { root, unmount } = mountDOM(() =>
    XuScene({ label: "异步", load: () => pending }),
  );
  const box = root.querySelector(".xu-scene");
  const height = window.innerHeight;
  box.getBoundingClientRect = () => ({
    height,
    width: 400,
    top: 0,
    bottom: height,
  });
  window.dispatchEvent(new window.Event("scroll"));
  await frame();
  await nextTick();
  unmount();
  resolve({
    draw() {
      draws++;
    },
    dispose() {
      disposals++;
    },
  });
  await nextTick();
  await frame();
  assert.equal(draws, 0);
  assert.equal(disposals, 1);
});
