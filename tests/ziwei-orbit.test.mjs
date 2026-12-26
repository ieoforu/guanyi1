import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick } from "./solid-harness.mjs";
import { dippers, stars } from "../src/data/dippers.ts";
const { default: Portal } =
  await import("../src/components/ZiweiHomePortal.tsx");
const { default: Workbench } =
  await import("../src/components/ZiweiWorkbench.tsx");

test("南北斗各自成形，四星斗身闭合，斗柄相连。星点在最小画幅仍有独立触摸中心", () => {
  assert.deepEqual(
    stars.slice(0, 7).map((s) => s.name),
    ["天枢", "天璇", "天玑", "天权", "玉衡", "开阳", "摇光"],
  );
  assert.deepEqual(
    stars.slice(7).map((s) => s.name),
    ["斗宿一", "斗宿二", "斗宿三", "斗宿四", "斗宿五", "斗宿六"],
  );
  for (const group of dippers) {
    assert.equal(group.path[0], group.path.at(-1));
    assert.equal(new Set(group.path).size, 4);
    assert(group.path.includes(group.handle[0]));
    const ids = new Set([...group.path, ...group.handle]);
    assert.equal(ids.size, group.group === "north" ? 7 : 6);
    for (const i of ids) assert.equal(stars[i].group, group.group);
  }
  for (const [i, star] of stars.entries()) {
    assert(Math.hypot(star.x - 320, star.y - 320) < 280);
    for (const other of stars.slice(i + 1))
      assert(
        (Math.hypot(star.x - other.x, star.y - other.y) * 287) / 640 >= 26,
      );
  }
});

test("全图、双斗点读、两垣与北极星、逐星循环及排盘入口共用同一幅星图", async (t) => {
  let entries = 0;
  const { root, unmount } = mountDOM(() =>
    Portal({ onEnter: () => entries++ }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const pins = [...root.querySelectorAll(".dipper-pin:not(.polar-pin)")];
  const click = async (el) => {
    el.click();
    await nextTick();
  };
  const both = () => {
    assert.equal(root.querySelectorAll(".dipper-star.north").length, 7);
    assert.equal(root.querySelectorAll(".dipper-star.south").length, 6);
    assert.deepEqual(
      [...root.querySelectorAll(".pole-wall")].map(
        (w) => w.querySelectorAll("circle").length,
      ),
      [8, 7],
    );
  };
  both();
  assert.equal(pins.length, 13);
  const heading = () => root.querySelector(".twin-caption h3").textContent;
  const legend = root.querySelectorAll(".twins-legend button");
  await click(legend[2]);
  assert.match(heading(), /斗宿一/);
  await click(legend[1]);
  assert.match(heading(), /天枢/);
  for (const [i, pin] of pins.entries()) {
    await click(pin);
    both();
    assert.equal(
      root.querySelectorAll(".dipper-pin[aria-pressed=true]").length,
      1,
    );
    assert.equal(pin.getAttribute("aria-pressed"), "true");
    assert(heading().includes(stars[i].name));
    assert(heading().includes(stars[i].bayer));
  }
  await click(root.querySelector(".twins-actions button"));
  assert.match(heading(), /天枢/);
  await click(root.querySelector(".polar-pin"));
  assert.match(heading(), /北极星/);
  await click(legend[0]);
  assert.match(heading(), /南北两斗/);
  await click(root.querySelector(".twins-actions button:last-child"));
  assert.equal(entries, 1);
});

test("展开星图与关闭时保留排盘输入，不在本机新增出生资料", async (t) => {
  const { root, unmount } = mountDOM(() => Workbench({}));
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const date = root.querySelector(".zp-form input[type=date]");
  date.value = "1997-01-02";
  date.dispatchEvent(new window.Event("input", { bubbles: true }));
  root.querySelector(".zw-sky button").click();
  await nextTick();
  assert.equal(root.querySelectorAll("dialog[open] .dipper-star").length, 13);
  const ids = Array.from(
    root.querySelectorAll(".dipper-sky [id]"),
    (el) => el.id,
  );
  assert.equal(new Set(ids).size, ids.length);
  root.querySelector(".zw-starmap-close").click();
  await nextTick();
  assert.equal(root.querySelector("dialog").open, false);
  assert.equal(date.value, "1997-01-02");
  assert.equal(localStorage.getItem("guanyi.ziwei.history.v1"), null);
});
