import { sx } from "./ZiweiFeixingReview.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import { derived } from "../state";
import ZiweiFeixingLuJiMeeting from "./ZiweiFeixingLuJiMeeting.tsx";
import ZiweiFeixingRoles from "./ZiweiFeixingRoles.tsx";
import ZiweiFeixingChain from "./ZiweiFeixingChain.tsx";
import ZiweiFeixingProfileLu from "./ZiweiFeixingProfileLu.tsx";
import { buildFeixingGraph, traceFeixingJi } from "../ziweiFeixing.js";
import "./ZiweiFeixingReview.css";
export default function ZiweiFeixingReview(incoming: any = {}) {
  const props = merge({ initialProfile: "family" }, incoming);
  const graph = derived<Record<string, any>>(() =>
    buildFeixingGraph(props.candidate),
  );
  const trace = derived(() => traceFeixingJi(graph.value, props.branchIndex));
  const edges = derived(() =>
    graph.value.edges.filter((e) => e.fromBranchIndex === props.branchIndex),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <section
        data-s-ziweifeixingreview=""
        aria-label="飞星网页教学复核"
        class={["zf-review", sx.zfReview]}
      >
        <header data-s-ziweifeixingreview="">
          <p data-s-ziweifeixingreview="">{"独立来源 · 飞化路径"}</p>
          <h4 data-s-ziweifeixingreview="">{"从直接飞化，继续核对转忌。"}</h4>
        </header>
        <p data-s-ziweifeixingreview="">
          {graph.value.basis || graph.value.reason}
        </p>
        <p data-s-ziweifeixingreview="" class="zf-note">
          {
            "来源为张世贤网站的梁氏飞星教学；不等同于梁若瑜本人著作已逐页核定。下方使用网页十干表，上方仍显示当前排盘所选四化表。"
          }
        </p>
        <Show when={graph.value.frame}>
          <details data-s-ziweifeixingreview="">
            <summary data-s-ziweifeixingreview="">
              {"当前本命的宫序与宫干"}
            </summary>
            <Show
              when={graph.value.frame.status === "held"}
              fallback={
                <Group>
                  <p data-s-ziweifeixingreview="">
                    {"命宫在"}
                    {graph.value.frame.life.branch}
                    {"；十二宫由命宫沿地支逆序排列，宫干从"}
                    {graph.value.frame.tigerStem}
                    {"寅起顺排。以下沿地支子至亥列实际原位。"}
                  </p>
                  <ul data-s-ziweifeixingreview="" class="zf-frame">
                    <For each={graph.value.frame.rows}>
                      {(p) => (
                        <li data-s-ziweifeixingreview="">
                          {p.name}
                          {" · "}
                          {p.stem}
                          {p.branch}
                        </li>
                      )}
                    </For>
                  </ul>
                  <Show
                    when={graph.value.frame.year.status === "ready"}
                    fallback={
                      <p data-s-ziweifeixingreview="" role="status">
                        {graph.value.frame.year.reason}
                        <Show when={graph.value.frame.year.expectedTigerStem}>
                          <Group>
                            {" 已采用"}
                            {graph.value.frame.year.yearStem}
                            {"年干应起"}
                            {graph.value.frame.year.expectedTigerStem}
                            {"寅，当前为"}
                            {graph.value.frame.year.actualTigerStem}
                            {"寅。"}
                          </Group>
                        </Show>
                      </p>
                    }
                  >
                    <p data-s-ziweifeixingreview="">
                      {"本盘已采用"}
                      {graph.value.frame.year.yearStem}
                      {"年干，对应"}
                      {graph.value.frame.year.expectedTigerStem}
                      {"寅；与当前寅首相同。"}
                    </p>
                  </Show>
                  <p data-s-ziweifeixingreview="" class="zf-note">
                    {graph.value.frame.boundary}
                  </p>
                </Group>
              }
            >
              <p data-s-ziweifeixingreview="" role="status">
                {graph.value.frame.reason}
              </p>
            </Show>
            <p data-s-ziweifeixingreview="" class="zf-note">
              {"借用盘面依据："}
              <a
                data-s-ziweifeixingreview=""
                href={graph.value.frame.source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {graph.value.frame.source.title}
              </a>
              {" · "}
              {graph.value.frame.source.locator}
              {"。"}
              {graph.value.frame.source.identity}
            </p>
          </details>
        </Show>
        <Show when={graph.value.status === "ready"}>
          <Group>
            <details data-s-ziweifeixingreview="">
              <summary data-s-ziweifeixingreview="">
                {"网页十干表下，本宫四化去向"}
              </summary>
              <For each={edges.value}>
                {(e) => (
                  <p data-s-ziweifeixingreview="">
                    {route(e)}
                    <Show when={e.self}>
                      <span data-s-ziweifeixingreview="">{" · 本宫自化"}</span>
                    </Show>
                  </p>
                )}
              </For>
              <Show
                when={!graph.value.differences.length}
                fallback={
                  <For each={graph.value.differences}>
                    {(d) => (
                      <p data-s-ziweifeixingreview="">
                        {d.palace}
                        {d.stem}
                        {"干化"}
                        {d.kind}
                        {"：网页表为"}
                        {d.reference}
                        {"，当前表为"}
                        {d.current}
                        {"。"}
                      </p>
                    )}
                  </For>
                }
              >
                <p data-s-ziweifeixingreview="">
                  {"本次所比较的宫干四化，与当前排盘采用的表相同。"}
                </p>
              </Show>
            </details>
            <details data-s-ziweifeixingreview="">
              <summary data-s-ziweifeixingreview="">
                {"逐步展开本宫的直接转忌路径"}
              </summary>
              <p data-s-ziweifeixingreview="">
                {
                  "从当前宫位化忌的落点，接着查该落点宫干的化忌去向。这里只连续查看直接去向，不把全部会入都当作已经成立的追忌。"
                }
              </p>
              <Show when={trace.value.status === "held"}>
                <p data-s-ziweifeixingreview="">{trace.value.reason}</p>
              </Show>
              <ol data-s-ziweifeixingreview="">
                <For each={trace.value.steps}>
                  {(s, i) => (
                    <li data-s-ziweifeixingreview="">
                      <h5 data-s-ziweifeixingreview="">
                        {"第"}
                        {i() + 1}
                        {"步 · "}
                        {route(s.edge)}
                      </h5>
                      <Show when={s.edge.self}>
                        <p data-s-ziweifeixingreview="">
                          {"本步为本宫自化，停止后续展开。"}
                        </p>
                      </Show>
                      <details data-s-ziweifeixingreview="">
                        <summary data-s-ziweifeixingreview="">
                          {"查看此落点的其他会入与对宫事实"}
                        </summary>
                        <Show
                          when={s.natal.length}
                          fallback={
                            <Show
                              when={!graph.value.natal.length}
                              fallback={
                                <p data-s-ziweifeixingreview="">
                                  {"按网页表的生年忌未落此宫。"}
                                </p>
                              }
                            >
                              <p data-s-ziweifeixingreview="">
                                {graph.value.frame?.year.status === "held"
                                  ? graph.value.frame.year.reason
                                  : "生年四化资料不足，暂不复核生年忌。"}
                              </p>
                            </Show>
                          }
                        >
                          <p data-s-ziweifeixingreview="">
                            {"按网页表的生年忌："}
                            {s.natal.map(route).join("；")}
                            {"。"}
                          </p>
                        </Show>
                        <Show when={s.life.length}>
                          <p data-s-ziweifeixingreview="">
                            {"另见命宫化忌："}
                            {s.life.map(route).join("；")}
                            {"。"}
                          </p>
                        </Show>
                        <For each={s.incoming}>
                          {(e) => (
                            <p data-s-ziweifeixingreview="">
                              {"其他宫干会入："}
                              {route(e)}
                              {"。"}
                            </p>
                          )}
                        </For>
                        <Show when={!s.incoming.length}>
                          <p data-s-ziweifeixingreview="">
                            {"未见其他宫干化忌直接入此落点。"}
                          </p>
                        </Show>
                        <For each={s.opposite}>
                          {(e) => (
                            <p data-s-ziweifeixingreview="">
                              {"对宫的直接会入："}
                              {route(e)}
                              {"。"}
                            </p>
                          )}
                        </For>
                        <p data-s-ziweifeixingreview="" class="zf-note">
                          {
                            "这是关系清单。体用选择、是否构成追忌、路径汇合与取舍仍需进一步核定，不在这里累加忌数。"
                          }
                        </p>
                      </details>
                    </li>
                  )}
                </For>
              </ol>
              <p data-s-ziweifeixingreview="" class="zf-stop">
                {trace.value.reason}
              </p>
            </details>
            <ZiweiFeixingLuJiMeeting
              graph={graph.value}
              branchIndex={props.branchIndex}
            />
            <ZiweiFeixingChain
              graph={graph.value}
              branchIndex={props.branchIndex}
            />
            <Show
              when={[
                "career-achievement",
                "study",
                "family-background",
                "earned-wealth",
              ].includes(props.initialProfile)}
            >
              <ZiweiFeixingProfileLu
                graph={graph.value}
                profileId={props.initialProfile}
              />
            </Show>
            <ZiweiFeixingRoles
              graph={graph.value}
              initialProfile={props.initialProfile}
            />
            <p data-s-ziweifeixingreview="" class="zf-note">
              {graph.value.boundary}
            </p>
          </Group>
        </Show>
        <p data-s-ziweifeixingreview="" class="zf-note">
          {"依据："}
          <For each={graph.value.sources}>
            {(s) => (
              <a
                data-s-ziweifeixingreview=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
            )}
          </For>
          {"。网页核对日期：2026-11-28。"}
        </p>
      </section>
    </>
  );
}
