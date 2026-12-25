import { Group } from "../ui";
import { For, Show } from "solid-js";
import { cell, derived, observe } from "../state";
import { buildFeixingGraph } from "../ziweiFeixing.js";
import { readFeixingCareerLu } from "../ziweiFeixingCareerLu.js";
import { compareFeixingCareerLuCandidates } from "../ziweiFeixingCareerLuSensitivity.js";
import "./ZiweiCareerLuReading.css";
export default function ZiweiCareerLuReading(incoming: any = {}) {
  const props = incoming;
  const result = derived<Record<string, any>>(() =>
      readFeixingCareerLu(buildFeixingGraph(props.candidate)),
    ),
    comparison = cell(null);
  observe(
    () => props.packet,
    () => {
      comparison.value = null;
    },
  );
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
      <details
        data-s-ziweicareerlureading=""
        aria-label="事业化禄课件条件核对"
        class="zcl-source"
      >
        <summary data-s-ziweicareerlureading="">
          {"事业宫化禄：落点、来源与转运分别看"}
        </summary>
        <p data-s-ziweicareerlureading="" class="zcl-note">
          {result.value.source.identity}
        </p>
        <Show
          when={result.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweicareerlureading="" class="zcl-path">
                {route(result.value.edge)}
              </p>
              <p data-s-ziweicareerlureading="">
                {"本节传统观察角度："}
                {result.value.rule.angle}
                {"。"}
              </p>
              <Show
                when={result.value.exits.self}
                fallback={
                  <Show
                    when={result.value.exits.opposite}
                    fallback={
                      <Show when={result.value.exits.external}>
                        <p data-s-ziweicareerlureading="">
                          {"本条化入"}
                          {result.value.edge.to}
                          {"，课件列为工作向外呈现的联系。"}
                        </p>
                      </Show>
                    }
                  >
                    <p data-s-ziweicareerlureading="">
                      {
                        "本条入官禄对宫夫妻。保留工作对外呈现的角度，不据此判断配偶或婚外关系。"
                      }
                    </p>
                  </Show>
                }
              >
                <p data-s-ziweicareerlureading="">
                  {
                    "本条为官禄自化禄，采用出处的自化小节，留意表现的持续与变化。"
                  }
                </p>
              </Show>
              <details data-s-ziweicareerlureading="">
                <summary data-s-ziweicareerlureading="">
                  {"成立条件与生年禄分别看"}
                </summary>
                <ul data-s-ziweicareerlureading="">
                  <li data-s-ziweicareerlureading="">
                    {"化出为本命官禄宫干，化曜为禄；没有代入流年禄。"}
                  </li>
                  <li data-s-ziweicareerlureading="">
                    {"网页十干表承化星为"}
                    {result.value.edge.star}
                    {"，实际落本命"}
                    {result.value.edge.to}
                    {"。"}
                  </li>
                  <li data-s-ziweicareerlureading="">
                    {"对应出处小节："}
                    {result.value.rule.locator}
                    {"。"}
                  </li>
                </ul>
                <Show
                  when={result.value.birth.status === "held"}
                  fallback={
                    <Group>
                      <p data-s-ziweicareerlureading="">
                        {"另核生年禄："}
                        {route(result.value.birth.edge)}
                        {"。"}
                      </p>
                      <p data-s-ziweicareerlureading="">
                        {result.value.birth.matches
                          ? "生年禄另落官禄，保留该来源；不与宫干禄合成职业成就或收入判断。"
                          : "生年禄未落官禄，不套用本课件生年禄入事业一项。"}
                      </p>
                    </Group>
                  }
                >
                  <p data-s-ziweicareerlureading="">
                    {result.value.birth.reason}
                  </p>
                </Show>
              </details>
              <details data-s-ziweicareerlureading="">
                <summary data-s-ziweicareerlureading="">
                  {"事业禄转忌：同曜来源与停止条件"}
                </summary>
                <p data-s-ziweicareerlureading="">
                  {
                    "从上列官禄宫干禄出发。以下忌边只作这条禄的运输关系，不新增凶忌来源。"
                  }
                </p>
                <Show when={result.value.trace.initialPowers.length}>
                  <p data-s-ziweicareerlureading="">
                    {"起点同曜宫干权："}
                    {result.value.trace.initialPowers.map(route).join("；")}
                    {"。先有禄，再列追权观察。"}
                  </p>
                </Show>
                <ol data-s-ziweicareerlureading="">
                  <For each={result.value.trace.steps}>
                    {(s, i) => (
                      <li data-s-ziweicareerlureading="">
                        <h5 data-s-ziweicareerlureading="">
                          {"转运"}
                          {i() + 1}
                          {" · "}
                          {route(s.edge)}
                        </h5>
                        <Show
                          when={s.donors.length}
                          fallback={
                            <p data-s-ziweicareerlureading="">
                              {"未见已核同曜禄，不以同宫其他星曜的禄继续。"}
                            </p>
                          }
                        >
                          <p data-s-ziweicareerlureading="">
                            {"同曜禄："}
                            <For each={s.donors}>
                              {(d) => (
                                <span data-s-ziweicareerlureading="">
                                  {route(d.edge)}
                                  {" · "}
                                  {d.kind}
                                  {d.reused ? "（已查看）" : ""}
                                  {"；"}
                                </span>
                              )}
                            </For>
                          </p>
                        </Show>
                        <Show when={s.powers.length}>
                          <p data-s-ziweicareerlureading="">
                            {"有禄来会后的同曜宫干权："}
                            {s.powers.map(route).join("；")}
                            {"。"}
                          </p>
                        </Show>
                        <Show when={s.excludedLu.length}>
                          <p data-s-ziweicareerlureading="" class="zcl-note">
                            {"同宫不同曜的禄未纳入："}
                            {s.excludedLu.map(route).join("；")}
                            {"。"}
                          </p>
                        </Show>
                        <Show
                          when={s.exits.self}
                          fallback={
                            <Show when={s.exits.opposite}>
                              <p data-s-ziweicareerlureading="">
                                {"本步化入其对宫，保留出口位置事实。"}
                              </p>
                            </Show>
                          }
                        >
                          <p data-s-ziweicareerlureading="">
                            {"本步自化忌，列出来源后停止。"}
                          </p>
                        </Show>
                      </li>
                    )}
                  </For>
                </ol>
                <p data-s-ziweicareerlureading="" class="zcl-path">
                  {result.value.trace.reason}
                </p>
                <Show when={result.value.trace.status === "partial"}>
                  <p data-s-ziweicareerlureading="" role="status">
                    {result.value.trace.natalReason}
                    {"完整来源汇集仍待核。"}
                  </p>
                </Show>
                <p data-s-ziweicareerlureading="" class="zcl-note">
                  {result.value.trace.boundary}
                </p>
                <p data-s-ziweicareerlureading="" class="zcl-note">
                  {"路径出处："}
                  <a
                    data-s-ziweicareerlureading=""
                    href={result.value.trace.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {result.value.trace.source.title}
                  </a>
                  {" · "}
                  {result.value.trace.source.locator}
                  {"。"}
                </p>
              </details>
              <details data-s-ziweicareerlureading="">
                <summary data-s-ziweicareerlureading="">
                  {"本节已核的十二个落宫条件"}
                </summary>
                <ul data-s-ziweicareerlureading="">
                  <For each={result.value.rules}>
                    {(r) => (
                      <li data-s-ziweicareerlureading="">
                        {r.locator}
                        {" · "}
                        {r.angle}
                        {"。"}
                      </li>
                    )}
                  </For>
                </ul>
                <p data-s-ziweicareerlureading="" class="zcl-note">
                  {
                    "这里只提供每个落点的一项阅读角度；未采用原课件的具体行业、收入、升迁或感情结果断语。禄权科忌复合取舍未因此核齐。"
                  }
                </p>
              </details>
              <p data-s-ziweicareerlureading="" class="zcl-note">
                {result.value.basis}
              </p>
              <p data-s-ziweicareerlureading="" class="zcl-note">
                {result.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweicareerlureading="" role="status">
            {result.value.reason}
          </p>
        </Show>
        <Show when={props.packet?.candidates?.length > 1}>
          <section data-s-ziweicareerlureading="" aria-label="事业禄候选比较">
            <h5 data-s-ziweicareerlureading="">
              {"出生候选会改变事业禄依据吗"}
            </h5>
            <button
              data-s-ziweicareerlureading=""
              type="button"
              onClick={() => {
                comparison.value = compareFeixingCareerLuCandidates(
                  props.packet,
                );
              }}
            >
              {"比较事业禄条件"}
            </button>
            <Show when={comparison.value}>
              <Group>
                <p data-s-ziweicareerlureading="">
                  {comparison.value.summary || comparison.value.reason}
                </p>
                <For each={comparison.value.candidates}>
                  {(c) => (
                    <p data-s-ziweicareerlureading="" class="zcl-note">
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
                    <details data-s-ziweicareerlureading="">
                      <summary data-s-ziweicareerlureading="">
                        {f.name}
                        {" · "}
                        {statusName(f)}
                      </summary>
                      <For each={f.values}>
                        {(v, i) => (
                          <p data-s-ziweicareerlureading="">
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
                <p data-s-ziweicareerlureading="" class="zcl-note">
                  {comparison.value.boundary}
                </p>
              </Group>
            </Show>
          </section>
        </Show>
        <p data-s-ziweicareerlureading="" class="zcl-note">
          {"条件出处："}
          <a
            data-s-ziweicareerlureading=""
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
