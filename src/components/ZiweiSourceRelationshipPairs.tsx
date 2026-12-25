import { sx } from "./ZiweiSourceRelationshipPairs.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangRelationshipPairs } from "../ziweiWangRelationshipPairs.js";
import { wangReferencedPairMemberText } from "../ziweiWangReferencedPairs.js";
import "./ZiweiSourceRelationshipPairs.css";
export default function ZiweiSourceRelationshipPairs(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewWangRelationshipPairs(props.chart, props.branchIndex),
  );

  return (
    <>
      <Show when={report.value.status !== "not-applicable"}>
        <details
          data-s-ziweisourcerelationshippairs=""
          aria-label="关系宫位的对星单见核对"
          class={"zrp " + sx.zrp}
        >
          <summary data-s-ziweisourcerelationshippairs="">
            {"关系宫位的对星：只见一颗，还是两星齐见"}
          </summary>
          <Show
            when={report.value.status === "held"}
            fallback={
              <Group>
                <p data-s-ziweisourcerelationshippairs="">
                  {"以"}
                  {report.value.anchor.name}
                  {"（"}
                  {report.value.anchor.ganzhi}
                  {
                    "）为入口，检查本宫与三方四正；范围中的空宫逐宫核对完整对宫参照。原位清楚但没有进入本范围，与资料缺失分别显示。"
                  }
                </p>
                <For each={report.value.rows}>
                  {(r) => (
                    <article data-s-ziweisourcerelationshippairs="">
                      <h5 data-s-ziweisourcerelationshippairs="">
                        {r.stars.join("、")}
                        {" · "}
                        {r.label}
                      </h5>
                      <p data-s-ziweisourcerelationshippairs="">{r.reason}</p>
                      <ul data-s-ziweisourcerelationshippairs="">
                        <For each={r.members}>
                          {(s) => (
                            <li data-s-ziweisourcerelationshippairs="">
                              {wangReferencedPairMemberText(s)}
                              <Show when={s.brightness || s.mutagen}>
                                <small data-s-ziweisourcerelationshippairs="">
                                  {[
                                    s.brightness
                                      ? "原星庙旺：" + s.brightness
                                      : "",
                                    s.mutagen ? "生年化" + s.mutagen : "",
                                  ]
                                    .filter(Boolean)
                                    .join("；")}
                                  {"。"}
                                </small>
                              </Show>
                            </li>
                          )}
                        </For>
                      </ul>
                      <Show when={r.missingStars.length}>
                        <p data-s-ziweisourcerelationshippairs="">
                          {"清单缺少："}
                          {r.missingStars.join("、")}
                          {"；不视为只见另一颗。"}
                        </p>
                      </Show>
                      <Show when={r.duplicateStars.length}>
                        <p data-s-ziweisourcerelationshippairs="">
                          {"位置重复："}
                          {r.duplicateStars.join("、")}
                          {"；不任选一颗作为对应。"}
                        </p>
                      </Show>
                    </article>
                  )}
                </For>
              </Group>
            }
          >
            <p data-s-ziweisourcerelationshippairs="">{report.value.reason}</p>
          </Show>
          <p data-s-ziweisourcerelationshippairs="">{report.value.boundary}</p>
          <p data-s-ziweisourcerelationshippairs="">
            {"依据："}
            <a
              data-s-ziweisourcerelationshippairs=""
              href={report.value.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {report.value.source.title}
            </a>
            {
              "，PDF第134、136页；范围与空宫路径另据第107—108、116—118页，与印本版次对应未核。"
            }
          </p>
        </details>
      </Show>
    </>
  );
}
