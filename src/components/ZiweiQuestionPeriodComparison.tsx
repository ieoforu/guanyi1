import { sx } from "./ZiweiQuestionPeriodComparison.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import { cell, observe, onCleanup } from "../state";
import { buildZiweiQuestionPeriodComparison } from "../ziweiQuestionPeriodComparison.js";
import ZiweiSourceVersionDetails from "./ZiweiSourceVersionDetails.tsx";
import "./ZiweiQuestionPeriodComparison.css";
export default function ZiweiQuestionPeriodComparison(incoming: any = {}) {
  const props = merge({ enabled: false }, incoming);
  const result = cell(null),
    busy = cell(false),
    progress = cell(""),
    error = cell("");
  let token = 0;
  function clear() {
    token++;
    result.value = null;
    busy.value = false;
    progress.value = "";
    error.value = "";
  }
  observe(
    () => [
      props.packet,
      props.interpretation,
      props.topicId,
      props.targetId,
      props.year,
      props.timeIndex,
      props.enabled,
    ],
    clear,
  );
  onCleanup(clear);
  async function load(includeSourceMonths = false) {
    clear();
    const current = token;
    busy.value = true;
    try {
      const r = await buildZiweiQuestionPeriodComparison(
        props.packet,
        props.interpretation,
        props.topicId,
        props.targetId,
        props.year,
        props.timeIndex,
        props.date,
        {
          includeSourceMonths,
          shouldCancel: () => current !== token,
          onProgress: (p) => {
            if (current === token)
              progress.value = `候选${p.candidate}／${p.candidates} · 已核对${p.done}／${p.total}日`;
          },
        },
      );
      if (current === token && r.status !== "cancelled") result.value = r;
    } catch (e) {
      if (current === token) error.value = e.message;
    } finally {
      if (current === token) busy.value = false;
    }
  }
  const state = (r) =>
    r.status === "held"
      ? r.hasDifferences
        ? "资料待核，已有差异"
        : "资料待核"
      : r.status === "different"
        ? "所列联系有差异"
        : "所列联系一致";

  return (
    <>
      <Show when={props.packet?.candidates.length > 1}>
        <section
          data-s-ziweiquestionperiodcomparison=""
          aria-label="所问期限内的候选敏感性"
          class={"zpc " + sx.zpc}
        >
          <h5 data-s-ziweiquestionperiodcomparison="">
            {"同一段期限，换候选后是否改变"}
          </h5>
          <p data-s-ziweiquestionperiodcomparison="">
            {
              "每份候选独立核对，再合并变化边界；先比较软件本命及年月层联系，也可另核各来源的流月定位。"
            }
          </p>
          <button
            data-s-ziweiquestionperiodcomparison=""
            type="button"
            disabled={!props.enabled || busy.value}
            onClick={() => {
              load(false);
            }}
          >
            {busy.value ? "正在逐候选核对…" : "比较本项期限内的候选联系"}
          </button>
          <button
            data-s-ziweiquestionperiodcomparison=""
            type="button"
            disabled={!props.enabled || busy.value}
            onClick={() => {
              load(true);
            }}
          >
            {"比较期限内三种流月定位的候选差异"}
          </button>
          <Show when={busy.value}>
            <button
              data-s-ziweiquestionperiodcomparison=""
              type="button"
              onClick={clear}
            >
              {"取消期限候选比较"}
            </button>
          </Show>
          <Show when={busy.value}>
            <p data-s-ziweiquestionperiodcomparison="" role="status">
              {progress.value}
            </p>
          </Show>
          <Show when={error.value}>
            <p data-s-ziweiquestionperiodcomparison="" role="alert">
              {error.value}
            </p>
          </Show>
          <Show when={result.value}>
            <Group>
              <Show when={result.value.rangeLimited}>
                <p data-s-ziweiquestionperiodcomparison="">
                  {
                    "各候选按自身出生日期及1950—2099排盘界限裁切；没有覆盖的日期继续待核。"
                  }
                </p>
              </Show>
              <Show when={result.value.includeSourceMonths}>
                <p data-s-ziweiquestionperiodcomparison="">
                  {
                    "本次另核三种流月定位，各来源逐候选独立比较；资料不足与已知差异分别保留。"
                  }
                </p>
              </Show>
              <Show when={result.value.reason}>
                <p data-s-ziweiquestionperiodcomparison="">
                  {result.value.reason}
                </p>
              </Show>
              <For each={result.value.candidates.filter((c) => c.reason)}>
                {(c) => (
                  <p data-s-ziweiquestionperiodcomparison="">
                    {c.label}
                    {"："}
                    {c.reason}
                  </p>
                )}
              </For>
              <For each={result.value.segments}>
                {(s) => (
                  <details data-s-ziweiquestionperiodcomparison="">
                    <summary data-s-ziweiquestionperiodcomparison="">
                      {s.start}
                      {" 至 "}
                      {s.end}
                      {" · "}
                      {state(s)}
                    </summary>
                    <For each={s.facets}>
                      {(f) => (
                        <details data-s-ziweiquestionperiodcomparison="">
                          <summary data-s-ziweiquestionperiodcomparison="">
                            {f.label}
                            {" · "}
                            {state(f)}
                          </summary>
                          <Show when={f.sourceDifferences?.length}>
                            <p data-s-ziweiquestionperiodcomparison="">
                              {
                                "本项引用的来源链接、文件内容或已登记版本存在已知差异；位置差异与文献差异分别核对，不据此确定事件结果。"
                              }
                            </p>
                          </Show>
                          <For each={f.values}>
                            {(v) => (
                              <article data-s-ziweiquestionperiodcomparison="">
                                <h6 data-s-ziweiquestionperiodcomparison="">
                                  {v.label}
                                </h6>
                                <p data-s-ziweiquestionperiodcomparison="">
                                  {"本段虚岁"}
                                  {v.age ?? "待核"}
                                  {"；"}
                                  {v.status === "held"
                                    ? "资料待核"
                                    : v.status === "not-started"
                                      ? "尚未进入大限"
                                      : "所列位置可核对"}
                                  {"。"}
                                </p>
                                <Show
                                  when={
                                    v.reason && v.reason !== v.monthSource?.text
                                  }
                                >
                                  <p data-s-ziweiquestionperiodcomparison="">
                                    {v.reason}
                                  </p>
                                </Show>
                                <Show when={v.monthSource}>
                                  <Group>
                                    <p data-s-ziweiquestionperiodcomparison="">
                                      {v.monthSource.text}
                                    </p>
                                    <p data-s-ziweiquestionperiodcomparison="">
                                      {v.monthSource.rule}
                                    </p>
                                    <Show when={v.monthSource.source}>
                                      <p data-s-ziweiquestionperiodcomparison="">
                                        <a
                                          data-s-ziweiquestionperiodcomparison=""
                                          href={v.monthSource.source.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                        >
                                          {v.monthSource.source.title}
                                        </a>
                                        <Show
                                          when={
                                            v.monthSource.source.pages?.length
                                          }
                                        >
                                          <span data-s-ziweiquestionperiodcomparison="">
                                            {" · PDF文件页 "}
                                            {v.monthSource.source.pages.join(
                                              "、",
                                            )}
                                            {"；与印本版次对应未核"}
                                          </span>
                                        </Show>
                                      </p>
                                    </Show>
                                    <ZiweiSourceVersionDetails
                                      source={v.monthSource.source}
                                    />
                                  </Group>
                                </Show>
                                <Show when={v.scope?.summary}>
                                  <p data-s-ziweiquestionperiodcomparison="">
                                    {v.scope.summary}
                                  </p>
                                </Show>
                                <Show when={v.scope?.rows.length}>
                                  <ul data-s-ziweiquestionperiodcomparison="">
                                    <For each={v.scope.rows}>
                                      {(r) => (
                                        <li data-s-ziweiquestionperiodcomparison="">
                                          {r.star}
                                          {"化"}
                                          {r.kind}
                                          {"：本命"}
                                          {r.palace}
                                          {"（"}
                                          {r.branch}
                                          {"）"}
                                          {r.layerPalace
                                            ? "／" + r.layerName + r.layerPalace
                                            : ""}
                                          {" · "}
                                          {r.relevanceLabel}
                                          {"。"}
                                        </li>
                                      )}
                                    </For>
                                  </ul>
                                </Show>
                              </article>
                            )}
                          </For>
                        </details>
                      )}
                    </For>
                  </details>
                )}
              </For>
              <p data-s-ziweiquestionperiodcomparison="">
                {result.value.boundary}
              </p>
            </Group>
          </Show>
        </section>
      </Show>
    </>
  );
}
