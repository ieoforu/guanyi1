import { selectValue, cell, derived } from "../state";
import { sx } from "./ZiweiLiangReading.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { adaptLiangCandidate } from "../ziweiLiangAdapter.js";
import { readLiangTopic } from "../ziweiLiangTopics.js";
import {
  liangTopics,
  lifeStages,
  modernReading,
} from "../ziweiReadingPreferences.js";
import { selectLiangScope } from "../ziweiLiangScope.js";
import { projectLiangLayers } from "../ziweiLiangLayers.js";
import "./ZiweiLiangReading.css";
export default function ZiweiLiangReading(incoming: any = {}) {
  const props = incoming;
  const topic = cell("事业与职业"),
    stage = cell("不指定"),
    timeOpen = cell(false);
  const reference = derived(() => adaptLiangCandidate(props.candidate));
  const reading = derived(() => readLiangTopic(reference.value, topic.value));
  const scope = derived(
    () =>
      reading.value.topic?.question &&
      selectLiangScope(reference.value, reading.value.topic.question),
  );
  const time = derived(() =>
    projectLiangLayers(
      props.candidate,
      props.date,
      props.hour,
      props.periods,
      reading.value.topic.from,
    ),
  );
  const observations = derived(
    () =>
      reading.value.links?.filter(
        (r) =>
          r.reading &&
          !r.section.caveat &&
          (!r.section.relevance || r.section.relevance === "direct"),
      ) || [],
  );
  const example = derived(() =>
    modernReading(reading.value.topic, stage.value),
  );
  const describe = (e) =>
    e.from +
    e.stem +
    "干 · " +
    e.star +
    "化" +
    e.kind +
    " → " +
    e.to +
    "（" +
    e.toBranch +
    "）";

  return (
    <>
      <div data-s-ziweiliangreading="" class={"fx-reader " + sx.fxReader}>
        <Show
          when={reading.value.status === "held"}
          fallback={
            <Group>
              <div
                data-s-ziweiliangreading=""
                class={"fx-select " + sx.fxSelect}
              >
                <label data-s-ziweiliangreading="">
                  {"想看什么"}
                  <select
                    data-s-ziweiliangreading=""
                    ref={selectValue(() => topic.value)}
                    onChange={($event) => {
                      topic.value = $event.currentTarget.value;
                    }}
                  >
                    <For each={liangTopics}>
                      {(t) => (
                        <option data-s-ziweiliangreading="">{t.name}</option>
                      )}
                    </For>
                  </select>
                </label>
                <label data-s-ziweiliangreading="">
                  {"举例情境"}
                  <select
                    data-s-ziweiliangreading=""
                    ref={selectValue(() => stage.value)}
                    onChange={($event) => {
                      stage.value = $event.currentTarget.value;
                    }}
                  >
                    <For each={Object.keys(lifeStages)}>
                      {(s) => <option data-s-ziweiliangreading="">{s}</option>}
                    </For>
                  </select>
                </label>
              </div>
              <h4 data-s-ziweiliangreading="">
                {"本命 · "}
                {reading.value.topic.from}
                {"与"}
                {reading.value.topic.to}
              </h4>
              <p data-s-ziweiliangreading="">{reading.value.summary}</p>
              <Show when={observations.value.length}>
                <Group>
                  <small data-s-ziweiliangreading="">
                    {"课件中的观察角度"}
                  </small>
                  <For each={observations.value}>
                    {(r) => (
                      <p data-s-ziweiliangreading="">
                        {r.edge.star}
                        {"化"}
                        {r.edge.kind}
                        {" · "}
                        {r.reading}
                      </p>
                    )}
                  </For>
                </Group>
              </Show>
              <small data-s-ziweiliangreading="">{"观易生活对照"}</small>
              <p data-s-ziweiliangreading="">{example.value}</p>
              <details data-s-ziweiliangreading="">
                <summary data-s-ziweiliangreading="">
                  {"逐条查依据 · "}
                  {reading.value.rows.length}
                  {" 条"}
                </summary>
                <For each={reading.value.rows}>
                  {(r) => (
                    <article data-s-ziweiliangreading="">
                      <strong data-s-ziweiliangreading="">
                        {describe(r.edge)}
                      </strong>
                      <small data-s-ziweiliangreading="">
                        {r.type}
                        {" · "}
                        {r.fromGroup || "生年"}
                        {" → "}
                        {r.toGroup}
                        {" · "}
                        {r.status}
                      </small>
                      <Show when={r.section}>
                        <Group>
                          <Show when={r.reading}>
                            <p data-s-ziweiliangreading="">{r.reading}</p>
                          </Show>
                          <Show when={r.section.caveat}>
                            <p data-s-ziweiliangreading="">
                              {r.section.caveat}
                            </p>
                          </Show>
                          <Show
                            when={
                              r.section.relevance &&
                              r.section.relevance !== "direct"
                            }
                          >
                            <small data-s-ziweiliangreading="">
                              {"只作背景参照，不判断考试。"}
                            </small>
                          </Show>
                          <a
                            data-s-ziweiliangreading=""
                            href={r.section.source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {r.section.locator}
                            {" ↗"}
                          </a>
                        </Group>
                      </Show>
                    </article>
                  )}
                </For>
                <p data-s-ziweiliangreading="">
                  {
                    "双向只表明彼此有直接飞化。同宫异星分列，不能据此推断同曜交会。"
                  }
                </p>
              </details>
              <Show when={scope.value?.status === "ready"}>
                <details data-s-ziweiliangreading="">
                  <summary data-s-ziweiliangreading="">
                    {"另看"}
                    {reading.value.topic.question}
                    {" · 体用与串联"}
                  </summary>
                  <p data-s-ziweiliangreading="">
                    {scope.value.profile.description}
                  </p>
                  <p data-s-ziweiliangreading="">{scope.value.summary}</p>
                  <a
                    data-s-ziweiliangreading=""
                    href={scope.value.profile.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {scope.value.profile.source.locator}
                    {" ↗"}
                  </a>
                  <For each={scope.value.paths}>
                    {(p) => (
                      <article data-s-ziweiliangreading="">
                        <strong data-s-ziweiliangreading="">
                          {describe(p.start)}
                        </strong>
                        <For each={p.steps}>
                          {(s) => (
                            <p data-s-ziweiliangreading="">
                              {s.active ? "经" : "止于"} {describe(s.transport)}{" "}
                              <Show when={s.donors.length}>
                                <small data-s-ziweiliangreading="">
                                  {"来会来源 · "}
                                  {s.donors
                                    .map((d) => d.from + d.star + d.kind)
                                    .join("、")}
                                </small>
                              </Show>
                              <Show when={s.powers.length}>
                                <small data-s-ziweiliangreading="">
                                  {"同曜权 · "}
                                  {s.powers
                                    .map((d) => d.from + d.star + d.kind)
                                    .join("、")}
                                </small>
                              </Show>
                            </p>
                          )}
                        </For>
                        <small data-s-ziweiliangreading="">{p.reason}</small>
                      </article>
                    )}
                  </For>
                  <p data-s-ziweiliangreading="">
                    {"禄路所经的忌只作传递。共用的原位不会重复增加判断分量。"}
                  </p>
                </details>
              </Show>
              <Show when={props.periods}>
                <details
                  data-s-ziweiliangreading=""
                  onToggle={($event) => {
                    timeOpen.value = $event.currentTarget.open;
                  }}
                >
                  <summary data-s-ziweiliangreading="">
                    {"本命、大限与流年 · "}
                    {props.date}
                  </summary>
                  <Show when={timeOpen.value}>
                    <Group>
                      <For each={time.value.layers}>
                        {(l) => (
                          <article data-s-ziweiliangreading="">
                            <strong data-s-ziweiliangreading="">
                              {l.label}
                              {reading.value.topic.from}
                            </strong>
                            <Show
                              when={l.status === "ready"}
                              fallback={
                                <p data-s-ziweiliangreading="">{l.reason}</p>
                              }
                            >
                              <Group>
                                <span data-s-ziweiliangreading="">
                                  {" · 踏本命"}
                                  {l.origin.name}
                                  {"（"}
                                  {l.origin.ganzhi}
                                  {"）"}
                                </span>
                                <For each={l.rows}>
                                  {(r) => (
                                    <p data-s-ziweiliangreading="">
                                      {r.edge.star}
                                      {"化"}
                                      {r.edge.kind}
                                      {" → "}
                                      {l.label}
                                      {r.dest}
                                      {"（"}
                                      {r.edge.toBranch}
                                      {"）"}
                                    </p>
                                  )}
                                </For>
                                <Show when={l.comparison === "held"}>
                                  <small data-s-ziweiliangreading="">
                                    {"当前软件层资料不足，暂停表间对照。"}
                                  </small>
                                </Show>
                              </Group>
                            </Show>
                          </article>
                        )}
                      </For>
                      <Show when={time.value.reason}>
                        <p data-s-ziweiliangreading="">{time.value.reason}</p>
                      </Show>
                      <small data-s-ziweiliangreading="">
                        {"查询日按子时定位"}
                      </small>
                      <For each={time.value.timing}>
                        {(r) => (
                          <p data-s-ziweiliangreading="">
                            {r.label}
                            {"命宫 · "}
                            {r.referenceLanding?.ganzhi || r.reason}
                          </p>
                        )}
                      </For>
                      <p data-s-ziweiliangreading="">{time.value.boundary}</p>
                    </Group>
                  </Show>
                </details>
              </Show>
              <small data-s-ziweiliangreading="">
                {reference.value.profile.version}
                {" · 当前"}
                {reference.value.table}
                {" · "}
                {props.candidate.time?.policyLabel}
              </small>
              <small data-s-ziweiliangreading="">
                {reference.value.profile.boundary}{" "}
                <a
                  data-s-ziweiliangreading=""
                  href={reference.value.graph.sources[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {"查看教学表 ↗"}
                </a>
              </small>
            </Group>
          }
        >
          <p data-s-ziweiliangreading="">{reading.value.reason}</p>
        </Show>
      </div>
    </>
  );
}
