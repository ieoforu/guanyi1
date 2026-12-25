import { selectValue, derived, makeEmitter } from "../state";
import { sx } from "./ZiweiSynthesisComparisonResults.stylex";
import { For, Show, merge } from "solid-js";

import {
  filterZiweiSynthesisRows,
  ZIWEI_SYNTHESIS_METHOD_FILTERS,
  ZIWEI_SYNTHESIS_STATE_FILTERS,
} from "../ziweiSynthesisFilters.js";
import ZiweiSynthesisComparisonRow from "./ZiweiSynthesisComparisonRow.tsx";
import "./ZiweiSynthesisComparisonResults.css";
export default function ZiweiSynthesisComparisonResults(incoming: any = {}) {
  const props = merge({ method: "all", state: "all" }, incoming);
  const emit = makeEmitter(props);
  const view = derived(() =>
    filterZiweiSynthesisRows(props.result, {
      method: props.method,
      state: props.state,
    }),
  );
  const status = (row) =>
    row.status === "held"
      ? row.hasDifferences
        ? "部分待核，已核依据有差异"
        : "资料待核"
      : row.status === "same"
        ? "所列条件与依据一致"
        : "条件或依据存在差异";
  const stepRows = (step) =>
    view.value.rows.filter((row) => step.rowIds.includes(row.id));
  const remainingRows = derived(() =>
    view.value.rows.filter(
      (row) =>
        !props.result.argumentSteps.some((step) =>
          step.rowIds.includes(row.id),
        ),
    ),
  );
  function clearFilters() {
    emit("update:method", "all");
    emit("update:state", "all");
  }

  return (
    <>
      <div
        data-s-ziweisynthesiscomparisonresults=""
        class={"zss-results " + sx.zssResults}
      >
        <p data-s-ziweisynthesiscomparisonresults="">
          {"按论证步骤核对下列范围；各条条件、原位与来源仍分别展开。"}
        </p>
        <div
          data-s-ziweisynthesiscomparisonresults=""
          role="group"
          aria-label="综合比较筛选"
          class={"zss-filters " + sx.zssFilters}
        >
          <label data-s-ziweisynthesiscomparisonresults="">
            {"资料视图"}
            <select
              data-s-ziweisynthesiscomparisonresults=""
              aria-label="综合比较资料视图"
              ref={selectValue(() => view.value.method)}
              onChange={($event) => {
                emit("update:method", $event.target.value);
              }}
            >
              <For each={ZIWEI_SYNTHESIS_METHOD_FILTERS}>
                {(f) => (
                  <option
                    data-s-ziweisynthesiscomparisonresults=""
                    value={f.id}
                  >
                    {f.label}
                  </option>
                )}
              </For>
            </select>
          </label>
          <label data-s-ziweisynthesiscomparisonresults="">
            {"条目状态"}
            <select
              data-s-ziweisynthesiscomparisonresults=""
              aria-label="综合比较条目状态"
              ref={selectValue(() => view.value.state)}
              onChange={($event) => {
                emit("update:state", $event.target.value);
              }}
            >
              <For each={ZIWEI_SYNTHESIS_STATE_FILTERS}>
                {(f) => (
                  <option
                    data-s-ziweisynthesiscomparisonresults=""
                    value={f.id}
                  >
                    {f.label}
                  </option>
                )}
              </For>
            </select>
          </label>
          <button
            data-s-ziweisynthesiscomparisonresults=""
            type="button"
            disabled={view.value.method === "all" && view.value.state === "all"}
            onClick={clearFilters}
          >
            {"显示全部比较条目"}
          </button>
        </div>
        <p data-s-ziweisynthesiscomparisonresults="" role="status">
          {"当前显示 "}
          {view.value.shown}
          {" / "}
          {view.value.total}
          {
            " 条阅读。筛选只改变显示；每步状态仍按完整比较保留，不代表筛选后的条目已构成完整论证。"
          }
        </p>
        <Show when={!view.value.shown}>
          <p data-s-ziweisynthesiscomparisonresults="">
            {
              "当前筛选没有条目，可切换条件或显示全部；这不表示没有待核事项或候选间没有差异。"
            }
          </p>
        </Show>
        <For each={props.result.argumentSteps}>
          {(step) => (
            <details
              data-s-ziweisynthesiscomparisonresults=""
              aria-label={step.title + "的候选敏感性"}
            >
              <summary data-s-ziweisynthesiscomparisonresults="">
                {step.title}
                {" · "}
                {status(step)}
              </summary>
              <p data-s-ziweisynthesiscomparisonresults="">{step.summary}</p>
              <Show when={!stepRows(step).length}>
                <p data-s-ziweisynthesiscomparisonresults="">
                  {"当前筛选没有本步条目；上方状态仍来自完整比较。"}
                </p>
              </Show>
              <For each={stepRows(step)}>
                {(row) => <ZiweiSynthesisComparisonRow row={row} />}
              </For>
              <p data-s-ziweisynthesiscomparisonresults="">{step.boundary}</p>
            </details>
          )}
        </For>
        <Show when={remainingRows.value.length}>
          <details data-s-ziweisynthesiscomparisonresults="">
            <summary data-s-ziweisynthesiscomparisonresults="">
              {"其余已登记阅读的候选对照"}
            </summary>
            <For each={remainingRows.value}>
              {(row) => <ZiweiSynthesisComparisonRow row={row} />}
            </For>
          </details>
        </Show>
        <p data-s-ziweisynthesiscomparisonresults="">{props.result.boundary}</p>
      </div>
    </>
  );
}
