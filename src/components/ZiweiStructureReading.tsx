import { sx } from "./ZiweiStructureReading.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { inspectZiweiStructures } from "../ziweiStructures.js";
import "./ZiweiStructureReading.css";
export default function ZiweiStructureReading(incoming: any = {}) {
  const props = incoming;
  const result = derived(() =>
    inspectZiweiStructures(props.chart, props.branchIndex),
  );

  return (
    <>
      <section
        data-s-ziweistructurereading=""
        aria-label="组合条件解读"
        class={["zs-reading", sx.zsReading]}
      >
        <h4 data-s-ziweistructurereading="">{"这座宫位的星系联系"}</h4>
        <Show
          when={result.value.status === "held"}
          fallback={
            <Group>
              <Show when={!result.value.matches.length}>
                <p data-s-ziweistructurereading="">
                  {
                    "当前登记的组合条件未在本宫及相应关联范围内齐备。仍可按上方星曜与三方四正逐项阅读。"
                  }
                </p>
              </Show>
              <For each={result.value.matches}>
                {(r) => (
                  <article data-s-ziweistructurereading="">
                    <header data-s-ziweistructurereading="">
                      <h5 data-s-ziweistructurereading="">{r.name}</h5>
                      <span data-s-ziweistructurereading="">
                        {r.scopeLabel}
                      </span>
                    </header>
                    <p data-s-ziweistructurereading="">{r.interpretation}</p>
                    <p data-s-ziweistructurereading="" class="zs-evidence">
                      {"位置依据："}
                      {r.evidence
                        .map(
                          (s) =>
                            s.name + "在" + s.palace + "（" + s.branch + "）",
                        )
                        .join("；")}
                      {"。"}
                    </p>
                    <Show when={r.constraints.length}>
                      <p data-s-ziweistructurereading="" class="zs-constraint">
                        {"同一检查范围还见"}
                        {r.constraints
                          .map(
                            (s) =>
                              s.name +
                              (s.mutagen === "忌" ? "化忌" : "") +
                              "在" +
                              s.palace,
                          )
                          .join("、")}
                        {"。组合位置成立，与这些制约信息分别保留。"}
                      </p>
                    </Show>
                    <details data-s-ziweistructurereading="">
                      <summary data-s-ziweistructurereading="">
                        {"查看成立条件与出处"}
                      </summary>
                      <p data-s-ziweistructurereading="">{r.definitionNote}</p>
                      <For each={r.coLocated}>
                        {(p) => (
                          <p data-s-ziweistructurereading="">
                            {p.stars.join("、")}
                            {"原位同度于"}
                            {p.palace}
                            {"（"}
                            {p.branch}
                            {"）；保留这一来源宫位。"}
                          </p>
                        )}
                      </For>
                      <p data-s-ziweistructurereading="">
                        {"位置术语参考："}
                        <a
                          data-s-ziweistructurereading=""
                          href={r.terminologySource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {r.terminologySource.title}
                        </a>
                        {"，PDF 第107—108页；与印本版次对应未核。"}
                      </p>
                      <ul data-s-ziweistructurereading="">
                        <For each={r.conditions}>
                          {(c) => (
                            <li data-s-ziweistructurereading="">
                              {c.label}
                              {"："}
                              {c.fact}
                            </li>
                          )}
                        </For>
                      </ul>
                      <p data-s-ziweistructurereading="">
                        {r.nature}
                        {"。参考"}
                        <a
                          data-s-ziweistructurereading=""
                          href={r.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {r.source.title}
                        </a>
                        {"；不认定为特定作者完整格局断法。"}
                      </p>
                    </details>
                  </article>
                )}
              </For>
              <details data-s-ziweistructurereading="">
                <summary data-s-ziweistructurereading="">
                  {"查看未齐备的其他组合条件"}
                </summary>
                <ul data-s-ziweistructurereading="">
                  <For
                    each={result.value.rules.filter(
                      (r) => r.status !== "matched",
                    )}
                  >
                    {(r) => (
                      <li data-s-ziweistructurereading="">
                        {r.name}
                        {"："}
                        {r.conditions
                          .filter((c) => c.status === "not-met")
                          .map((c) => c.label)
                          .join("、")}
                        {"未满足。"}
                      </li>
                    )}
                  </For>
                </ul>
              </details>
            </Group>
          }
        >
          <p data-s-ziweistructurereading="" role="status">
            {result.value.reason}
          </p>
        </Show>
      </section>
    </>
  );
}
