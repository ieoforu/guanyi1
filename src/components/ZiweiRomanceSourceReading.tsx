import { selectValue, cell, derived } from "../state";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { buildFeixingGraph } from "../ziweiFeixing.js";
import { readFeixingRomance } from "../ziweiFeixingRomance.js";
import "./ZiweiRomanceSourceReading.css";
export default function ZiweiRomanceSourceReading(incoming: any = {}) {
  const props = incoming;
  const from = cell("命宫"),
    result = derived<Record<string, any>>(() =>
      readFeixingRomance(buildFeixingGraph(props.candidate), from.value),
    );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <details
        data-s-ziweiromancesourcereading=""
        aria-label="感情主题禄路径核对"
        class="zl-source"
      >
        <summary data-s-ziweiromancesourcereading="">
          {"关系中的禄：区分起点、落点与转运"}
        </summary>
        <p data-s-ziweiromancesourcereading="" class="zl-note">
          {
            "单人本命盘 · 张世贤网页课件条件核对。来源中的有限象意在此作为观察角度，不当作另一人的真实资料或关系结果。"
          }
        </p>
        <label data-s-ziweiromancesourcereading="">
          {"从哪一宫出发"}
          <select
            data-s-ziweiromancesourcereading=""
            ref={selectValue(() => from.value)}
            onChange={($event) => {
              from.value = $event.currentTarget.value;
            }}
          >
            <option data-s-ziweiromancesourcereading="" value="命宫">
              {"命宫：由自身出发"}
            </option>
            <option data-s-ziweiromancesourcereading="" value="夫妻">
              {"夫妻：由关系主题出发"}
            </option>
          </select>
        </label>
        <Show
          when={result.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweiromancesourcereading="" class="zl-path">
                {route(result.value.edge)}
              </p>
              <Show
                when={result.value.angle}
                fallback={
                  <p data-s-ziweiromancesourcereading="">
                    {
                      "本盘命宫禄未直接入夫妻，不套用“命宫化禄入夫妻”这一项；下方保留实际去向。"
                    }
                  </p>
                }
              >
                <p data-s-ziweiromancesourcereading="">
                  {"本节可从“"}
                  {result.value.angle}
                  {"”这一角度理解。"}
                </p>
              </Show>
              <p data-s-ziweiromancesourcereading="" class="zl-note">
                {"本条出处："}
                {result.value.conditionSource.title}
                {"。命宫飞化与夫妻宫飞化的方向不同，分别保留。"}
              </p>
              <details data-s-ziweiromancesourcereading="">
                <summary data-s-ziweiromancesourcereading="">
                  {"生年禄是否另落夫妻"}
                </summary>
                <Show
                  when={result.value.birth.status === "held"}
                  fallback={
                    <Group>
                      <p data-s-ziweiromancesourcereading="">
                        {route(result.value.birth.edge)}
                      </p>
                      <p data-s-ziweiromancesourcereading="">
                        {result.value.birth.matches
                          ? "生年禄另落夫妻，保留这一独立来源，不与宫干禄合成事件结论。"
                          : "生年禄未落夫妻，不套用生年禄入夫妻条件。"}
                      </p>
                    </Group>
                  }
                >
                  <p data-s-ziweiromancesourcereading="">
                    {result.value.birth.reason}
                  </p>
                </Show>
              </details>
              <details data-s-ziweiromancesourcereading="" class="zl-trace">
                <summary data-s-ziweiromancesourcereading="">
                  {"展开禄转忌与同曜追禄条件"}
                </summary>
                <p data-s-ziweiromancesourcereading="">
                  {
                    "起点为上列化禄。下面的忌边是本条禄路径的运输关系，不能改写成新增凶忌。"
                  }
                </p>
                <Show when={result.value.trace.initialPowers?.length}>
                  <p data-s-ziweiromancesourcereading="" class="zl-note">
                    {"起点同曜的宫干权："}
                    {result.value.trace.initialPowers.map(route).join("；")}
                    {"。先有本条禄，再列同曜追权观察。"}
                  </p>
                </Show>
                <ol data-s-ziweiromancesourcereading="">
                  <For each={result.value.trace.steps}>
                    {(s, i) => (
                      <li data-s-ziweiromancesourcereading="">
                        <h5 data-s-ziweiromancesourcereading="">
                          {"转运"}
                          {i() + 1}
                          {" · "}
                          {route(s.edge)}
                        </h5>
                        <Show
                          when={s.donors.length}
                          fallback={
                            <p data-s-ziweiromancesourcereading="">
                              {
                                "本落点未见已核同曜禄，不能仅凭同宫其他星曜的禄继续。"
                              }
                            </p>
                          }
                        >
                          <p data-s-ziweiromancesourcereading="">
                            {"此落点的同曜禄："}
                            <For each={s.donors}>
                              {(d) => (
                                <span data-s-ziweiromancesourcereading="">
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
                          <p
                            data-s-ziweiromancesourcereading=""
                            class="zl-note"
                          >
                            {"有禄来会后的同曜宫干权："}
                            {s.powers.map(route).join("；")}
                            {"。"}
                          </p>
                        </Show>
                        <Show when={s.excludedLu.length}>
                          <p
                            data-s-ziweiromancesourcereading=""
                            class="zl-note"
                          >
                            {"同宫但不同曜的禄未纳入："}
                            {s.excludedLu.map(route).join("；")}
                            {"。"}
                          </p>
                        </Show>
                        <Show
                          when={s.exits.self}
                          fallback={
                            <Show when={s.exits.opposite}>
                              <p
                                data-s-ziweiromancesourcereading=""
                                class="zl-note"
                              >
                                {"本步忌边化入其对宫，保留出口位置事实。"}
                              </p>
                            </Show>
                          }
                        >
                          <p
                            data-s-ziweiromancesourcereading=""
                            class="zl-note"
                          >
                            {"本步为自化忌出口，列出同曜来源后停止。"}
                          </p>
                        </Show>
                      </li>
                    )}
                  </For>
                </ol>
                <p data-s-ziweiromancesourcereading="" class="zl-stop">
                  {result.value.trace.reason}
                </p>
                <Show when={result.value.trace.status === "partial"}>
                  <p data-s-ziweiromancesourcereading="" role="status">
                    {result.value.trace.natalReason}
                    {"以上只列已知路径，完整汇集仍待核。"}
                  </p>
                </Show>
                <p data-s-ziweiromancesourcereading="" class="zl-note">
                  {result.value.trace.boundary}
                </p>
                <p data-s-ziweiromancesourcereading="" class="zl-note">
                  {"路径出处："}
                  <a
                    data-s-ziweiromancesourcereading=""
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
              <p data-s-ziweiromancesourcereading="" class="zl-note">
                {result.value.basis}
              </p>
              <p data-s-ziweiromancesourcereading="" class="zl-note">
                {result.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweiromancesourcereading="" role="status">
            {result.value.reason}
          </p>
        </Show>
        <p data-s-ziweiromancesourcereading="" class="zl-note">
          {"关系条件出处："}
          <For each={result.value.sources}>
            {(s) => (
              <a
                data-s-ziweiromancesourcereading=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
            )}
          </For>
          {"。网页教学与作者出版著作的校勘身份分开。"}
        </p>
      </details>
    </>
  );
}
