import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mountDOM, nextTick } from "./solid-harness.mjs";

// The DOM harness has no canvas rendering backend. Exercise the real Solid
// navigation, example controls and access mark without painting the sky.
const sky = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "../three/celestialOpening.js")
      return {
        shortCircuit: true,
        url: "data:text/javascript,export function createOpening(){return {resize(){},draw(){}}}",
      };
    return next(specifier, context);
  },
});
const { default: Landing } = await import("../src/components/Landing.tsx");
sky.deregister();

test("首页三个入口使用站内路由，生活实例可用键盘切换并打开观卦", async (t) => {
  const visits = [];
  const { root, unmount } = mountDOM(() =>
    Landing({
      onNavigate: (page) => visits.push(page),
      onReadExample: () => visits.push("hex/20"),
    }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const paths = [...root.querySelectorAll(".paths a")];
  assert.deepEqual(
    paths.map((a) => a.hash),
    ["#/qimen", "#/ziwei", "#/library"],
  );
  for (const link of paths) link.click();
  assert.deepEqual(visits, ["qimen", "ziwei", "library"]);
  assert.equal(root.querySelector(".wordmark").hash, "#/home");
  assert.ok(root.querySelector('a[href="#/explore"]'));
  const tabs = root.querySelectorAll('[role="tab"]');
  const visible = () => root.querySelector('[role="tabpanel"]:not([hidden])');
  assert.match(visible().textContent, /书面录用通知/);
  tabs[1].click();
  await nextTick();
  assert.match(visible().textContent, /官禄宫/);
  tabs[1].dispatchEvent(
    new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
  );
  await nextTick();
  assert.equal(document.activeElement, tabs[2]);
  assert.equal(tabs[2].getAttribute("aria-selected"), "true");
  assert.equal(visible().id, tabs[2].getAttribute("aria-controls"));
  visible().querySelector("a").click();
  assert.equal(visits.at(-1), "hex/20");
});

test("三件生活实例分别带场景进入问事、命盘与读卦，主入口保持独立", async (t) => {
  const calls = [];
  const { root, unmount } = mountDOM(() =>
    Landing({
      onNavigate: (page) => calls.push(page),
      onExample: (to, subject) => calls.push([to, subject]),
      onReadExample: () => assert.fail("不应走旧的固定卦入口"),
    }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
  });
  const stories = [...root.querySelectorAll(".story-picker button")];
  assert.equal(stories.length, 3);
  for (const [i, subject] of ["job", "rent", "business"].entries()) {
    stories[i].click();
    await nextTick();
    assert.equal(stories[i].getAttribute("aria-pressed"), "true");
    for (const [j, dest] of ["qimen", "ziwei", "library"].entries()) {
      root.querySelectorAll('[role="tab"]')[j].click();
      await nextTick();
      const link = root.querySelector('[role="tabpanel"]:not([hidden]) a');
      if (dest === "library")
        assert.equal(link.hash, "#/hex/" + [20, 56, 13][i]);
      link.click();
      await nextTick();
      assert.deepEqual(calls.at(-1), [dest, subject]);
    }
  }
  root.querySelector(".paths a").click();
  assert.equal(calls.at(-1), "qimen");
});
