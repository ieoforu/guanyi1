import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as yieldTask } from "node:timers/promises";
import { mountDOM, nextTick } from "./solid-harness.mjs";

const { asyncPage } = await import("../src/ui.tsx");

test("懒加载失败后可在原页面重试，同一页面再次打开复用模块", async (t) => {
  let loads = 0;
  const Page = asyncPage(async () => {
    if (++loads === 1) throw new Error("chunk unavailable");
    return { default: (props) => props.message };
  });
  const first = mountDOM(() => Page({ message: "已恢复" }));
  t.after(first.unmount);
  await yieldTask();
  await nextTick();
  const retry = first.root.querySelector("[role=alert] button");
  assert.ok(retry);
  retry.click();
  await yieldTask();
  await nextTick();
  assert.equal(first.root.textContent, "已恢复");
  const second = mountDOM(() => Page({ message: "另一页" }));
  t.after(second.unmount);
  assert.equal(second.root.textContent, "另一页");
  assert.equal(loads, 2);
});

test("离开页面后，延迟到达的模块不会挂载组件", async () => {
  const { promise, resolve } = Promise.withResolvers();
  let started = 0;
  const Page = asyncPage(
    () => promise,
    () => "正在载入",
  );
  const { unmount } = mountDOM(() => Page({}));
  unmount();
  resolve({
    default: () => {
      started++;
      return "过期";
    },
  });
  await yieldTask();
  await nextTick();
  assert.equal(started, 0);
});
