import type { Source, Study } from "./qimenReportTypes";
import { selectValue } from "../dom";
import { sx } from "./QimenPatternStudy.stylex";
import { For, Show, merge, createSignal, createMemo } from "solid-js";

import "./QimenPatternStudy.css";

export default function QimenPatternStudy(incoming: {
  patterns: Study["patterns"];
  roles?: Study["roles"];
}) {
  const props = merge({ roles: [] }, incoming);
  const [selected, setSelected] = createSignal(() => {
    const chart = props.patterns;
    return Number(props.roles[0]?.palace || chart?.palaces[0]?.number || 1);
  });
  const current = createMemo(() =>
    props.patterns?.palaces.find((p) => p.number === selected()),
  );
  const roleNames = (n: number) =>
    props.roles
      .filter((r) => r.palace === n)
      .map((r) => r.label)
      .join("、");
  const sources = (items: Source[]) =>
    [
      ...new Set(
        items.map((x) => `${x.sectionId} · 正文${x.printedPages.join("、")}页`),
      ),
    ].join("；");
  const constraints = createMemo(() => {
    if (!current()) return [];
    const p = current(),
      out = p.pressure ? [`${p.door}门克宫，门迫`] : [];
    for (const s of p.stemConditions) {
      if (s.instrumentPunishment)
        out.push(
          `${s.text}临本仪刑支宫${s.isChiefInstrument ? "（本旬旬首仪）" : ""}`,
        );
      if (s.modernQiTomb) out.push(`${s.text}临主本三奇墓宫`);
      if (s.qiPalaceControl) out.push(`${s.text}受宫五行所克`);
      for (const e of s.qiEarthControls) out.push(`${s.text}遇${e.text}所克`);
    }
    return out;
  });

  return (
    <>
      <Show when={props.patterns && current()}>
        <details
          data-s-qimenpatternstudy=""
          class={["qm-patterns", sx.qmPatterns]}
        >
          <summary data-s-qimenpatternstudy="">{"十干组合与完整格局"}</summary>
          <p data-s-qimenpatternstudy="">{props.patterns.basis}</p>
          <For each={props.patterns.global}>
            {(g) => (
              <article data-s-qimenpatternstudy="" class="qm-pattern-global">
                <h4 data-s-qimenpatternstudy="">{g.name}</h4>
                <p data-s-qimenpatternstudy="">
                  {g.facts.join(" · ")}
                  {"。"}
                  {g.note}
                </p>
                <small data-s-qimenpatternstudy="">{sources([g.source])}</small>
              </article>
            )}
          </For>
          <label data-s-qimenpatternstudy="">
            {"选择宫位核对组合"}
            <select
              data-s-qimenpatternstudy=""
              ref={selectValue(() => selected())}
              onChange={($event) => {
                setSelected(Number($event.currentTarget.value));
              }}
            >
              <For each={props.patterns.palaces}>
                {(p) => (
                  <option data-s-qimenpatternstudy="" value={p.number}>
                    {p.name}
                    {"宫"}
                    {roleNames(p.number) ? " · " + roleNames(p.number) : ""}
                  </option>
                )}
              </For>
            </select>
          </label>
          <h4 data-s-qimenpatternstudy="">
            {current().name}
            {"宫 "}
            <small data-s-qimenpatternstudy="">
              {current().door}
              {"门 · "}
              {current().spirit}
            </small>
          </h4>
          <Show when={constraints().length}>
            <div data-s-qimenpatternstudy="" class="qm-pattern-constraints">
              <span data-s-qimenpatternstudy="">{"本宫需同时考虑"}</span>
              <ul data-s-qimenpatternstudy="">
                <For each={constraints()}>
                  {(x) => <li data-s-qimenpatternstudy="">{x}</li>}
                </For>
              </ul>
              <small data-s-qimenpatternstudy="">
                {"主本129—130页；现代三奇墓与古典附注分开。"}
              </small>
            </div>
          </Show>
          <h5 data-s-qimenpatternstudy="">{"天盘加地盘 · 干叠索引"}</h5>
          <div
            data-s-qimenpatternstudy=""
            class={["qm-pattern-pairs", sx.qmPatternPairs]}
          >
            <For each={current().pairs}>
              {(p) => (
                <article data-s-qimenpatternstudy="">
                  <h5 data-s-qimenpatternstudy="">
                    {p.heaven.text}
                    {" + "}
                    {p.earth.text}
                  </h5>
                  <b data-s-qimenpatternstudy="">{p.name}</b>
                  <small data-s-qimenpatternstudy="">
                    {p.labelKind}
                    {p.aliases.length ? " · 又名" + p.aliases.join("、") : ""}
                  </small>
                  <Show when={p.note}>
                    <p data-s-qimenpatternstudy="">{p.note}</p>
                  </Show>
                  <For each={p.exceptions}>
                    {(x) => (
                      <p
                        data-s-qimenpatternstudy=""
                        class="qm-pattern-exception"
                      >
                        {x}
                        {"；原书基本吉释不能直接沿用。"}
                      </p>
                    )}
                  </For>
                  <small data-s-qimenpatternstudy="">
                    {sources(p.sourceRefs)}
                  </small>
                </article>
              )}
            </For>
          </div>
          <h5 data-s-qimenpatternstudy="">{"完整组成 · 已满足的位置条件"}</h5>
          <Show when={!current().groups.length}>
            <p data-s-qimenpatternstudy="">
              {"本宫未满足本版登记的完整组合条件。"}
            </p>
          </Show>
          <For each={current().groups}>
            {(g) => (
              <article data-s-qimenpatternstudy="" class="qm-pattern-group">
                <h4 data-s-qimenpatternstudy="">{g.names.join(" / ")}</h4>
                <small data-s-qimenpatternstudy="">{g.assessment}</small>
                <p data-s-qimenpatternstudy="">{g.factText.join(" · ")}</p>
                <Show when={g.names.length > 1}>
                  <p data-s-qimenpatternstudy="">
                    {"以上名称共用同一组位置依据，合并为一项。"}
                  </p>
                </Show>
                <Show when={g.pairIds.length}>
                  <p data-s-qimenpatternstudy="">
                    {"与上方干叠共用基础条件，不能重复累加。"}
                  </p>
                </Show>
                <For each={g.notes}>
                  {(x) => <p data-s-qimenpatternstudy="">{x}</p>}
                </For>
                <For each={g.exceptions}>
                  {(x) => (
                    <p data-s-qimenpatternstudy="" class="qm-pattern-exception">
                      {x}
                      {"；已触发原书忌项。"}
                    </p>
                  )}
                </For>
                <small data-s-qimenpatternstudy="">
                  {sources(g.sourceRefs)}
                </small>
              </article>
            )}
          </For>
          <For each={current().limitations}>
            {(x) => (
              <p data-s-qimenpatternstudy="" class="qm-pattern-exception">
                {x}
              </p>
            )}
          </For>
          <details
            data-s-qimenpatternstudy=""
            class={["qm-pattern-checks", sx.qmPatternChecks]}
          >
            <summary data-s-qimenpatternstudy="">{"九遁条件逐项核对"}</summary>
            <For each={current().nineDun}>
              {(d) => (
                <article data-s-qimenpatternstudy="">
                  <h5 data-s-qimenpatternstudy="">
                    {d.name}
                    {" · "}
                    {d.met ? "条件齐备" : "条件未齐"}
                  </h5>
                  <For each={d.variants}>
                    {(v, i) => (
                      <p data-s-qimenpatternstudy="">
                        {d.variants.length > 1 ? "取法" + (i() + 1) + "：" : ""}
                        {"需"}
                        {v.required.join("、")}
                        {"；"}
                        {v.missing.length
                          ? "尚缺" + v.missing.join("、")
                          : "本宫条件齐备"}
                        {"。"}
                      </p>
                    )}
                  </For>
                </article>
              )}
            </For>
          </details>
          <p data-s-qimenpatternstudy="" class="qm-pattern-foot">
            {props.patterns.boundary}
          </p>
          <small data-s-qimenpatternstudy="">
            {props.patterns.version}
            <br data-s-qimenpatternstudy="" />
            {props.patterns.coverage}
          </small>
        </details>
      </Show>
    </>
  );
}
