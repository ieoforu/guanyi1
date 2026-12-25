import { sx } from "./ZiweiFeixingLuJiMeeting.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingLuJiMeeting } from "../ziweiFeixingLuJiMeeting.js";
import "./ZiweiFeixingLuJiMeeting.css";
export default function ZiweiFeixingLuJiMeeting(incoming: any = {}) {
  const props = incoming;
  const selected = derived(
    () =>
      props.graph.edges.find((e) => e.fromBranchIndex === props.branchIndex)
        ?.from,
  );
  const r = derived(() =>
    reviewFeixingLuJiMeeting(
      props.graph,
      selected.value
        ? {
            palaces: [selected.value],
          }
        : {},
    ),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <details
        data-s-ziweifeixinglujimeeting=""
        class={["zf-lu-ji", sx.zfLuJi]}
      >
        <summary data-s-ziweifeixinglujimeeting="">
          {"禄与忌是否同曜：直接来源分别核对"}
        </summary>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixinglujimeeting="">
                {"本次保留"}
                {selected.value || "全盘"}
                {
                  "作为直接来源或共同落点的关系。生年和禄转忌运输不作为本项的另一宫干来源。"
                }
              </p>
              <Show when={!r.value.matches.length}>
                <p data-s-ziweifeixinglujimeeting="">
                  {
                    "当前直接宫干范围未列出同宫同曜交会，不据此排除其他完整联系。"
                  }
                </p>
              </Show>
              <For each={r.value.matches}>
                {(m) => (
                  <article data-s-ziweifeixinglujimeeting="">
                    <h5 data-s-ziweifeixinglujimeeting="">
                      {m.star}
                      {" · "}
                      {m.landing}
                    </h5>
                    <p data-s-ziweifeixinglujimeeting="">
                      {route(m.lu)}
                      {"。"}
                    </p>
                    <p data-s-ziweifeixinglujimeeting="">
                      {route(m.ji)}
                      {"。"}
                    </p>
                    <ul data-s-ziweifeixinglujimeeting="">
                      <li data-s-ziweifeixinglujimeeting="">
                        {"化禄来源"}
                        {m.groups.luFrom.name}
                        {"："}
                        {m.groups.luFrom.label}
                      </li>
                      <li data-s-ziweifeixinglujimeeting="">
                        {"化忌来源"}
                        {m.groups.jiFrom.name}
                        {"："}
                        {m.groups.jiFrom.label}
                      </li>
                      <li data-s-ziweifeixinglujimeeting="">
                        {"共同落点"}
                        {m.groups.landing.name}
                        {"："}
                        {m.groups.landing.label}
                      </li>
                    </ul>
                    <Show when={m.selfExits.length}>
                      <p data-s-ziweifeixinglujimeeting="">
                        {
                          "本组含本宫自化出口，原边身份保留；出口及后续取舍另核，不由交会直接确定得失。"
                        }
                      </p>
                    </Show>
                  </article>
                )}
              </For>
              <Show when={r.value.samePalaceOtherStars.length}>
                <details data-s-ziweifeixinglujimeeting="">
                  <summary data-s-ziweifeixinglujimeeting="">
                    {"同宫异曜为何没有算作本项交会"}
                  </summary>
                  <ul data-s-ziweifeixinglujimeeting="">
                    <For each={r.value.samePalaceOtherStars}>
                      {(m) => (
                        <li data-s-ziweifeixinglujimeeting="">
                          {route(m.lu)}
                          {"；"}
                          {route(m.ji)}
                          {"。同宫但星曜不同，不替代同曜条件。"}
                        </li>
                      )}
                    </For>
                  </ul>
                </details>
              </Show>
              <p data-s-ziweifeixinglujimeeting="">
                <a
                  data-s-ziweifeixinglujimeeting=""
                  href={r.value.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {r.value.source.title}
                </a>
                {" · "}
                {r.value.source.locator}
              </p>
              <p data-s-ziweifeixinglujimeeting="">
                {"我他分类另据："}
                <a
                  data-s-ziweifeixinglujimeeting=""
                  href={r.value.classificationSource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {r.value.classificationSource.title}
                </a>
                {"。这里只显示分类，不新增事件判断。"}
              </p>
            </Group>
          }
        >
          <p data-s-ziweifeixinglujimeeting="">{r.value.reason}</p>
        </Show>
        <p data-s-ziweifeixinglujimeeting="">{r.value.boundary}</p>
      </details>
    </>
  );
}
