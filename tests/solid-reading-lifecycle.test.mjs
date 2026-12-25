import test from "node:test";
import assert from "node:assert/strict";
import { mountDOM, nextTick, shallowReactive } from "./solid-harness.mjs";

test("只读分享更换链接或离开页面时终止旧请求，迟到的响应不会覆盖新解读", async (t) => {
  const SharedReading = (await import("../src/components/SharedReading.tsx"))
    .default;
  const pending = [];
  t.mock.method(
    globalThis,
    "fetch",
    (url, options) =>
      new Promise((resolve) => {
        pending.push({
          url,
          options,
          respond(text) {
            resolve({ ok: true, json: async () => ({ text }) });
          },
        });
      }),
  );
  const props = shallowReactive({ token: "first" });
  const view = mountDOM(() => SharedReading(props));
  try {
    props.token = "second";
    await nextTick();
    assert.equal(pending.length, 2);
    assert.equal(pending[0].options.signal.aborted, true);
    const second = pending[1];
    assert.equal(second.url, "/api/share");
    assert.equal(second.options.headers["X-Guanyi-Share"], "second");
    second.respond("新解读");
    await nextTick();
    pending[0].respond("旧解读");
    await nextTick();
    assert.equal(view.root.querySelector("p").textContent, "新解读");
  } finally {
    view.unmount();
  }
  assert.equal(pending[1].options.signal.aborted, true);
});

test("逐年解读切换日期和卸载时取消计算，当前日期可打开对应流年", async (t) => {
  const { default: Reading } =
    await import("../src/components/ZiweiPlainReading.tsx");
  const { buildProfessionalChart, professionalPeriods } =
    await import("../src/ziweiProfessionalChart.js");
  const [candidate] = buildProfessionalChart({
    date: "1990-06-15",
    time: "12:00",
    gender: "男",
    recordBasis: "standard-beijing",
    calculationBasis: "standard-beijing",
    dayBoundary: "midnight",
  }).candidates;
  const dates = [],
    tabs = [];
  const props = shallowReactive({
    candidate,
    date: "2026-06-15",
    query: { periods: professionalPeriods(candidate, "2026-06-15") },
    hour: 0,
    tab: "decadal",
    onDate: (date) => dates.push(date),
    onTab: (tab) => tabs.push(tab),
  });
  const { root, unmount } = mountDOM(() => Reading(props));
  const delayed = t.mock.method(globalThis, "setTimeout"),
    cancel = t.mock.method(globalThis, "clearTimeout");
  const expand = () =>
    Array.from(root.querySelectorAll(".zr-period-link")).find((el) =>
      el.textContent.includes("展开逐年解读"),
    );
  const wasCancelled = (timer) =>
    cancel.mock.calls.some(({ arguments: args }) => args[0] === timer);
  let last;
  try {
    expand().click();
    const first = delayed.mock.calls.at(-1).result;
    props.date = "2027-06-15";
    props.query = { periods: professionalPeriods(candidate, props.date) };
    await nextTick();
    assert.ok(wasCancelled(first));
    assert.equal(expand().disabled, false);
    expand().click();
    await new Promise((resolve) => setTimeout(resolve, 75));
    await nextTick();
    const row = root.querySelector(".zr-link");
    row.click();
    assert.deepEqual(dates, [row.querySelector("small").textContent]);
    assert.deepEqual(tabs, ["yearly"]);
    props.date = "2028-06-15";
    props.query = { periods: professionalPeriods(candidate, props.date) };
    await nextTick();
    expand().click();
    last = delayed.mock.calls.at(-1).result;
  } finally {
    unmount();
  }
  assert.ok(wasCancelled(last));
});

test("跨页账户变更保留另一页的会话标记，退出登录后的旧响应不能恢复身份", async (t) => {
  const {
    account,
    openPanel,
    panel,
    restoreSession,
    setUser,
    syncAccountChange,
  } = await import("../src/privateAccess.js");
  const pending = [];
  t.mock.method(
    globalThis,
    "fetch",
    (_, options) =>
      new Promise((resolve) => {
        pending.push({
          signal: options.signal,
          respond(name) {
            resolve({
              ok: true,
              status: 200,
              json: async () => ({ user: { name } }),
            });
          },
        });
      }),
  );
  try {
    setUser({ user: { name: "原账号" } });
    openPanel();
    await nextTick();
    assert.ok(panel());
    const first = restoreSession();
    const switched = syncAccountChange();
    await nextTick();
    assert.equal(panel(), null);
    assert.equal(account(), null);
    assert.equal(localStorage.getItem("guanyi.session"), "1");
    assert.ok(pending[0].signal.aborted);
    pending[1].respond("新账号");
    pending[0].respond("原账号");
    await Promise.all([first, switched]);
    await nextTick();
    assert.equal(account().user.name, "新账号");
    const last = restoreSession();
    setUser(null);
    pending[2].respond("新账号");
    await last;
    await nextTick();
    assert.equal(account(), null);
    assert.equal(localStorage.getItem("guanyi.session"), null);
  } finally {
    setUser(null);
  }
});
