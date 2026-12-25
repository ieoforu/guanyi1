import { sx } from "./ZiweiCareerSourceReading.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { cell, derived, observe } from "../state";
import { buildFeixingGraph } from "../ziweiFeixing.js";
import { readFeixingCareerPower } from "../ziweiFeixingCareer.js";
import { compareFeixingCareerCandidates } from "../ziweiFeixingCareerSensitivity.js";
import ZiweiCareerLuReading from "./ZiweiCareerLuReading.tsx";
import "./ZiweiCareerSourceReading.css";
export default function ZiweiCareerSourceReading(incoming: any = {}) {
  const props = incoming;
  const result = derived(() =>
    readFeixingCareerPower(buildFeixingGraph(props.candidate)),
  );
  const comparison = cell(null);
  observe(
    () => props.packet,
    () => {
      comparison.value = null;
    },
  );
  function compare() {
    comparison.value = compareFeixingCareerCandidates(props.packet);
  }
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
  const statusName = (f) =>
    f.status === "held"
      ? f.availableCount === 0
        ? "全部待核"
        : f.differentAmongAvailable
          ? "部分待核，已核部分有差异"
          : "部分待核"
      : f.status === "same"
        ? "一致"
        : "存在差异";

  return (
    <>
      <ZiweiCareerLuReading candidate={props.candidate} packet={props.packet} />
      <details
        data-s-ziweicareersourcereading=""
        aria-label="事业化权课件条件核对"
        class="zc-source"
      >
        <summary data-s-ziweicareersourcereading="">
          {"事业宫化权：按出处核对这一条联系"}
        </summary>
        <p data-s-ziweicareersourcereading="" class="zc-note">
          {result.value.source.identity}
        </p>
        <Show
          when={result.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweicareersourcereading="" class="zc-path">
                {route(result.value.edge)}
              </p>
              <Show
                when={result.value.status === "source-held"}
                fallback={
                  <p data-s-ziweicareersourcereading="">
                    {"按本节传统象意，可从这一角度观察："}
                    {result.value.rule.reading}
                  </p>
                }
              >
                <p data-s-ziweicareersourcereading="" role="status">
                  {result.value.reason}
                </p>
              </Show>
              <Show when={result.value.exits.self}>
                <p data-s-ziweicareersourcereading="">
                  {
                    "本条为官禄宫自化权，采用课件的自化小节；不以其他宫化权入官禄替代。"
                  }
                </p>
              </Show>
              <Show when={result.value.exits.opposite}>
                <p data-s-ziweicareersourcereading="">
                  {
                    "本条化入官禄对宫夫妻，保留对宫与对外呈现的阅读角度，不转作另一人的能力或意愿判断。"
                  }
                </p>
              </Show>
              <Show when={result.value.exits.external}>
                <p data-s-ziweicareersourcereading="">
                  {"本条化入"}
                  {result.value.edge.to}
                  {"，课件列为向外呈现的联系。"}
                </p>
              </Show>
              <details data-s-ziweicareersourcereading="">
                <summary data-s-ziweicareersourcereading="">
                  {"成立条件与生年条件分别看"}
                </summary>
                <ul data-s-ziweicareersourcereading="">
                  <li data-s-ziweicareersourcereading="">
                    {"化出宫为本命官禄，化曜为权。"}
                  </li>
                  <li data-s-ziweicareersourcereading="">
                    {"采用张世贤网页十干表，本条承化星为"}
                    {result.value.edge.star}
                    {"。"}
                  </li>
                  <li data-s-ziweicareersourcereading="">
                    {"实际化入本命"}
                    {result.value.edge.to}
                    {"，对应出处小节“"}
                    {result.value.rule.locator}
                    {"”。"}
                  </li>
                </ul>
                <Show
                  when={result.value.birth.status === "held"}
                  fallback={
                    <Group>
                      <p data-s-ziweicareersourcereading="">
                        {"另核生年权："}
                        {route(result.value.birth.edge)}
                        {"。"}
                      </p>
                      <p data-s-ziweicareersourcereading="">
                        {result.value.birth.matches
                          ? "生年权也落官禄，可另从工作主动性理解；与宫干权分开，不增加一份事件结论。"
                          : "生年权未落官禄，不套用本课件“生年权入事业”这一项。"}
                      </p>
                    </Group>
                  }
                >
                  <p data-s-ziweicareersourcereading="">
                    {result.value.birth.reason}
                  </p>
                </Show>
                <p data-s-ziweicareersourcereading="" class="zc-note">
                  {result.value.scope}
                </p>
              </details>
              <details data-s-ziweicareersourcereading="">
                <summary data-s-ziweicareersourcereading="">
                  {"同一承化星，还见哪些来源"}
                </summary>
                <For each={result.value.coFacts}>
                  {(f) => (
                    <p data-s-ziweicareersourcereading="">
                      {f.scope === "birth" ? "生年来源" : "宫干来源"}
                      {" · "}
                      {route(f)}
                    </p>
                  )}
                </For>
                <Show when={!result.value.coFacts.length}>
                  <p data-s-ziweicareersourcereading="">
                    {"已核资料中未见其他同星四化来源。"}
                  </p>
                </Show>
                <Show when={result.value.birth.status === "held"}>
                  <p data-s-ziweicareersourcereading="">
                    {"生年资料不足，以上仅列宫干来源。"}
                  </p>
                </Show>
                <p data-s-ziweicareersourcereading="" class="zc-note">
                  {
                    "这里列同星位置事实。禄权、科权或权忌怎样交会及取舍，仍须核对完整条件，不把同宫或同星自动变成加减后的结论。"
                  }
                </p>
              </details>
              <details data-s-ziweicareersourcereading="">
                <summary data-s-ziweicareersourcereading="">
                  {"此课件目前核对到哪些条件"}
                </summary>
                <ul data-s-ziweicareersourcereading="">
                  <For each={result.value.rules}>
                    {(r) => (
                      <li data-s-ziweicareersourcereading="">
                        {"官禄化权入"}
                        {r.to}
                        {"："}
                        {r.status === "held"
                          ? "正文不一致，解释暂缓"
                          : "已核对本节观察角度"}
                        {"。"}
                      </li>
                    )}
                  </For>
                </ul>
                <p data-s-ziweicareersourcereading="" class="zc-note">
                  {
                    "仅该课件的宫干化权条件；不代表事业全部四化、组合例外或年月应期均已完成。"
                  }
                </p>
              </details>
              <p data-s-ziweicareersourcereading="" class="zc-note">
                {result.value.transferBoundary}
              </p>
              <p data-s-ziweicareersourcereading="" class="zc-note">
                {result.value.basis}
              </p>
              <p data-s-ziweicareersourcereading="" class="zc-note">
                {result.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweicareersourcereading="" role="status">
            {result.value.reason}
          </p>
        </Show>
        <Show when={props.packet?.candidates?.length > 1}>
          <section
            data-s-ziweicareersourcereading=""
            aria-label="事业课件候选比较"
            class={"zc-sensitivity " + sx.zcSensitivity}
          >
            <h5 data-s-ziweicareersourcereading="">
              {"出生候选会改变这条依据吗"}
            </h5>
            <p data-s-ziweicareersourcereading="" class="zc-note">
              {
                "按同一课件与网页十干表逐份计算本命条件。与上方按所选日期比较的年月层次分别查看。"
              }
            </p>
            <button
              data-s-ziweicareersourcereading=""
              type="button"
              onClick={compare}
            >
              {"比较事业课件条件"}
            </button>
            <Show when={comparison.value}>
              <Group>
                <p data-s-ziweicareersourcereading="">
                  {comparison.value.summary || comparison.value.reason}
                </p>
                <For each={comparison.value.candidates}>
                  {(c) => (
                    <p data-s-ziweicareersourcereading="" class="zc-note">
                      {c.label}
                      {"："}
                      {c.time}
                      {" · "}
                      {c.policy}
                    </p>
                  )}
                </For>
                <For each={comparison.value.facets}>
                  {(f) => (
                    <details data-s-ziweicareersourcereading="">
                      <summary data-s-ziweicareersourcereading="">
                        {f.name}
                        {" · "}
                        {statusName(f)}
                      </summary>
                      <For each={f.values}>
                        {(v, i) => (
                          <p data-s-ziweicareersourcereading="">
                            {"候选"}
                            {i() + 1}
                            {"："}
                            {v.text}
                          </p>
                        )}
                      </For>
                    </details>
                  )}
                </For>
                <p data-s-ziweicareersourcereading="" class="zc-note">
                  {comparison.value.boundary}
                </p>
              </Group>
            </Show>
          </section>
        </Show>
        <p data-s-ziweicareersourcereading="" class="zc-note">
          {"出处："}
          <a
            data-s-ziweicareersourcereading=""
            href={result.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {result.value.source.title}
          </a>
          {" · "}
          {result.value.source.locator}
          {"。"}
        </p>
      </details>
    </>
  );
}
