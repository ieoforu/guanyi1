import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiPatternFrame.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";

import { readPatternFrame } from "../ziweiPatternReading.js";
import "./ZiweiPatternFrame.css";
export default function ZiweiPatternFrame(incoming: any = {}) {
  const props = merge({ choose: false }, incoming);
  const branch = cell(props.branchIndex);
  observe([() => props.chart, () => props.branchIndex], () => {
    branch.value = props.branchIndex;
  });
  const frame = derived(() => readPatternFrame(props.chart, branch.value));

  return (
    <>
      <section
        data-s-ziweipatternframe=""
        aria-label="组合与制约"
        class={"pattern " + sx.pattern}
      >
        <header data-s-ziweipatternframe="">
          <h4 data-s-ziweipatternframe="">{"组合与制约"}</h4>
          <Show
            when={props.choose}
            fallback={
              <small data-s-ziweipatternframe="">
                {"以本命"}
                {frame.value.palace}
                {"为主宫"}
              </small>
            }
          >
            <label data-s-ziweipatternframe="">
              {"主宫 "}
              <select
                data-s-ziweipatternframe=""
                ref={selectValue(() => branch.value)}
                aria-label="组合主宫"
                onChange={($event) => {
                  branch.value = $event.currentTarget.value;
                }}
              >
                <For each={props.chart.palaces}>
                  {(p) => (
                    <option data-s-ziweipatternframe="" value={p.branchIndex}>
                      {p.name}
                      {" · "}
                      {p.branch}
                    </option>
                  )}
                </For>
              </select>
            </label>
          </Show>
        </header>
        <Show
          when={frame.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweipatternframe="">
                <strong data-s-ziweipatternframe="">
                  {frame.value.palace}
                  {" · "}
                  {frame.value.primary}
                </strong>
                {"　"}
                {frame.value.condition}
              </p>
              <Show when={props.choose && frame.value.pair}>
                <p data-s-ziweipatternframe="">{frame.value.pair}</p>
              </Show>
              <Show when={frame.value.support.length}>
                <p data-s-ziweipatternframe="">
                  <b data-s-ziweipatternframe="">{"协助"}</b>
                  {"　"}
                  {frame.value.support.join("　")}
                </p>
              </Show>
              <Show when={frame.value.stress.length}>
                <p data-s-ziweipatternframe="">
                  <b data-s-ziweipatternframe="">{"制约"}</b>
                  {"　"}
                  {frame.value.stress.join("、")}
                </p>
              </Show>
              <Show when={frame.value.joint}>
                <p data-s-ziweipatternframe="">{frame.value.joint}</p>
              </Show>
              <Show when={!frame.value.matches.length}>
                <p data-s-ziweipatternframe="">
                  {"下面八项位置条件均未齐备。仍按本宫星曜和三方四正阅读。"}
                </p>
              </Show>
              <For each={frame.value.matches}>
                {(item) => (
                  <details data-s-ziweipatternframe="" class="met">
                    <summary data-s-ziweipatternframe="">
                      {item.title}
                      {"　"}
                      <small data-s-ziweipatternframe="">{item.status}</small>
                    </summary>
                    <p data-s-ziweipatternframe="">
                      {item.scope}
                      {"。"}
                      {item.facts.join("、")}
                      {"。"}
                    </p>
                    <Show when={item.limits.length}>
                      <p data-s-ziweipatternframe="">
                        {item.limits.join("。")}
                        {"。"}
                      </p>
                    </Show>
                    <p data-s-ziweipatternframe="">
                      <b data-s-ziweipatternframe="">{"可查"}</b>
                      {"　"}
                      {item.application}
                    </p>
                    <p data-s-ziweipatternframe="">
                      <b data-s-ziweipatternframe="">{"反例"}</b>
                      {"　"}
                      {item.counter}
                    </p>
                  </details>
                )}
              </For>
              <Show when={frame.value.linked}>
                <p data-s-ziweipatternframe="">
                  {
                    "禄存与羊陀的位置由同一组安星规则决定，不能把这两项当作独立证据。"
                  }
                </p>
              </Show>
              <Show when={frame.value.unmet.length}>
                <details data-s-ziweipatternframe="" class="unmet">
                  <summary data-s-ziweipatternframe="">
                    {"未成立的 "}
                    {frame.value.unmet.length}
                    {" 项 · 查看缺少的条件"}
                  </summary>
                  <For each={frame.value.unmet}>
                    {(item) => (
                      <p data-s-ziweipatternframe="">
                        <b data-s-ziweipatternframe="">{item.title}</b>
                        {"　"}
                        {item.scope}
                        {"。"}
                        {item.missing.join("。")}
                        {"。"}
                      </p>
                    )}
                  </For>
                </details>
              </Show>
              <small data-s-ziweipatternframe="">
                {
                  "采用观易列明的位置条件。“成形有制”指参与宫位另见煞曜或生年忌。宫位联系不能直接定命格、成败或日期。"
                }
              </small>
            </Group>
          }
        >
          <p data-s-ziweipatternframe="" role="status">
            {frame.value.reason}
          </p>
        </Show>
      </section>
    </>
  );
}
