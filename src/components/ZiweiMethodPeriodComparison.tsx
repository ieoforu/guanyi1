import { selectValue, cell, observe } from "../state";
import { sx } from "./ZiweiMethodPeriodComparison.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { ZIWEI_PERIOD_METHOD_COMPARISON_AXES } from "../ziweiMethodComparison.js";
import { buildZiweiMethodPeriodComparison } from "../ziweiMethodPeriodComparison.js";
import "./ZiweiMethodPeriodComparison.css";
export default function ZiweiMethodPeriodComparison(incoming: any = {}) {
  const props = incoming;
  const axis = cell("mutagens"),
    result = cell(null);
  observe(
    () => [props.candidate, props.date, props.timeIndex, axis.value],
    () => {
      result.value = null;
    },
    {
      flush: "sync",
    },
  );
  function compare() {
    result.value = buildZiweiMethodPeriodComparison(
      props.candidate,
      axis.value,
      props.date,
      props.timeIndex,
    );
  }
  const caption = (r) =>
    (r.values || r.facets?.flatMap((f) => f.values))?.every(
      (v) => v.available && v.fact?.value?.state === "not-started",
    )
      ? "本层尚未进入"
      : r.status === "held"
        ? r.hasDifferences
          ? "部分待核，已核项目有差异"
          : "有待核项目"
        : r.hasDifferences
          ? "所列项目有差异"
          : "所列项目相同";

  return (
    <>
      <section
        data-s-ziweimethodperiodcomparison=""
        aria-label="单项排盘口径运限对照"
        class={"zpmethod " + sx.zpmethod}
      >
        <h4 data-s-ziweimethodperiodcomparison="">
          {"同一查询点，运限口径有何差异"}
        </h4>
        <p data-s-ziweimethodperiodcomparison="">
          {
            "沿主盘所选公历查询日与钟表时辰，两侧各按自己的本命原位与采用设置重算。一次只切换一项；不追加出生地太阳时，不替换主盘。"
          }
        </p>
        <label data-s-ziweimethodperiodcomparison="">
          {"本次比较哪项运限设置"}
          <select
            data-s-ziweimethodperiodcomparison=""
            ref={selectValue(() => axis.value)}
            onChange={($event) => {
              axis.value = $event.currentTarget.value;
            }}
          >
            <For each={ZIWEI_PERIOD_METHOD_COMPARISON_AXES}>
              {(a) => (
                <option data-s-ziweimethodperiodcomparison="" value={a.id}>
                  {a.name}
                </option>
              )}
            </For>
          </select>
        </label>
        <button
          data-s-ziweimethodperiodcomparison=""
          type="button"
          onClick={compare}
        >
          {"比较这一项运限差异"}
        </button>
        <Show
          when={result.value?.status === "held"}
          fallback={
            <Show when={result.value}>
              <Group>
                <p data-s-ziweimethodperiodcomparison="" class="zpmethod-query">
                  {"查询 "}
                  {result.value.date}
                  {" · "}
                  {result.value.hour}
                  {"；仅切换"}
                  {result.value.name}
                  {"："}
                  {result.value.change.current}
                  {" → "}
                  {result.value.change.other}
                  {"。"}
                </p>
                <div
                  data-s-ziweimethodperiodcomparison=""
                  class={"zpmethod-values " + sx.zpmethodValues}
                >
                  <For each={result.value.sides}>
                    {(s) => (
                      <article data-s-ziweimethodperiodcomparison="">
                        <h5 data-s-ziweimethodperiodcomparison="">
                          {s.context.label}
                        </h5>
                        <p data-s-ziweimethodperiodcomparison="">
                          {"本命采用："}
                          {s.context.calculationTime}
                          {" · "}
                          {s.context.basis}
                          {" · "}
                          {s.context.hour}
                          {" · "}
                          {s.context.policy}
                        </p>
                        <Show when={s.reason}>
                          <p data-s-ziweimethodperiodcomparison="">
                            {"本侧前提待核："}
                            {s.reason}
                          </p>
                        </Show>
                        <Show when={s.basis}>
                          <Group>
                            <p data-s-ziweimethodperiodcomparison="">
                              {s.basis.dayNote}
                            </p>
                            <p data-s-ziweimethodperiodcomparison="">
                              {"采用日："}
                              {s.basis.effectiveDate}
                              {" · "}
                              {s.basis.queryLunar}
                              {"；虚岁 "}
                              {s.basis.age.software}
                              {"。"}
                            </p>
                            <p data-s-ziweimethodperiodcomparison="">
                              {"虚岁核对："}
                              {s.basis.age.formula}
                              {"；"}
                              {s.basis.age.rule}
                            </p>
                            <Show when={s.basis.age.leapNote}>
                              <p data-s-ziweimethodperiodcomparison="">
                                {s.basis.age.leapNote}
                              </p>
                            </Show>
                            <p data-s-ziweimethodperiodcomparison="">
                              {s.basis.yearRule}
                            </p>
                          </Group>
                        </Show>
                        <details data-s-ziweimethodperiodcomparison="">
                          <summary data-s-ziweimethodperiodcomparison="">
                            {"核对本侧采用设置与四化表"}
                          </summary>
                          <dl data-s-ziweimethodperiodcomparison="">
                            <For each={s.settings}>
                              {(r) => (
                                <div data-s-ziweimethodperiodcomparison="">
                                  <dt data-s-ziweimethodperiodcomparison="">
                                    {r.name}
                                  </dt>
                                  <dd data-s-ziweimethodperiodcomparison="">
                                    {r.value}
                                  </dd>
                                </div>
                              )}
                            </For>
                          </dl>
                          <p data-s-ziweimethodperiodcomparison="">
                            {"各干依次为禄、权、科、忌承化星。"}
                          </p>
                          <ul data-s-ziweimethodperiodcomparison="">
                            <For each={s.table}>
                              {(r) => (
                                <li data-s-ziweimethodperiodcomparison="">
                                  {r.stem}
                                  {"："}
                                  {r.text}
                                </li>
                              )}
                            </For>
                          </ul>
                        </details>
                      </article>
                    )}
                  </For>
                </div>
                <h5 data-s-ziweimethodperiodcomparison="">
                  {"先核采用日与虚岁"}
                </h5>
                <dl data-s-ziweimethodperiodcomparison="">
                  <For each={result.value.summary}>
                    {(f) => (
                      <div data-s-ziweimethodperiodcomparison="">
                        <dt data-s-ziweimethodperiodcomparison="">
                          {f.name}
                          {" · "}
                          {caption(f)}
                        </dt>
                        <For each={f.values}>
                          {(v, i) => (
                            <dd data-s-ziweimethodperiodcomparison="">
                              {result.value.sides[i()].context.label}
                              {"："}
                              {v.text}
                            </dd>
                          )}
                        </For>
                      </div>
                    )}
                  </For>
                </dl>
                <For each={result.value.rows}>
                  {(r) => (
                    <details
                      data-s-ziweimethodperiodcomparison=""
                      aria-label={r.label + "的单项口径运限对照"}
                      class="zpmethod-layer"
                    >
                      <summary data-s-ziweimethodperiodcomparison="">
                        {r.label}
                        {" · "}
                        {caption(r)}
                      </summary>
                      <For each={r.facets}>
                        {(f) => (
                          <section data-s-ziweimethodperiodcomparison="">
                            <h6 data-s-ziweimethodperiodcomparison="">
                              {f.name}
                              {" · "}
                              {caption(f)}
                            </h6>
                            <div
                              data-s-ziweimethodperiodcomparison=""
                              class={"zpmethod-values " + sx.zpmethodValues}
                            >
                              <For each={f.values}>
                                {(v, i) => (
                                  <article data-s-ziweimethodperiodcomparison="">
                                    <p data-s-ziweimethodperiodcomparison="">
                                      <b data-s-ziweimethodperiodcomparison="">
                                        {result.value.sides[i()].context.label}
                                      </b>
                                      {v.text}
                                    </p>
                                    <Show
                                      when={v.available && v.fact.value.ring}
                                    >
                                      <details data-s-ziweimethodperiodcomparison="">
                                        <summary data-s-ziweimethodperiodcomparison="">
                                          {"本侧十二宫的本层与本命名称"}
                                        </summary>
                                        <ul data-s-ziweimethodperiodcomparison="">
                                          <For each={v.fact.value.ring}>
                                            {(p) => (
                                              <li data-s-ziweimethodperiodcomparison="">
                                                {p.branch}
                                                {"宫：本层"}
                                                {p.layerPalace}
                                                {"／本命"}
                                                {p.natalPalace}
                                              </li>
                                            )}
                                          </For>
                                        </ul>
                                      </details>
                                    </Show>
                                  </article>
                                )}
                              </For>
                            </div>
                          </section>
                        )}
                      </For>
                    </details>
                  )}
                </For>
                <details data-s-ziweimethodperiodcomparison="">
                  <summary data-s-ziweimethodperiodcomparison="">
                    {"运限对照的采用资料与范围"}
                  </summary>
                  <p data-s-ziweimethodperiodcomparison="">
                    {
                      "计算采用 iztro@2.6.5 的固定版本，只复查下列采用资料，不合并为作者事件规则。"
                    }
                  </p>
                  <For each={result.value.sources}>
                    {(s) => (
                      <div data-s-ziweimethodperiodcomparison="">
                        <p data-s-ziweimethodperiodcomparison="">
                          <a
                            data-s-ziweimethodperiodcomparison=""
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {s.title}
                          </a>
                          {" · "}
                          {s.locator}
                        </p>
                        <Show when={s.identity}>
                          <p data-s-ziweimethodperiodcomparison="">
                            {s.identity}
                          </p>
                        </Show>
                        <Show when={s.sha256}>
                          <p data-s-ziweimethodperiodcomparison="">
                            {"文件 SHA256："}
                            {s.sha256}
                          </p>
                        </Show>
                      </div>
                    )}
                  </For>
                  <p data-s-ziweimethodperiodcomparison="">
                    {result.value.boundary}
                  </p>
                </details>
                <p data-s-ziweimethodperiodcomparison="">
                  {result.value.boundary}
                </p>
              </Group>
            </Show>
          }
        >
          <p data-s-ziweimethodperiodcomparison="" role="status">
            {result.value.reason}
          </p>
        </Show>
      </section>
    </>
  );
}
