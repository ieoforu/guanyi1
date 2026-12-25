import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiEventPath.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { eventsFor, eventReading, reconcileEvent } from "../ziweiEventPath.js";
import "./ZiweiEventPath.css";
export default function ZiweiEventPath(incoming: any = {}) {
  const props = incoming;
  const options = derived(() => eventsFor(props.topic.id));
  const choice = cell(""),
    basis = cell(false),
    material = cell(""),
    comparison = cell("");
  const selected = derived(() => props.guide.event?.id || choice.value);
  const detail = derived(() =>
    eventReading({
      chart: props.candidate.chart,
      topic: props.topic,
      id: selected.value,
      interpretation: props.interpretation,
    }),
  );
  const result = derived(
    () =>
      detail.value &&
      reconcileEvent(detail.value, {
        basis: basis.value,
        material: material.value,
        comparison: comparison.value,
      }),
  );
  const editable = derived(
    () =>
      !props.guide.event &&
      !props.interpretation?.text &&
      !props.guide.boundary,
  );
  function clear() {
    basis.value = false;
    material.value = "";
    comparison.value = "";
  }
  observe(
    [
      () => props.candidate,
      () => props.topic.id,
      () => props.interpretation,
      () => props.date,
      () => props.timeIndex,
    ],
    () => {
      choice.value = "";
      clear();
    },
    {
      flush: "sync",
    },
  );
  observe(selected, clear, {
    flush: "sync",
  });
  observe(
    basis,
    () => {
      material.value = "";
      comparison.value = "";
    },
    {
      flush: "sync",
    },
  );
  observe(
    material,
    () => {
      comparison.value = "";
    },
    {
      flush: "sync",
    },
  );

  return (
    <>
      <Show
        when={options.value.length && (editable.value || props.guide.event)}
      >
        <section
          data-s-ziweieventpath=""
          aria-label="现实事件核对"
          class={"path " + sx.path}
        >
          <header data-s-ziweieventpath="">
            <h5 data-s-ziweieventpath="">
              {detail.value
                ? (detail.value.stage || detail.value.name) + " · 现实核对"
                : "核对一件具体的事"}
            </h5>
            <Show when={editable.value}>
              <label data-s-ziweieventpath="">
                {"选择事件 "}
                <select
                  data-s-ziweieventpath=""
                  ref={selectValue(() => choice.value)}
                  aria-label="选择核对事件"
                  onChange={($event) => {
                    choice.value = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweieventpath="" value="">
                    {"查看核对清单"}
                  </option>
                  <For each={options.value}>
                    {(e) => (
                      <option data-s-ziweieventpath="" value={e.id}>
                        {e.name}
                      </option>
                    )}
                  </For>
                </select>
              </label>
            </Show>
          </header>
          <Show when={detail.value}>
            <Group>
              <p data-s-ziweieventpath="" class="note">
                {"宫位关系以本命"}
                {detail.value.anchor}
                {"为起点。下面两宫补充事件背景，不改变运限的主宫。"}
              </p>
              <For each={[detail.value.main, detail.value.related]}>
                {(room) => (
                  <p data-s-ziweieventpath="">
                    <b data-s-ziweieventpath="">
                      {room.name}
                      {" · "}
                      {room.subject}
                    </b>
                    {"　"}
                    {room.role}
                    {"，"}
                    {room.stars}
                    <Show when={room.marks.length}>
                      <span data-s-ziweieventpath="">
                        {"，"}
                        {room.marks.join("、")}
                      </span>
                    </Show>
                  </p>
                )}
              </For>
              <dl data-s-ziweieventpath="">
                <dt data-s-ziweieventpath="">{"先固定"}</dt>
                <dd data-s-ziweieventpath="">{detail.value.basis}</dd>
                <dt data-s-ziweieventpath="">{"过程信号"}</dt>
                <dd data-s-ziweieventpath="">{detail.value.signal}</dd>
                <dt data-s-ziweieventpath="">{"结果凭据"}</dt>
                <dd data-s-ziweieventpath="">{detail.value.proof}</dd>
              </dl>
              <Show when={!props.guide.event}>
                <p data-s-ziweieventpath="">{detail.value.counter}</p>
              </Show>
              <details data-s-ziweieventpath="">
                <summary data-s-ziweieventpath="">
                  {"按已知材料逐项核对"}
                </summary>
                <p data-s-ziweieventpath="" class="note">
                  {
                    "只在本页选择材料状态。无需上传凭证或他人信息。过程信号若正是提问的阶段，就以该阶段的材料为准。"
                  }
                </p>
                <label data-s-ziweieventpath="">
                  <input
                    data-s-ziweieventpath=""
                    type="checkbox"
                    checked={basis.value}
                    onChange={($event) => {
                      basis.value = $event.currentTarget.checked;
                    }}
                  />
                  {" 已明确对象、期限和发生标准"}
                </label>
                <Show when={basis.value}>
                  <label data-s-ziweieventpath="">
                    {"目前的材料 "}
                    <select
                      data-s-ziweieventpath=""
                      ref={selectValue(() => material.value)}
                      onChange={($event) => {
                        material.value = $event.currentTarget.value;
                      }}
                    >
                      <option data-s-ziweieventpath="" value="">
                        {"尚无或资料不足"}
                      </option>
                      <option data-s-ziweieventpath="" value="signal">
                        {"只有过程信号"}
                      </option>
                      <option data-s-ziweieventpath="" value="record">
                        {"有对应阶段的记录"}
                      </option>
                    </select>
                  </label>
                </Show>
                <Show when={basis.value && material.value === "record"}>
                  <label data-s-ziweieventpath="">
                    {"与原问题对照 "}
                    <select
                      data-s-ziweieventpath=""
                      ref={selectValue(() => comparison.value)}
                      onChange={($event) => {
                        comparison.value = $event.currentTarget.value;
                      }}
                    >
                      <option data-s-ziweieventpath="" value="">
                        {"尚待确认"}
                      </option>
                      <option data-s-ziweieventpath="" value="same">
                        {"三项都符合"}
                      </option>
                      <option data-s-ziweieventpath="" value="different">
                        {"结果未达标准"}
                      </option>
                      <option data-s-ziweieventpath="" value="outside">
                        {"对象或日期不符"}
                      </option>
                    </select>
                  </label>
                </Show>
                <p data-s-ziweieventpath="" role="status" class="outcome">
                  {result.value.text}
                </p>
              </details>
            </Group>
          </Show>
        </section>
      </Show>
    </>
  );
}
