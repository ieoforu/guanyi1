import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiFeixingDecade.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { reviewFeixingDecade } from "../ziweiFeixingDecade.js";
import "./ZiweiFeixingDecade.css";
export default function ZiweiFeixingDecade(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
      reviewFeixingDecade(
        props.candidate,
        props.date,
        props.timeIndex,
        props.periods,
      ),
    ),
    selectedName = cell("命宫");
  observe(
    () => [props.candidate, props.date, props.timeIndex],
    () => {
      selectedName.value = "命宫";
    },
  );
  const selected = derived(() =>
    report.value.rows.find((p) => p.decadeName === selectedName.value),
  );

  return (
    <>
      <details
        data-s-ziweifeixingdecade=""
        aria-label="飞星大限宫序与原位宫干核对"
        class={"zfd " + sx.zfd}
      >
        <summary data-s-ziweifeixingdecade="">
          {"大限论事宫：顺逆、年龄前提与原位宫干"}
        </summary>
        <p
          data-s-ziweifeixingdecade=""
          role={report.value.status === "held" ? "status" : undefined}
        >
          {report.value.reason}
        </p>
        <Show when={report.value.status === "ready"}>
          <Group>
            <p data-s-ziweifeixingdecade="">
              {report.value.scope.effectiveDate}
              {" · 采用虚岁"}
              {report.value.scope.age}
              {" · "}
              {report.value.scope.bureau}
              {" · "}
              {report.value.scope.directionText}
              {"。起运年龄沿当前候选，未另定作者历法。"}
            </p>
            <p data-s-ziweifeixingdecade="">{report.value.scope.dayNote}</p>
            <details data-s-ziweifeixingdecade="">
              <summary data-s-ziweifeixingdecade="">
                {"按当前前提另排的大限十二宫"}
              </summary>
              <For each={report.value.rows}>
                {(p) => (
                  <p data-s-ziweifeixingdecade="">
                    {"大限"}
                    {p.decadeName}
                    {" → 本命"}
                    {p.natal.name}
                    {"（"}
                    {p.natal.ganzhi}
                    {"）。"}
                  </p>
                )}
              </For>
            </details>
            <label data-s-ziweifeixingdecade="">
              {"选择大限论事宫"}
              <select
                data-s-ziweifeixingdecade=""
                ref={selectValue(() => selectedName.value)}
                onChange={($event) => {
                  selectedName.value = $event.currentTarget.value;
                }}
              >
                <For each={report.value.rows}>
                  {(p) => (
                    <option data-s-ziweifeixingdecade="" value={p.decadeName}>
                      {"大限"}
                      {p.decadeName}
                      {" · 本命"}
                      {p.natal.name}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <Show when={selected.value}>
              <article data-s-ziweifeixingdecade="">
                <h5 data-s-ziweifeixingdecade="">
                  {"大限"}
                  {selected.value.decadeName}
                  {" · 本命"}
                  {selected.value.natal.name}
                  {"（"}
                  {selected.value.natal.ganzhi}
                  {"）"}
                </h5>
                <For each={selected.value.flights}>
                  {(e) => (
                    <p data-s-ziweifeixingdecade="">
                      {e.stem}
                      {"原位宫干："}
                      {e.star}
                      {"化"}
                      {e.kind}
                      {" → 本命"}
                      {e.to}
                      {"（"}
                      {e.toBranch}
                      {"）／大限"}
                      {e.decadeTo}
                      {"。"}
                    </p>
                  )}
                </For>
              </article>
            </Show>
            <article data-s-ziweifeixingdecade="">
              <h5 data-s-ziweifeixingdecade="">
                {"软件大限命宫四化（当前所选表）"}
              </h5>
              <Show
                when={report.value.software.status === "held"}
                fallback={
                  <Group>
                    <For each={report.value.software.rows}>
                      {(e) => (
                        <p data-s-ziweifeixingdecade="">
                          {report.value.origin.natal.stem}
                          {"宫干："}
                          {e.star}
                          {"化"}
                          {e.kind}
                          {" → 本命"}
                          {e.natal.name}
                          {"（"}
                          {e.natal.branch}
                          {"）／大限"}
                          {e.decadePalace}
                          {"。"}
                        </p>
                      )}
                    </For>
                    <p data-s-ziweifeixingdecade="">
                      {report.value.software.sameStars
                        ? "两份大限命宫承化星相同，规则身份仍分别保留。"
                        : "大限命宫网页表与软件表存在承化星差异，分别保留。"}
                    </p>
                  </Group>
                }
              >
                <p data-s-ziweifeixingdecade="" role="status">
                  {report.value.software.reason}
                </p>
              </Show>
            </article>
          </Group>
        </Show>
        <p data-s-ziweifeixingdecade="" class="zfd-note">
          {report.value.boundary}
        </p>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingdecade="" class="zfd-note">
              {"依据："}
              <a
                data-s-ziweifeixingdecade=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
              {" · "}
              {s.locator}
              {"。"}
              {s.identity}
            </p>
          )}
        </For>
      </details>
    </>
  );
}
