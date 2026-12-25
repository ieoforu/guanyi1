import { sx } from "./ZiweiTopicAnalysis.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { ZIWEI_SUPPORT_SYMBOLS } from "../data/ziweiSupport.js";
import ZiweiEmptyPalaceReading from "./ZiweiEmptyPalaceReading.tsx";
import "./ZiweiTopicAnalysis.css";
export default function ZiweiTopicAnalysis(incoming: any = {}) {
  const props = incoming;
  const meanings = {
    禄: "资源、投入与增加的传统象意",
    权: "主导、责任与推动的传统象意",
    科: "呈现、名声与条理的传统象意",
    忌: "牵挂、反复与约束的传统象意",
  };

  return (
    <>
      <div data-s-ziweitopicanalysis="" class={["zt-analysis", sx.ztAnalysis]}>
        <section
          data-s-ziweitopicanalysis=""
          class={["zt-structure", sx.ztStructure]}
        >
          <For each={props.report.structures}>
            {(p) => (
              <article data-s-ziweitopicanalysis="">
                <header data-s-ziweitopicanalysis="">
                  <h4 data-s-ziweitopicanalysis="">
                    {p.name}
                    <small data-s-ziweitopicanalysis="">{p.ganzhi}</small>
                  </h4>
                  <span data-s-ziweitopicanalysis="">
                    {p.empty
                      ? "空宫，参照对宫"
                      : p.combination
                        ? "已登记同宫组合"
                        : p.coLocated.length > 1
                          ? "同宫星系"
                          : "本宫主星"}
                  </span>
                </header>
                <Show
                  when={p.combination}
                  fallback={
                    <p data-s-ziweitopicanalysis="">{p.interpretation}</p>
                  }
                >
                  <Group>
                    <p data-s-ziweitopicanalysis="" class="zt-combination-name">
                      {p.combination.name}
                    </p>
                    <p data-s-ziweitopicanalysis="">
                      {p.combination.interpretation}
                    </p>
                    <p data-s-ziweitopicanalysis="" class="zt-note">
                      {"基础象意编排；位置条件及同范围制约在下方展开。"}
                    </p>
                  </Group>
                </Show>
                <Show when={p.emptyReading}>
                  <details data-s-ziweitopicanalysis="">
                    <summary data-s-ziweitopicanalysis="">
                      {"展开本宫与对宫的空宫细读"}
                    </summary>
                    <ZiweiEmptyPalaceReading reading={p.emptyReading} />
                  </details>
                </Show>
                <Show when={p.brightness}>
                  <p data-s-ziweitopicanalysis="" class="zt-states">
                    {"星曜状态 · "}
                    {p.brightness}
                  </p>
                </Show>
              </article>
            )}
          </For>
        </section>
        <section data-s-ziweitopicanalysis="" class="zt-surround">
          <h4 data-s-ziweitopicanalysis="">{"主题主宫的三方四正"}</h4>
          <p data-s-ziweitopicanalysis="">
            <For each={props.report.surrounding}>
              {(p, i) => (
                <span data-s-ziweitopicanalysis="">
                  {i() === 2 ? "对宫" : "三合"}
                  {p.name}
                  {"（"}
                  {p.ganzhi}
                  {"）："}
                  {p.majorStars.map((s) => s.name).join("、") || "无十四主星"}
                  {i() < 2 ? "；" : "。"}
                </span>
              )}
            </For>
          </p>
          <p data-s-ziweitopicanalysis="" class="zt-note">
            {"同宫与会照分别看；空宫参照对宫，不把星曜搬入本宫。"}
          </p>
        </section>
        <Show when={props.report.combinations}>
          <details data-s-ziweitopicanalysis="" class="zt-combinations">
            <summary data-s-ziweitopicanalysis="">
              {"本主题的组合依据与同范围制约"}
            </summary>
            <Show
              when={props.report.combinations.status !== "ready"}
              fallback={
                <Show when={!props.report.combinations.groups.length}>
                  <p data-s-ziweitopicanalysis="">
                    {
                      "所列主题宫位未满足当前登记的组合位置条件；这不代表没有其他星系关系。"
                    }
                  </p>
                </Show>
              }
            >
              <p data-s-ziweitopicanalysis="" role="status">
                {props.report.combinations.reason}
              </p>
            </Show>
            <For each={props.report.combinations.groups}>
              {(g) => (
                <article data-s-ziweitopicanalysis="">
                  <h4 data-s-ziweitopicanalysis="">{g.name}</h4>
                  <Show when={g.relation !== "same"}>
                    <p data-s-ziweitopicanalysis="">{g.interpretation}</p>
                  </Show>
                  <p data-s-ziweitopicanalysis="">
                    {"原位星曜："}
                    {g.evidence
                      .map(
                        (s) =>
                          s.name + "在" + s.palace + "（" + s.branch + "）",
                      )
                      .join("；")}
                    {"。"}
                  </p>
                  <p data-s-ziweitopicanalysis="" class="zt-note">
                    {"阅读入口："}
                    {g.references
                      .map((r) => r.palace + "（" + r.scopeLabel + "）")
                      .join("、")}
                    {"。同一组星曜的多条路径合并展示，不另加次数。"}
                  </p>
                  <Show
                    when={g.constraints.length}
                    fallback={
                      <p data-s-ziweitopicanalysis="" class="zt-note">
                        {
                          "这些检查范围内未见本组煞曜或生年化忌，不据此认定其他条件均已成立。"
                        }
                      </p>
                    }
                  >
                    <p data-s-ziweitopicanalysis="" class="zt-constraint">
                      {"这些检查范围内还见"}
                      {g.constraints
                        .map(
                          (s) =>
                            s.name +
                            (s.mutagen === "忌" ? "化忌" : "") +
                            "在" +
                            s.palace,
                        )
                        .join("、")}
                      {"。位置成立与制约并存，分别核对，不互相抵消。"}
                    </p>
                  </Show>
                  <details data-s-ziweitopicanalysis="">
                    <summary data-s-ziweitopicanalysis="">
                      {"逐个入口查看位置条件"}
                    </summary>
                    <p data-s-ziweitopicanalysis="">{g.definitionNote}</p>
                    <p data-s-ziweitopicanalysis="">
                      {"位置术语参考："}
                      <a
                        data-s-ziweitopicanalysis=""
                        href={g.terminologySource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {g.terminologySource.title}
                      </a>
                      {"，PDF 第107—108页；与印本版次对应未核。"}
                    </p>
                    <For each={g.references}>
                      {(r) => (
                        <section data-s-ziweitopicanalysis="">
                          <h5 data-s-ziweitopicanalysis="">
                            {r.palace}
                            {" · "}
                            {r.scopeLabel}
                          </h5>
                          <For each={r.coLocated}>
                            {(p) => (
                              <p data-s-ziweitopicanalysis="">
                                {p.stars.join("、")}
                                {"原位同度于"}
                                {p.palace}
                                {"（"}
                                {p.branch}
                                {"）。"}
                              </p>
                            )}
                          </For>
                          <ul data-s-ziweitopicanalysis="">
                            <For each={r.conditions}>
                              {(c) => (
                                <li data-s-ziweitopicanalysis="">
                                  {c.label}
                                  {"："}
                                  {c.fact}
                                </li>
                              )}
                            </For>
                          </ul>
                          <Show
                            when={g.constraints.some((s) =>
                              s.seenFrom.some((a) => a.palace === r.palace),
                            )}
                          >
                            <p data-s-ziweitopicanalysis="" class="zt-note">
                              {"本范围制约："}
                              {g.constraints
                                .filter((s) =>
                                  s.seenFrom.some((a) => a.palace === r.palace),
                                )
                                .map(
                                  (s) =>
                                    s.name +
                                    (s.mutagen === "忌" ? "化忌" : "") +
                                    "在" +
                                    s.palace,
                                )
                                .join("、")}
                              {"。"}
                            </p>
                          </Show>
                        </section>
                      )}
                    </For>
                  </details>
                  <p data-s-ziweitopicanalysis="" class="zt-note">
                    {g.nature}
                    {"。参考"}
                    <a
                      data-s-ziweitopicanalysis=""
                      href={g.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {g.source.title}
                    </a>
                    {"。"}
                  </p>
                </article>
              )}
            </For>
            <p data-s-ziweitopicanalysis="" class="zt-note">
              {props.report.combinations.boundary}
            </p>
          </details>
        </Show>
        <Show when={props.report.natal.length}>
          <section data-s-ziweitopicanalysis="" class="zt-natal">
            <h4 data-s-ziweitopicanalysis="">{"生年四化落在这些主题宫位"}</h4>
            <dl data-s-ziweitopicanalysis="">
              <For each={props.report.natal}>
                {(s) => (
                  <div data-s-ziweitopicanalysis="">
                    <dt data-s-ziweitopicanalysis="">
                      {s.star}
                      {"化"}
                      {s.kind}
                      <small data-s-ziweitopicanalysis="">
                        {s.palace}
                        {" · "}
                        {s.branch}
                      </small>
                    </dt>
                    <dd data-s-ziweitopicanalysis="">
                      {meanings[s.kind]}
                      {"，需结合这座宫位的星系及其他层次理解。"}
                    </dd>
                  </div>
                )}
              </For>
            </dl>
          </section>
        </Show>
        <div data-s-ziweitopicanalysis="" class={["zt-balance", sx.ztBalance]}>
          <section data-s-ziweitopicanalysis="">
            <h4 data-s-ziweitopicanalysis="">{"辅助信息"}</h4>
            <Show
              when={props.report.helps.length}
              fallback={
                <p data-s-ziweitopicanalysis="">
                  {"所列主题宫位中未见这组辅助星，仍需把主星与其他宫位一起看。"}
                </p>
              }
            >
              <Group>
                <For each={props.report.helps}>
                  {(s) => (
                    <p data-s-ziweitopicanalysis="">
                      <strong data-s-ziweitopicanalysis="">
                        {s.star}
                        {" · "}
                        {s.palace}
                      </strong>
                      {ZIWEI_SUPPORT_SYMBOLS[s.star]?.text ||
                        "需要结合主星、宫位与其他层次理解。"}
                    </p>
                  )}
                </For>
              </Group>
            </Show>
          </section>
          <section data-s-ziweitopicanalysis="">
            <h4 data-s-ziweitopicanalysis="">{"制约与需要再看的部分"}</h4>
            <Show
              when={props.report.tensions.length}
              fallback={
                <p data-s-ziweitopicanalysis="">
                  {"所列主题宫位中未见这组煞曜，不据此认定主题没有现实困难。"}
                </p>
              }
            >
              <Group>
                <For each={props.report.tensions}>
                  {(s) => (
                    <p data-s-ziweitopicanalysis="">
                      <strong data-s-ziweitopicanalysis="">
                        {s.star}
                        {" · "}
                        {s.palace}
                      </strong>
                      {ZIWEI_SUPPORT_SYMBOLS[s.star]?.text ||
                        "需核对同宫与会照结构，不单独推断结果。"}
                    </p>
                  )}
                </For>
              </Group>
            </Show>
          </section>
        </div>
        <details
          data-s-ziweitopicanalysis=""
          class={["zt-reasoning", sx.ztReasoning]}
        >
          <summary data-s-ziweitopicanalysis="">{"展开本次论盘顺序"}</summary>
          <ol data-s-ziweitopicanalysis="">
            <For each={props.report.reasoning}>
              {(step) => (
                <li data-s-ziweitopicanalysis="">
                  <h4 data-s-ziweitopicanalysis="">{step.name}</h4>
                  <p data-s-ziweitopicanalysis="">{step.text}</p>
                </li>
              )}
            </For>
          </ol>
          <p data-s-ziweitopicanalysis="" class="zt-note">
            {
              "这是观易的结构阅读流程。组合的事件解释规则尚不齐全时，不补造具体结果与日期。"
            }
          </p>
        </details>
        <p data-s-ziweitopicanalysis="" class="zt-source">
          {"基础象意参考"}
          <a
            data-s-ziweitopicanalysis=""
            href="https://docs.iztro.com/learn/major-star"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"十四主星"}
          </a>
          {"与"}
          <a
            data-s-ziweitopicanalysis=""
            href="https://docs.iztro.com/learn/minor-star"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"十四辅星"}
          </a>
          {"；位置按本盘所选规则计算。"}
        </p>
      </div>
    </>
  );
}
