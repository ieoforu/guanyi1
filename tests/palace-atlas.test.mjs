import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { GRID, PALACES } from "../src/qimen.js";
const { default: PalaceAtlas } =
  await import("../src/components/PalaceAtlas.tsx");

test("洛书点数与奇门实盘的宫位、五行一致，切图保持所选宫和对宫", async (t) => {
  let visits = 0;
  const { root, unmount } = mountDOM(() =>
    PalaceAtlas({ onQimen: () => visits++ }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const cells = [...root.querySelectorAll(".pa-cell")];
  const selected = () => root.querySelector(".pa-cell[aria-pressed=true]");
  const other = () => root.querySelector(".pa-cell[data-opposite=true]");
  const [board, dots] = root.querySelectorAll(".pa-modes button");
  const [pair, enter] = root.querySelectorAll(".pa-actions button");
  assert.equal(cells.length, 9);
  assert.equal(selected(), cells[1]);
  for (const [i, n] of GRID.entries()) {
    const data = PALACES[n];
    assert.equal(
      cells[i].getAttribute("aria-label"),
      data.name + "宫，" + data.direction + "，属" + data.element,
    );
    cells[i].click();
    await nextTick();
    assert.equal(selected(), cells[i]);
    assert.equal(other(), n === 5 ? null : cells[8 - i]);
    dots.click();
    await nextTick();
    assert.equal(selected(), cells[i]);
    assert.equal(selected().querySelectorAll(".pa-dots circle").length, n);
    assert.equal(dots.getAttribute("aria-pressed"), "true");
    assert.match(
      root.querySelector(".pa-meta").textContent,
      n % 2 ? /奇数为阳/ : /偶数为阴/,
    );
    pair.click();
    await nextTick();
    assert.equal(selected(), n === 5 ? cells[1] : cells[8 - i]);
    board.click();
    await nextTick();
  }
  cells[4].focus();
  cells[4].dispatchEvent(
    new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
  );
  await nextTick();
  assert.equal(document.activeElement, cells[5]);
  assert.equal(selected(), cells[5]);
  assert.equal(other(), cells[3]);
  assert.equal(visits, 0);
  enter.click();
  assert.equal(visits, 1);
});
