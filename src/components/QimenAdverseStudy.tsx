import type { Source, Study } from "./qimenReportTypes";
import { selectValue } from "../dom";
import { sx } from "./QimenAdverseStudy.stylex";
import { For, Show, merge, createSignal, createMemo } from "solid-js";

import "./QimenAdverseStudy.css";

export default function QimenAdverseStudy(incoming: {
  adverse: Study["adverse"];
  roles?: Study["roles"];
}) {
  const props = merge({ roles: [] }, incoming);
  const [selected, setSelected] = createSignal(() => {
    const chart = props.adverse;
    return Number(props.roles[0]?.palace || chart?.palaces[0]?.number || 1);
  });
  const current = createMemo(() =>
    props.adverse?.palaces.find((p) => p.number === selected()),
  );
  const refs = (g: { sourceRefs: Source[] }) =>
    [...new Set(g.sourceRefs.flatMap((s) => s.printedPages))]
      .sort((a, b) => Number(a) - Number(b))
      .join("、");

  return (
    <>
      <Show when={props.adverse && current()}>
        <details
          data-s-qimenadversestudy=""
          class={["qm-adverse", sx.qmAdverse]}
        >
          <summary data-s-qimenadversestudy="">
            {"常用凶格与不能忽略的例外"}
          </summary>
          <p data-s-qimenadversestudy="">{props.adverse.boundary}</p>
          <For each={props.adverse.global}>
            {(g) => (
              <article data-s-qimenadversestudy="">
                <h4 data-s-qimenadversestudy="">{g.name}</h4>
                <p data-s-qimenadversestudy="">
                  {g.facts.join("；")}
                  {"。"}
                  {g.note}
                </p>
                <small data-s-qimenadversestudy="">
                  {"主本正文"}
                  {g.source.printedPages.join("、")}
                  {"页"}
                </small>
              </article>
            )}
          </For>
          <label data-s-qimenadversestudy="">
            {"选择宫位核对制约格"}
            <select
              data-s-qimenadversestudy=""
              ref={selectValue(() => selected())}
              onChange={($event) => {
                setSelected(Number($event.currentTarget.value));
              }}
            >
              <For each={props.adverse.palaces}>
                {(p) => (
                  <option data-s-qimenadversestudy="" value={p.number}>
                    {p.name}
                    {"宫"}
                  </option>
                )}
              </For>
            </select>
          </label>
          <h4 data-s-qimenadversestudy="">
            {current().name}
            {"宫"}
          </h4>
          <Show when={!current().groups.length}>
            <p data-s-qimenadversestudy="">
              {"本宫未匹配本栏已登记的干叠制约格；不表示综合有利。"}
            </p>
          </Show>
          <For each={current().groups}>
            {(g) => (
              <article data-s-qimenadversestudy="">
                <h4 data-s-qimenadversestudy="">{g.names.join(" / ")}</h4>
                <p data-s-qimenadversestudy="">{g.facts.join("；")}</p>
                <For each={g.exceptions}>
                  {(x) => (
                    <p data-s-qimenadversestudy="" class="qm-adverse-exception">
                      {x}
                    </p>
                  )}
                </For>
                <p data-s-qimenadversestudy="">{g.note}</p>
                <small data-s-qimenadversestudy="">
                  {"SQ-ADVERSE · 正文"}
                  {refs(g)}
                  {"页"}
                </small>
              </article>
            )}
          </For>
          <For each={props.adverse.unresolved}>
            {(x) => <p data-s-qimenadversestudy="">{x}</p>}
          </For>
          <small data-s-qimenadversestudy="">
            {props.adverse.version}
            <br data-s-qimenadversestudy="" />
            {props.adverse.coverage}
          </small>
        </details>
      </Show>
    </>
  );
}
