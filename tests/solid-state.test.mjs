import assert from "node:assert/strict";
import test from "node:test";
import "./solid-harness.mjs";

const { createEffect, createRoot, createSignal, flush } =
  await import("solid-js");
const { cell, derived, mutable, observe } = await import("../src/state.ts");
const { selectValue } = await import("../src/dom.ts");

test("按需生成解盘，事件中的模型在首次渲染和批量更新后保持同一引用", (t) => {
  let calls = 0;
  const rendered = [];
  const { date, model } = createRoot((dispose) => {
    t.after(dispose);
    const date = cell(1);
    const model = derived(() => {
      calls++;
      return { date: date.value };
    });
    assert.equal(calls, 0);
    const initial = model.value;
    flush();
    assert.equal(model.value, initial);
    createEffect(
      () => model.value,
      (row) => {
        rendered.push(row);
      },
    );
    flush();
    assert.equal(rendered[0], initial);
    assert.equal(calls, 1);
    return { date, model };
  });
  date.value = 2;
  date.value = 3;
  const next = model.value;
  assert.equal(next.date, 3);
  assert.equal(rendered.length, 1);
  flush();
  assert.equal(rendered.length, 2);
  assert.equal(rendered[1], next);
  assert.equal(model.value, next);
});

test("只在事件中读取的派生值也跟踪 Solid 原生信号", (t) => {
  const { result, setValue } = createRoot((dispose) => {
    t.after(dispose);
    const [value, setValue] = createSignal(2);
    return { result: derived(() => value() * 2), setValue };
  });
  assert.equal(result.value, 4);
  setValue(3);
  flush();
  assert.equal(result.value, 6);
  setValue(4);
  flush();
  assert.equal(result.value, 8);
});

test("同步监听在同一事件内切换依赖并在卸载后停止", () => {
  const values = [];
  const { active, left, right, dispose } = createRoot((dispose) => {
    const active = cell(true),
      left = cell(1),
      right = cell(2);
    const selected = derived(() => (active.value ? left.value : right.value));
    observe(selected, (current, previous) => values.push([current, previous]), {
      flush: "sync",
    });
    return { active, left, right, dispose };
  });
  active.value = false;
  left.value = 3;
  right.value = 4;
  assert.deepEqual(values, [
    [2, 1],
    [4, 2],
  ]);
  flush();
  dispose();
  right.value = 5;
  flush();
  assert.deepEqual(values, [
    [2, 1],
    [4, 2],
  ]);
});

test("缩短数组时，已删除的索引和键列表立即失效", (t) => {
  const { rows, second, keys } = createRoot((dispose) => {
    t.after(dispose);
    const rows = mutable(["a", "b"]);
    return {
      rows,
      second: derived(() => rows[1]),
      keys: derived(() => Object.keys(rows)),
    };
  });
  assert.equal(second.value, "b");
  assert.deepEqual(keys.value, ["0", "1"]);
  rows.length = 1;
  assert.equal(second.value, undefined);
  assert.deepEqual(keys.value, ["0"]);
});

test("分别更新原生信号和表单值时，混合依赖的模型都会刷新", (t) => {
  const { model, input, update } = createRoot((dispose) => {
    t.after(dispose);
    const [a, update] = createSignal(1),
      input = cell(2);
    return {
      model: derived(() => ({ sum: a() + input.value })),
      input,
      update,
    };
  });
  assert.equal(model.value.sum, 3);
  update(2);
  flush();
  assert.equal(model.value.sum, 4);
  input.value = 4;
  const changed = model.value;
  assert.equal(changed.sum, 6);
  flush();
  assert.equal(model.value, changed);
  update(3);
  flush();
  assert.equal(model.value.sum, 7);
});

test("选项异步插入、重建和重新排序后保持当前选择", async (t) => {
  const select = document.createElement("select");
  const choose = createRoot((dispose) => {
    t.after(dispose);
    const [selected, choose] = createSignal("b");
    selectValue(selected)(select);
    return choose;
  });
  flush();
  async function options(codes) {
    select.replaceChildren(
      ...[...codes].map((code) => {
        const option = document.createElement("option");
        option.value = option.textContent = code;
        return option;
      }),
    );
    await new Promise((resolve) => setImmediate(resolve));
  }
  await options("abc");
  assert.equal(select.value, "b");
  await options("cab");
  assert.equal(select.value, "b");
  await options("ac");
  assert.equal(select.value, "");
  await options("acb");
  assert.equal(select.value, "b");
  choose("c");
  flush();
  assert.equal(select.value, "c");
});

test("同一事件先更新资料再首次查星，刷新时不替换已选行", (t) => {
  const { candidate, lookup } = createRoot((dispose) => {
    t.after(dispose);
    const name = cell("a");
    const candidate = derived(() => ({ name: name.value }));
    const lookup = derived(() => ({ row: { name: candidate.value.name } }));
    return { candidate: name, lookup };
  });
  candidate.value = "b";
  const selected = lookup.value.row;
  assert.equal(selected.name, "b");
  flush();
  assert.equal(lookup.value.row, selected);
});
