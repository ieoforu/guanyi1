import { Show } from "solid-js";
import { cell, observe, onCleanup } from "../state";
import { compareZiweiSynthesis } from "../ziweiSynthesisSensitivity.js";
import ZiweiSynthesisComparisonResults from "./ZiweiSynthesisComparisonResults.tsx";
import ZiweiComparisonContext from "./ZiweiComparisonContext.tsx";
import { buildZiweiComparisonContext } from "../ziweiComparisonContext.js";
import "./ZiweiSynthesisSensitivity.css";
export default function ZiweiSynthesisSensitivity(incoming: any = {}) {
  const props = incoming;
  const result = cell(null),
    busy = cell(false),
    progress = cell(""),
    error = cell(""),
    comparisonContext = cell(null);
  let token = 0;
  const methodFilter = cell("all"),
    stateFilter = cell("all");
  function reset() {
    token++;
    busy.value = false;
    progress.value = "";
    result.value = null;
    comparisonContext.value = null;
    error.value = "";
    methodFilter.value = "all";
    stateFilter.value = "all";
  }
  observe(
    () => [props.packet, props.topicId, props.date, props.timeIndex],
    reset,
  );
  onCleanup(reset);
  async function compare() {
    const current = ++token;
    busy.value = true;
    result.value = null;
    comparisonContext.value = null;
    error.value = "";
    methodFilter.value = "all";
    stateFilter.value = "all";
    try {
      const context = buildZiweiComparisonContext(
        props.packet,
        props.date,
        props.timeIndex,
      );
      const r = await compareZiweiSynthesis(
        props.packet,
        props.topicId,
        props.date,
        props.timeIndex,
        {
          shouldCancel: () => current !== token,
          onProgress: (p) => {
            if (current === token) progress.value = `${p.done}/${p.total}`;
          },
        },
      );
      if (current === token && r.status === "ready") {
        result.value = r;
        comparisonContext.value = context;
      }
    } catch (e) {
      if (current === token) error.value = e.message;
    } finally {
      if (current === token) {
        busy.value = false;
        progress.value = "";
      }
    }
  }

  return (
    <>
      <section
        data-s-ziweisynthesissensitivity=""
        aria-label="综合阅读候选比较"
        class="zss"
      >
        <h4 data-s-ziweisynthesissensitivity="">
          {"这些阅读，换一份候选还成立吗"}
        </h4>
        <p data-s-ziweisynthesissensitivity="">
          {
            "按同一主题、查询日期与时辰逐份核对。比较阅读条件和实际依据，不按解释文字相似程度选择出生时间。"
          }
        </p>
        <button
          data-s-ziweisynthesissensitivity=""
          type="button"
          disabled={busy.value}
          onClick={compare}
        >
          {busy.value
            ? "正在逐候选核对 " + progress.value
            : "比较综合阅读的候选依据"}
        </button>
        <Show when={busy.value}>
          <button
            data-s-ziweisynthesissensitivity=""
            type="button"
            onClick={reset}
          >
            {"取消综合比较"}
          </button>
        </Show>
        <Show when={error.value}>
          <p data-s-ziweisynthesissensitivity="" role="alert">
            {error.value}
          </p>
        </Show>
        <Show when={result.value}>
          <ZiweiComparisonContext context={comparisonContext.value} />
        </Show>
        <Show when={result.value}>
          <ZiweiSynthesisComparisonResults
            result={result.value}
            method={methodFilter.value}
            state={stateFilter.value}
            onUpdateMethod={(v) => (methodFilter.value = v)}
            onUpdateState={(v) => (stateFilter.value = v)}
          />
        </Show>
      </section>
    </>
  );
}
