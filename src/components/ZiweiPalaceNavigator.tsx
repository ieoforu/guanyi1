import { selectValue, derived, makeEmitter } from "../state";
import { sx } from "./ZiweiPalaceNavigator.stylex";
import { For, Show, merge } from "solid-js";

import "./ZiweiPalaceNavigator.css";
export default function ZiweiPalaceNavigator(incoming: any = {}) {
  const props = merge({ full: false }, incoming);
  const emit = makeEmitter(props);
  const selected = derived(() =>
    props.model?.rows?.find((r) => r.branchIndex === props.selectedBranch),
  );
  function select(event) {
    const value = event.target.value;
    if (value === "") return;
    const row = props.model?.rows?.find((r) => r.branchIndex === Number(value));
    if (row?.status === "ready") emit("select-palace", row);
  }
  function read(event) {
    if (selected.value?.status === "ready")
      emit("read-palace", {
        row: selected.value,
        returnElement: event.currentTarget,
      });
  }

  return (
    <>
      <section
        data-s-ziweipalacenavigator=""
        aria-label="主盘宫位选择与细读"
        class={"zpn " + sx.zpn}
      >
        <Show when={props.full}>
          <p data-s-ziweipalacenavigator="" class="zpn-hint">
            {
              "全星曜盘较宽时，可左右滑动查看其余宫位；也可用这里的宫位选择定位。"
            }
          </p>
        </Show>
        <label data-s-ziweipalacenavigator="">
          {"选择主盘宫位"}
          <select
            data-s-ziweipalacenavigator=""
            ref={selectValue(() => props.selectedBranch ?? "")}
            onChange={select}
          >
            <option data-s-ziweipalacenavigator="" value="" disabled={true}>
              {"请选择宫位"}
            </option>
            <For each={props.model?.rows || []}>
              {(r) => (
                <option
                  data-s-ziweipalacenavigator=""
                  value={r.branchIndex}
                  disabled={r.status !== "ready"}
                >
                  {r.label}
                  {r.status === "held" ? " · 待核" : ""}
                </option>
              )}
            </For>
          </select>
        </label>
        <Show when={selected.value}>
          <p
            data-s-ziweipalacenavigator=""
            id="zp-navigator-selection"
            class="zpn-selected"
          >
            <strong data-s-ziweipalacenavigator="">
              {selected.value.context}
              {"（"}
              {selected.value.ganzhi}
              {"）"}
            </strong>
            <span data-s-ziweipalacenavigator="">
              {"本命主星："}
              {selected.value.stars}
            </span>
          </p>
        </Show>
        <Show when={props.model?.note}>
          <p data-s-ziweipalacenavigator="" role="status">
            {props.model.note}
          </p>
        </Show>
        <div
          data-s-ziweipalacenavigator=""
          class={"zpn-actions " + sx.zpnActions}
        >
          <button
            data-s-ziweipalacenavigator=""
            type="button"
            disabled={selected.value?.status !== "ready"}
            aria-describedby="zp-navigator-selection"
            onClick={read}
          >
            {"查看所选宫细读"}
          </button>
          <button
            data-s-ziweipalacenavigator=""
            type="button"
            disabled={selected.value?.status !== "ready"}
            aria-describedby="zp-navigator-selection"
            onClick={() => {
              emit("locate-palace", selected.value);
            }}
          >
            {"在盘面定位所选宫"}
          </button>
        </div>
        <p data-s-ziweipalacenavigator="" class="zpn-note">
          {"宫位选择保留当前盘面层次；细读中的星曜与基础象意仍按本命原位展开。"}
        </p>
      </section>
    </>
  );
}
