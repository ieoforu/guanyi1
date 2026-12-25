import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiFeixingYear.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { reviewFeixingYear } from "../ziweiFeixingYear.js";
import "./ZiweiFeixingYear.css";
export default function ZiweiFeixingYear(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
      reviewFeixingYear(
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
    report.value.rows.find((p) => p.yearName === selectedName.value),
  );

  return (
    <>
      <details
        data-s-ziweifeixingyear=""
        aria-label="飞星年宫与宫干四化核对"
        class={"zfy " + sx.zfy}
      >
        <summary data-s-ziweifeixingyear="">
          {"飞星年宫：原位宫干与软件年干"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingyear="">
                {report.value.query.effectiveDate}
                {" · "}
                {report.value.frame.yearGanzhi}
                {"。"}
                {report.value.query.yearBoundary}
                {"，流年命宫在"}
                {report.value.frame.branch}
                {"，对应本命"}
                {report.value.life.natal.name}
                {"（"}
                {report.value.life.natal.ganzhi}
                {"）。"}
              </p>
              <p data-s-ziweifeixingyear="">{report.value.query.dayNote}</p>
              <p data-s-ziweifeixingyear="">
                {"本节流年命宫取所踏本命宫的"}
                {report.value.life.natal.stem}
                {"干；软件年度另按"}
                {report.value.frame.yearStem}
                {"年干。宫位、宫干与年度干分别保留。"}
              </p>
              <Show when={report.value.softwareFrameStatus === "held"}>
                <p data-s-ziweifeixingyear="" role="status">
                  {report.value.softwareReason}
                </p>
              </Show>
              <details data-s-ziweifeixingyear="">
                <summary data-s-ziweifeixingyear="">
                  {"流年十二宫落到哪些本命位置"}
                </summary>
                <For each={report.value.rows}>
                  {(p) => (
                    <p data-s-ziweifeixingyear="">
                      {"流年"}
                      {p.yearName}
                      {" → 本命"}
                      {p.natal.name}
                      {"（"}
                      {p.natal.ganzhi}
                      {"）。"}
                    </p>
                  )}
                </For>
              </details>
              <label data-s-ziweifeixingyear="">
                {"选择流年论事宫"}
                <select
                  data-s-ziweifeixingyear=""
                  ref={selectValue(() => selectedName.value)}
                  onChange={($event) => {
                    selectedName.value = $event.currentTarget.value;
                  }}
                >
                  <For each={report.value.rows}>
                    {(p) => (
                      <option data-s-ziweifeixingyear="" value={p.yearName}>
                        {"流年"}
                        {p.yearName}
                        {" · 本命"}
                        {p.natal.name}
                      </option>
                    )}
                  </For>
                </select>
              </label>
              <Show when={selected.value}>
                <article data-s-ziweifeixingyear="">
                  <h5 data-s-ziweifeixingyear="">
                    {"流年"}
                    {selected.value.yearName}
                    {" · 本命"}
                    {selected.value.natal.name}
                    {"（"}
                    {selected.value.natal.ganzhi}
                    {"）"}
                  </h5>
                  <For each={selected.value.flights}>
                    {(e) => (
                      <p data-s-ziweifeixingyear="">
                        {e.stem}
                        {"宫干："}
                        {e.star}
                        {"化"}
                        {e.kind}
                        {" → 本命"}
                        {e.to}
                        {"（"}
                        {e.toBranch}
                        {"）／流年"}
                        {e.yearTo}
                        {"。"}
                      </p>
                    )}
                  </For>
                </article>
              </Show>
              <article data-s-ziweifeixingyear="">
                <h5 data-s-ziweifeixingyear="">
                  {"软件年度年干四化（流年命宫对照）"}
                </h5>
                <Show
                  when={report.value.softwareComparison.status === "held"}
                  fallback={
                    <Group>
                      <For each={report.value.softwareComparison.rows}>
                        {(e) => (
                          <p data-s-ziweifeixingyear="">
                            {report.value.frame.yearStem}
                            {"年干："}
                            {e.star}
                            {"化"}
                            {e.kind}
                            {" → 本命"}
                            {e.natal.name}
                            {"（"}
                            {e.natal.branch}
                            {"）／流年"}
                            {e.yearPalace}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <p data-s-ziweifeixingyear="">
                        {report.value.softwareComparison.sameStars
                          ? "流年命宫两份承化星恰好相同，来源和规则仍分别保留。"
                          : "流年命宫的宫干四化与软件年度年干四化存在差异，分别保留。"}
                      </p>
                    </Group>
                  }
                >
                  <p data-s-ziweifeixingyear="" role="status">
                    {report.value.softwareComparison.reason}
                  </p>
                </Show>
              </article>
              <p data-s-ziweifeixingyear="" class="zfy-note">
                {report.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweifeixingyear="" role="status">
            {report.value.reason}
          </p>
        </Show>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingyear="" class="zfy-note">
              {"依据："}
              <a
                data-s-ziweifeixingyear=""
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
