import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiMethodComparison.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  buildZiweiMethodComparison,
  ZIWEI_METHOD_COMPARISON_AXES,
} from "../ziweiMethodComparison.js";
import "./ZiweiMethodComparison.css";
export default function ZiweiMethodComparison(incoming: any = {}) {
  const props = incoming;
  const axis = cell("algorithm"),
    result = cell(null),
    filter = cell("changed");
  observe(
    () => [props.candidate, axis.value],
    () => {
      result.value = null;
      filter.value = "changed";
    },
    {
      flush: "sync",
    },
  );
  function compare() {
    result.value = buildZiweiMethodComparison(props.candidate, axis.value);
    filter.value = "changed";
  }
  const review = derived(() => result.value?.review),
    rows = derived(() =>
      (review.value?.rows || []).filter(
        (r) =>
          filter.value === "all" ||
          (filter.value === "changed" &&
            (r.hasDifferences || r.status === "held")) ||
          (filter.value === "same" && r.status === "same"),
      ),
    );
  const caption = (r) =>
    r.status === "held"
      ? r.hasDifferences
        ? "部分待核，已核项目有差异"
        : "有待核项目"
      : r.hasDifferences
        ? "所列项目有差异"
        : "所列项目相同";

  return (
    <>
      <section
        data-s-ziweimethodcomparison=""
        aria-label="单项排盘口径本命对照"
        class={"zmethod " + sx.zmethod}
      >
        <h4 data-s-ziweimethodcomparison="">{"一次只改变一项设置"}</h4>
        <p data-s-ziweimethodcomparison="">
          {
            "沿当前出生候选的本盘采用时间，保持其他设置不变。这里只生成本命对照，不替换主盘，也不增加出生记录。"
          }
        </p>
        <label data-s-ziweimethodcomparison="">
          {"本次比较哪一项"}
          <select
            data-s-ziweimethodcomparison=""
            ref={selectValue(() => axis.value)}
            onChange={($event) => {
              axis.value = $event.currentTarget.value;
            }}
          >
            <For each={ZIWEI_METHOD_COMPARISON_AXES}>
              {(a) => (
                <option data-s-ziweimethodcomparison="" value={a.id}>
                  {a.name}
                </option>
              )}
            </For>
          </select>
        </label>
        <button data-s-ziweimethodcomparison="" type="button" onClick={compare}>
          {"比较这一项本命差异"}
        </button>
        <Show
          when={result.value?.status === "held"}
          fallback={
            <Show when={review.value}>
              <Group>
                <p data-s-ziweimethodcomparison="" class="zmethod-change">
                  {"只切换"}
                  {result.value.name}
                  {"："}
                  {result.value.change.current}
                  {" → "}
                  {result.value.change.other}
                  {"。"}
                </p>
                <div data-s-ziweimethodcomparison="" class="zmethod-sides">
                  <For each={review.value.sides}>
                    {(side) => (
                      <article data-s-ziweimethodcomparison="">
                        <h5 data-s-ziweimethodcomparison="">
                          {side.context.label}
                        </h5>
                        <p data-s-ziweimethodcomparison="">
                          {"原钟表记录："}
                          {side.context.recordRange}
                          {" · "}
                          {side.context.offset}
                        </p>
                        <p data-s-ziweimethodcomparison="">
                          {"本盘采用："}
                          {side.context.calculationTime}
                          {" · "}
                          {side.context.basis}
                          {" · "}
                          {side.context.hour}
                          {" · "}
                          {side.context.policy}
                        </p>
                        <p data-s-ziweimethodcomparison="">
                          {"采用农历："}
                          {side.lunarDate || "资料待核"}
                        </p>
                        <Show when={side.reason}>
                          <p data-s-ziweimethodcomparison="">
                            {"本侧前提待核："}
                            {side.reason}
                          </p>
                        </Show>
                        <details data-s-ziweimethodcomparison="">
                          <summary data-s-ziweimethodcomparison="">
                            {"查看本侧完整采用设置与四化表"}
                          </summary>
                          <dl data-s-ziweimethodcomparison="">
                            <For each={side.settings}>
                              {(s) => (
                                <div data-s-ziweimethodcomparison="">
                                  <dt data-s-ziweimethodcomparison="">
                                    {s.name}
                                  </dt>
                                  <dd data-s-ziweimethodcomparison="">
                                    {s.value}
                                  </dd>
                                </div>
                              )}
                            </For>
                          </dl>
                          <p data-s-ziweimethodcomparison="">
                            {"每干依次列禄、权、科、忌承化星；两侧沿各自表。"}
                          </p>
                          <ul data-s-ziweimethodcomparison="">
                            <For each={side.table}>
                              {(r) => (
                                <li data-s-ziweimethodcomparison="">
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
                <h5 data-s-ziweimethodcomparison="">{"本命摘要"}</h5>
                <dl data-s-ziweimethodcomparison="">
                  <For each={review.value.summary}>
                    {(f) => (
                      <div data-s-ziweimethodcomparison="">
                        <dt data-s-ziweimethodcomparison="">
                          {f.name}
                          {" · "}
                          {caption(f)}
                        </dt>
                        <For each={f.values}>
                          {(v, i) => (
                            <dd data-s-ziweimethodcomparison="">
                              {review.value.sides[i()].context.label}
                              {"："}
                              {v.text}
                            </dd>
                          )}
                        </For>
                      </div>
                    )}
                  </For>
                </dl>
                <p data-s-ziweimethodcomparison="">
                  {review.value.software}
                  {" · 按同一地支复核12宫。已核项目有差异 "}
                  {review.value.rows.filter((r) => r.hasDifferences).length}
                  {" 处；有待核项目 "}
                  {review.value.rows.filter((r) => r.status === "held").length}
                  {" 处，两者可同时存在。"}
                </p>
                <Show
                  when={
                    review.value.status === "ready" &&
                    !review.value.rows.some((r) => r.hasDifferences) &&
                    !review.value.summary.some((r) => r.hasDifferences)
                  }
                >
                  <p data-s-ziweimethodcomparison="">
                    {
                      "本次所列本命项目未见差异。设置值仍不同，不据此宣称整套规则相同；四化表的其他干或运限用法仍需另核。"
                    }
                  </p>
                </Show>
                <label data-s-ziweimethodcomparison="">
                  {"本命逐宫显示"}
                  <select
                    data-s-ziweimethodcomparison=""
                    ref={selectValue(() => filter.value)}
                    onChange={($event) => {
                      filter.value = $event.currentTarget.value;
                    }}
                  >
                    <option data-s-ziweimethodcomparison="" value="changed">
                      {"差异与待核"}
                    </option>
                    <option data-s-ziweimethodcomparison="" value="all">
                      {"全部地支"}
                    </option>
                    <option data-s-ziweimethodcomparison="" value="same">
                      {"所列项目相同"}
                    </option>
                  </select>
                </label>
                <Show when={!rows.value.length}>
                  <p data-s-ziweimethodcomparison="" role="status">
                    {"当前筛选没有条目；可切换“全部地支”复查。"}
                  </p>
                </Show>
                <For each={rows.value}>
                  {(row) => (
                    <details
                      data-s-ziweimethodcomparison=""
                      aria-label={row.label + "的单项口径本命对照"}
                      class="zmethod-row"
                    >
                      <summary data-s-ziweimethodcomparison="">
                        {row.label}
                        {" · "}
                        {caption(row)}
                      </summary>
                      <For each={row.facets}>
                        {(f) => (
                          <section data-s-ziweimethodcomparison="">
                            <h6 data-s-ziweimethodcomparison="">
                              {f.name}
                              {" · "}
                              {caption(f)}
                            </h6>
                            <div
                              data-s-ziweimethodcomparison=""
                              class="zmethod-values"
                            >
                              <For each={f.values}>
                                {(v, i) => (
                                  <p data-s-ziweimethodcomparison="">
                                    <b data-s-ziweimethodcomparison="">
                                      {review.value.sides[i()].context.label}
                                    </b>
                                    {v.text}
                                  </p>
                                )}
                              </For>
                            </div>
                            <Show
                              when={
                                f.starChanges?.status === "ready" &&
                                f.starChanges.rows.length
                              }
                            >
                              <details data-s-ziweimethodcomparison="">
                                <summary data-s-ziweimethodcomparison="">
                                  {"查看逐星差异"}
                                </summary>
                                <ul data-s-ziweimethodcomparison="">
                                  <For each={f.starChanges.rows}>
                                    {(change) => (
                                      <li data-s-ziweimethodcomparison="">
                                        {change.name}
                                        <For each={change.values}>
                                          {(v, i) => (
                                            <p data-s-ziweimethodcomparison="">
                                              {
                                                review.value.sides[i()].context
                                                  .label
                                              }
                                              {"："}
                                              {v.text}
                                            </p>
                                          )}
                                        </For>
                                      </li>
                                    )}
                                  </For>
                                </ul>
                              </details>
                            </Show>
                          </section>
                        )}
                      </For>
                    </details>
                  )}
                </For>
                <details data-s-ziweimethodcomparison="">
                  <summary data-s-ziweimethodcomparison="">
                    {"本项对照采用的来源"}
                  </summary>
                  <For each={result.value.sources}>
                    {(s) => (
                      <div data-s-ziweimethodcomparison="">
                        <p data-s-ziweimethodcomparison="">
                          {s.kind === "software-reference"
                            ? "软件实现资料"
                            : "指定文献转录"}
                          {"："}
                          <a
                            data-s-ziweimethodcomparison=""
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
                          <p data-s-ziweimethodcomparison="">{s.identity}</p>
                        </Show>
                        <Show when={s.sha256}>
                          <p data-s-ziweimethodcomparison="">
                            {"文件 SHA256："}
                            {s.sha256}
                          </p>
                        </Show>
                        <Show when={s.boundary}>
                          <p data-s-ziweimethodcomparison="">{s.boundary}</p>
                        </Show>
                      </div>
                    )}
                  </For>
                </details>
                <p data-s-ziweimethodcomparison="" class="zmethod-note">
                  {result.value.boundary}
                </p>
              </Group>
            </Show>
          }
        >
          <p data-s-ziweimethodcomparison="" role="status">
            {result.value.reason}
          </p>
        </Show>
      </section>
    </>
  );
}
