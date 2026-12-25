import { sx } from "./ZiweiObservationWindow.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import {
  cell,
  derived,
  observe,
  onCleanup,
  classes,
  makeEmitter,
} from "../state";
import {
  observationRequest,
  traceObservationWindow,
} from "../ziweiObservationWindow.js";
import { ZIWEI_QUERY_HOURS } from "../ziweiQueryNavigation.js";
import "./ZiweiObservationWindow.css";
export default function ZiweiObservationWindow(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const request = derived(() => observationRequest(props));
  const reading = cell(null),
    busy = cell(false),
    progress = cell(""),
    problem = cell("");
  let revision = 0;
  function stop() {
    revision++;
    busy.value = false;
    reading.value = null;
    problem.value = "";
    progress.value = "";
  }
  observe(
    [
      () => props.candidate,
      () => props.interpretation,
      () => props.timeIndex,
      () => props.topicId,
      () => JSON.stringify(request.value),
    ],
    stop,
    {
      flush: "sync",
    },
  );
  onCleanup(stop);
  async function compare() {
    stop();
    busy.value = true;
    const key = revision;
    try {
      const result = await traceObservationWindow(
        {
          ...props,
        },
        {
          cancelled: () => key !== revision,
          progress: (t) => {
            if (revision === key) progress.value = t;
          },
        },
      );
      if (revision !== key) return;
      if (result.status === "ready") reading.value = result;
      else if (result.status !== "cancelled") problem.value = result.reason;
    } catch (e) {
      if (revision === key)
        problem.value = e.message || "无法核实整段，请重新排盘。";
    } finally {
      if (revision === key) busy.value = false;
    }
  }
  function go(row) {
    if (
      !reading.value?.segments.includes(row) ||
      request.value.status !== "ready"
    )
      return;
    emit("select-date", {
      date: row.from,
      scope: "monthly",
    });
  }
  const within = (row) => props.date >= row.from && props.date <= row.to;
  const print = (band) =>
    band.direct.map((r) => r.star + "化" + r.kind).join("、") || "未直接落入";

  return (
    <>
      <Show when={props.guide.plan.canTime}>
        <section
          data-s-ziweiobservationwindow=""
          aria-label="应期分段"
          class={"observation " + sx.observation}
        >
          <h5 data-s-ziweiobservationwindow="">
            {"应期分段 · "}
            {props.guide.focus.name}
          </h5>
          <Show
            when={request.value.status !== "ready"}
            fallback={
              <Group>
                <p data-s-ziweiobservationwindow="">
                  {request.value.from}
                  {" 至 "}
                  {request.value.to}
                  {" · "}
                  {ZIWEI_QUERY_HOURS[props.timeIndex]}
                  {" · "}
                  {request.value.source}
                </p>
                <p data-s-ziweiobservationwindow="" class="muted">
                  {
                    "大限看阶段背景，流年看当年，流月看细节。逐段比较承化星的本命原位，保留没有直接联系的时段。分界日期只表示运限变化。"
                  }
                </p>
                <Show when={!reading.value && !busy.value}>
                  <button
                    data-s-ziweiobservationwindow=""
                    type="button"
                    onClick={compare}
                  >
                    {"比较整段 "}
                    {request.value.days}
                    {" 天"}
                  </button>
                </Show>
                <Show when={busy.value || reading.value}>
                  <button
                    data-s-ziweiobservationwindow=""
                    type="button"
                    onClick={stop}
                  >
                    {busy.value ? "取消计算" : "收起分段"}
                  </button>
                </Show>
                <Show when={busy.value}>
                  <span data-s-ziweiobservationwindow="" role="status">
                    {"　"}
                    {progress.value}
                  </span>
                </Show>
                <Show when={problem.value}>
                  <p data-s-ziweiobservationwindow="" role="alert">
                    {problem.value}
                  </p>
                </Show>
                <Show when={reading.value}>
                  <div data-s-ziweiobservationwindow="" class="segments">
                    <p data-s-ziweiobservationwindow="">
                      {"共 "}
                      {reading.value.segments.length}
                      {" 段 · 生年四化在本命"}
                      {reading.value.anchor}
                      <span data-s-ziweiobservationwindow="">
                        {"　"}
                        {print(reading.value.segments[0].bands[0])}
                      </span>
                    </p>
                    <For each={reading.value.segments}>
                      {(row) => (
                        <details
                          data-s-ziweiobservationwindow=""
                          open={within(row)}
                          class={classes({
                            current: within(row),
                          })}
                        >
                          <summary data-s-ziweiobservationwindow="">
                            <span data-s-ziweiobservationwindow="">
                              {row.from}
                              {" 至 "}
                              {row.to}
                            </span>
                            <small data-s-ziweiobservationwindow="">
                              {row.summary}
                              {within(row) ? " · 当前" : ""}
                            </small>
                          </summary>
                          <p data-s-ziweiobservationwindow="" class="muted">
                            {row.label}
                            {" · "}
                            {row.caption}
                            {"。"}
                            {row.mixed
                              ? "分别核对实际进展和付出的代价，不能直接断作成败。"
                              : ""}
                          </p>
                          <div
                            data-s-ziweiobservationwindow=""
                            class={"bands " + sx.bands}
                          >
                            <For each={row.bands.slice(1)}>
                              {(band) => (
                                <div data-s-ziweiobservationwindow="">
                                  <small data-s-ziweiobservationwindow="">
                                    {band.name}
                                    {" · "}
                                    {band.ganzhi}
                                  </small>
                                  <b data-s-ziweiobservationwindow="">
                                    {print(band)}
                                  </b>
                                  <Show when={band.moving.length}>
                                    <span data-s-ziweiobservationwindow="">
                                      {band.name}
                                      {reading.value.anchor}
                                      {"另见"}
                                      {band.moving.join("、")}
                                    </span>
                                  </Show>
                                </div>
                              )}
                            </For>
                          </div>
                          <Show when={row.repeated.length}>
                            <p data-s-ziweiobservationwindow="" class="muted">
                              {row.repeated.join("、")}
                              {"跨层重复，仍属同一星位。"}
                            </p>
                          </Show>
                          <button
                            data-s-ziweiobservationwindow=""
                            type="button"
                            onClick={() => {
                              go(row);
                            }}
                          >
                            {"查看 "}
                            {row.from}
                            {" 流月盘"}
                          </button>
                        </details>
                      )}
                    </For>
                  </div>
                </Show>
              </Group>
            }
          >
            <p data-s-ziweiobservationwindow="" role="status">
              {request.value.reason}
            </p>
          </Show>
        </section>
      </Show>
    </>
  );
}
