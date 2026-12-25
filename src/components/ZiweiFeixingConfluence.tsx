import { sx } from "./ZiweiFeixingConfluence.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingConfluence } from "../ziweiFeixingConfluence.js";
import "./ZiweiFeixingConfluence.css";
export default function ZiweiFeixingConfluence(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingConfluence(props.graph, props.roles),
  );
  const labels = (origins) =>
    origins.map((o) => o.labels.join("／")).join("；");
  const route = (e) =>
    `${e.from}${e.fromBranch ? "（" + e.fromBranch + "）" : ""}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <details
        data-s-ziweifeixingconfluence=""
        class={"zf-confluence " + sx.zfConfluence}
      >
        <summary data-s-ziweifeixingconfluence="">
          {"来源与转运分开核对：在哪里相遇"}
        </summary>
        <p data-s-ziweifeixingconfluence="">
          {
            "同一来源经过多个宫位，仍保留原来的来源身份。下列整理仅依据当前直接路径，用于复查来源及路段，尚不等同于完整追忌判法。"
          }
        </p>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <For each={report.value.warnings}>
                {(w) => (
                  <p data-s-ziweifeixingconfluence="">
                    {"资料提示："}
                    {w}
                  </p>
                )}
              </For>
              <details data-s-ziweifeixingconfluence="">
                <summary data-s-ziweifeixingconfluence="">
                  {"本次纳入的原始来源及停止原因"}
                </summary>
                <For each={report.value.origins}>
                  {(o) => (
                    <article data-s-ziweifeixingconfluence="">
                      <h5 data-s-ziweifeixingconfluence="">
                        {o.labels.join("／")}
                      </h5>
                      <p data-s-ziweifeixingconfluence="">
                        {"原始关系："}
                        {route(o.edge)}
                        {"。"}
                      </p>
                      <p data-s-ziweifeixingconfluence="">{o.stop}</p>
                    </article>
                  )}
                </For>
              </details>
              <Show when={report.value.selfExits.length}>
                <details data-s-ziweifeixingconfluence="">
                  <summary data-s-ziweifeixingconfluence="">
                    {"自化忌只作停止出口，不新增来源"}
                  </summary>
                  <For each={report.value.selfExits}>
                    {(x) => (
                      <article data-s-ziweifeixingconfluence="">
                        <p data-s-ziweifeixingconfluence="">
                          {route(x.edge)}
                          {"。"}
                        </p>
                        <Show when={x.labels.length}>
                          <p data-s-ziweifeixingconfluence="">
                            {"本宫角色："}
                            {x.labels.join("／")}
                            {"；该自化关系不另列为独立汇入来源。"}
                          </p>
                        </Show>
                        <Show
                          when={x.origins.length}
                          fallback={
                            <p data-s-ziweifeixingconfluence="">
                              {
                                "本次未纳入其他来源到达此出口；不由此排除完整追忌中的其他联系。"
                              }
                            </p>
                          }
                        >
                          <p data-s-ziweifeixingconfluence="">
                            {"到达该出口的原始来源："}
                            {labels(x.origins)}
                            {"。到此停止，保留原来源身份。"}
                          </p>
                        </Show>
                      </article>
                    )}
                  </For>
                </details>
              </Show>
              <h5 data-s-ziweifeixingconfluence="">{"相同落点的来源"}</h5>
              <For each={report.value.junctions}>
                {(n) => (
                  <p data-s-ziweifeixingconfluence="">
                    {n.name}
                    {"（"}
                    {n.branch}
                    {"）："}
                    {labels(n.origins)}
                    {"。"}
                  </p>
                )}
              </For>
              <Show when={!report.value.junctions.length}>
                <p data-s-ziweifeixingconfluence="">
                  {"本次直接路径未见不同来源到达同一落点。"}
                </p>
              </Show>
              <details data-s-ziweifeixingconfluence="">
                <summary data-s-ziweifeixingconfluence="">
                  {"对宫两侧的来源是否重叠"}
                </summary>
                <For each={report.value.opposites}>
                  {(p, i) => (
                    <article data-s-ziweifeixingconfluence="">
                      <h5 data-s-ziweifeixingconfluence="">
                        {p.left.name}
                        {"（"}
                        {p.left.branch}
                        {"）／"}
                        {p.right.name}
                        {"（"}
                        {p.right.branch}
                        {"）"}
                      </h5>
                      <p data-s-ziweifeixingconfluence="">
                        {"前一侧："}
                        {labels(p.left.origins)}
                        {"。"}
                      </p>
                      <p data-s-ziweifeixingconfluence="">
                        {"后一侧："}
                        {labels(p.right.origins)}
                        {"。"}
                      </p>
                      <Show when={p.shared.length}>
                        <p data-s-ziweifeixingconfluence="">
                          {"两侧共有："}
                          {labels(p.shared)}
                          {"。这些共有来源不因跨过对宫而变成新增来源。"}
                        </p>
                      </Show>
                      <Show
                        when={!p.independent}
                        fallback={
                          <p data-s-ziweifeixingconfluence="">
                            {
                              "两侧包含不同来源；这里只列位置及来源，是否构成完整串连仍需结合体用规则。"
                            }
                          </p>
                        }
                      >
                        <p data-s-ziweifeixingconfluence="">
                          {
                            "这里只见同一来源先后到达两侧，不能据此认定为两路独立会入。"
                          }
                        </p>
                      </Show>
                    </article>
                  )}
                </For>
                <Show when={!report.value.opposites.length}>
                  <p data-s-ziweifeixingconfluence="">
                    {"本次未见已纳入来源分别到达对宫两侧。"}
                  </p>
                </Show>
              </details>
              <details data-s-ziweifeixingconfluence="">
                <summary data-s-ziweifeixingconfluence="">
                  {"哪些转运路段被共同使用"}
                </summary>
                <For
                  each={report.value.segments.filter(
                    (s) => s.originIds.length > 1,
                  )}
                >
                  {(s) => (
                    <article data-s-ziweifeixingconfluence="">
                      <p data-s-ziweifeixingconfluence="">
                        {route(s.edge)}
                        {"。"}
                      </p>
                      <p data-s-ziweifeixingconfluence="">
                        {"沿此路段继续的来源："}
                        {labels(s.origins)}
                        {"。这条路段仅保留一次，不按经过次数增加来源。"}
                      </p>
                    </article>
                  )}
                </For>
                <Show
                  when={
                    !report.value.segments.some((s) => s.originIds.length > 1)
                  }
                >
                  <p data-s-ziweifeixingconfluence="">
                    {"本次没有共同使用的转运路段。"}
                  </p>
                </Show>
              </details>
              <Show when={report.value.excluded.length}>
                <details data-s-ziweifeixingconfluence="">
                  <summary data-s-ziweifeixingconfluence="">
                    {"其他来源为何未纳入这次整理"}
                  </summary>
                  <For each={report.value.excluded}>
                    {(o, i) => (
                      <p data-s-ziweifeixingconfluence="">
                        {o.label}
                        {"："}
                        {o.reason}
                      </p>
                    )}
                  </For>
                </details>
              </Show>
              <p data-s-ziweifeixingconfluence="" class="zf-confluence-note">
                {report.value.boundary}
              </p>
              <p data-s-ziweifeixingconfluence="" class="zf-confluence-note">
                {"来源："}
                <a
                  data-s-ziweifeixingconfluence=""
                  href={report.value.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {report.value.source.title}
                </a>
                {" · "}
                {report.value.source.locator}
                {"。"}
                {report.value.source.identity}
              </p>
            </Group>
          }
        >
          <p data-s-ziweifeixingconfluence="">{report.value.reason}</p>
        </Show>
      </details>
    </>
  );
}
