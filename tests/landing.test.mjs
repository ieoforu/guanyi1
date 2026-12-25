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
