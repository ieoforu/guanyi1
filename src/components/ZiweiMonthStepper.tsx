import { sx } from "./ZiweiMonthStepper.stylex";
import { Group } from "../ui";
import { Show, merge } from "solid-js";
import { cell, derived, observe, onCleanup, makeEmitter } from "../state";
import {
  buildZiweiMonthNavigation,
  locateZiweiMonthNavigation,
} from "../ziweiMonthNavigation.js";
import "./ZiweiMonthStepper.css";
export default function ZiweiMonthStepper(incoming: any = {}) {
  const props = merge({ label: "相邻流月切换" }, incoming);
  const emit = makeEmitter(props);
  const result = cell(null),
    owner = cell(null),
    busy = cell(false),
    error = cell(""),
    progress = cell("");
  let token = 0,
    active = true;
  const position = derived(() =>
    owner.value?.candidate === props.candidate &&
    owner.value?.timeIndex === props.timeIndex
      ? locateZiweiMonthNavigation(result.value, props.date)
      : null,
  );
  function cancel() {
    token++;
    busy.value = false;
    progress.value = "";
  }
  observe(
    () => [props.candidate, props.timeIndex],
    () => {
      cancel();
      result.value = null;
      owner.value = null;
      error.value = "";
    },
    {
      flush: "sync",
    },
  );
  observe(
    () => props.date,
    () => {
      cancel();
      error.value = "";
    },
    {
      flush: "sync",
    },
  );
  onCleanup(() => {
    active = false;
    cancel();
  });
  async function load() {
    if (!active) return;
    const current = ++token;
    busy.value = true;
    error.value = "";
    progress.value = "";
    const candidate = props.candidate,
      date = props.date,
      timeIndex = props.timeIndex,
      live = () =>
        active &&
        current === token &&
        props.candidate === candidate &&
        props.date === date &&
        props.timeIndex === timeIndex;
    try {
      const r = await buildZiweiMonthNavigation(candidate, date, timeIndex, {
        shouldCancel: () => !live(),
        onProgress: (p) => {
          if (live())
            progress.value = `${p.year}年 · 已核对${p.done}／${p.total}个候选边界`;
        },
      });
      if (live() && r.status === "ready") {
        owner.value = {
          candidate,
          timeIndex,
        };
        result.value = r;
      }
    } catch (e) {
      if (live()) error.value = e.message;
    } finally {
      if (live()) {
        busy.value = false;
        progress.value = "";
      }
    }
  }
  function select(row) {
    const p = position.value;
    if (
      active &&
      !busy.value &&
      row &&
      p &&
      (row === p.previous || row === p.next)
    )
      emit("select-date", {
        date: row.start,
        scope: "monthly",
      });
  }

  return (
    <>
      <div
        data-s-ziweimonthstepper=""
        role="group"
        aria-label={props.label}
        class="zms"
      >
        <h4 data-s-ziweimonthstepper="">{"逐段查看流月"}</h4>
        <p data-s-ziweimonthstepper="">
          {
            "按本候选所选运限口径核对实际月段，切换到相邻段首日并保留查询时辰。这里浏览软件流月，日期段不表示事件窗口。"
          }
        </p>
        <Show when={position.value}>
          <Group>
            <p data-s-ziweimonthstepper="">
              {position.value.current.start}
              {" 至 "}
              {position.value.current.end}
              {" · "}
              {position.value.current.label}
              {" · "}
              {position.value.current.ganzhi}
              {"月 · 月命入本命"}
              {position.value.current.monthPalace}
            </p>
            <div
              data-s-ziweimonthstepper=""
              class={"zms-actions " + sx.zmsActions}
            >
              <button
                data-s-ziweimonthstepper=""
                type="button"
                disabled={!position.value.previous || busy.value}
                onClick={() => {
                  select(position.value.previous);
                }}
              >
                {"上一流月段"}
              </button>
              <button
                data-s-ziweimonthstepper=""
                type="button"
                disabled={!position.value.next || busy.value}
                onClick={() => {
                  select(position.value.next);
                }}
              >
                {"下一流月段"}
              </button>
            </div>
            <Show when={!position.value.previous || !position.value.next}>
              <p data-s-ziweimonthstepper="">
                {"已到本次核对范围边缘，可重新展开当前日期附近的流月。"}
              </p>
            </Show>
            <details data-s-ziweimonthstepper="">
              <summary data-s-ziweimonthstepper="">
                {"切换依据与日期范围"}
              </summary>
              <p data-s-ziweimonthstepper="">{result.value.note}</p>
              <p data-s-ziweimonthstepper="">
                {"本次仅核对"}
                {result.value.rows[0].start}
                {"至"}
                {result.value.rows.at(-1).end}
                {"，边缘日期可能截断同一流月；不将截断处当作月界。"}
              </p>
            </details>
          </Group>
        </Show>
        <button
          data-s-ziweimonthstepper=""
          type="button"
          disabled={busy.value}
          onClick={load}
        >
          {busy.value
            ? "正在核对月界…"
            : position.value
              ? "重算附近流月"
              : "展开相邻流月切换"}
        </button>
        <Show when={busy.value}>
          <button data-s-ziweimonthstepper="" type="button" onClick={cancel}>
            {"取消月界核对"}
          </button>
        </Show>
        <Show when={busy.value}>
          <p data-s-ziweimonthstepper="" role="status">
            {progress.value || "正在准备本次流月边界核对…"}
          </p>
        </Show>
        <Show when={error.value}>
          <p data-s-ziweimonthstepper="" role="alert">
            {error.value}
          </p>
        </Show>
      </div>
    </>
  );
}
