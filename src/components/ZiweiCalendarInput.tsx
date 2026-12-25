import {
  selectValue,
  cell,
  draft as mutableCell,
  observe,
  makeEmitter,
} from "../state";
import { sx } from "./ZiweiCalendarInput.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { buildZiweiCalendar } from "../ziweiCalendar.js";
import { ZIWEI_TIME_SOURCE } from "../data/ziweiTime.js";
import "./ZiweiCalendarInput.css";
export default function ZiweiCalendarInput(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const form = mutableCell({
    wallTime: "2024-02-10T12:00",
    recordBasis: "unknown",
    dayBoundary: "compare",
    calculationBasis: "standard-beijing",
  });
  const result = cell(null),
    error = cell(""),
    notice = cell("");
  observe(
    form,
    () => {
      result.value = null;
      error.value = "";
      notice.value = "";
      emit("changed");
    },
    {
      deep: true,
      flush: "sync",
    },
  );
  function calculate() {
    try {
      result.value = buildZiweiCalendar(form.value);
      error.value = "";
      notice.value = "";
    } catch (e) {
      result.value = null;
      error.value = e.message;
    }
  }
  function example(kind) {
    form.value = {
      wallTime:
        kind === "gap"
          ? "1986-05-04T02:30"
          : kind === "overlap"
            ? "1990-09-16T01:30"
            : kind === "day"
              ? "2024-02-09T23:30"
              : "2024-02-10T12:00",
      recordBasis: "legal-clock",
      dayBoundary: "compare",
      calculationBasis: "standard-beijing",
    };
    calculate();
  }
  function lunarText(l) {
    return `${l.year}年 ${l.leap ? "闰" : ""}${l.month}月${l.day}日`;
  }
  function apply(candidate) {
    if (candidate.baseTrial.status === "held") return;
    emit(
      "apply",
      JSON.parse(
        JSON.stringify({
          baseInput: candidate.baseInput,
          timeVerification: result.value,
          selectedCandidateId: candidate.id,
        }),
      ),
    );
    notice.value =
      "已带入所选候选。下方宫位图保留本次时间核对依据；选择查看不代表已认定该口径。";
  }
  function download() {
    if (!result.value) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result.value, null, 2)], {
        type: "application/json;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "观易-紫微时间核对.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice.value = "已生成时间核对下载，原记录、校正和换日候选分别保留。";
  }

  return (
    <>
      <details data-s-ziweicalendarinput="" class={"zc-panel " + sx.zcPanel}>
        <summary data-s-ziweicalendarinput="">
          {"从公历记录核对农历与时辰"}
        </summary>
        <div data-s-ziweicalendarinput="" class={"zc-content " + sx.zcContent}>
          <p data-s-ziweicalendarinput="" class={"zc-intro " + sx.zcIntro}>
            {
              "先确认记录时间的口径，再看农历和时辰。当前只处理明确采用北京时间的1950—2099年记录；默认日期为教学示例。"
            }
          </p>
          <div
            data-s-ziweicalendarinput=""
            role="group"
            aria-label="时间核对教学示例"
            class={"zc-examples " + sx.zcExamples}
          >
            <button
              data-s-ziweicalendarinput=""
              onClick={() => {
                example("normal");
              }}
            >
              {"普通日期"}
            </button>
            <button
              data-s-ziweicalendarinput=""
              onClick={() => {
                example("gap");
              }}
            >
              {"夏令时跳时"}
            </button>
            <button
              data-s-ziweicalendarinput=""
              onClick={() => {
                example("overlap");
              }}
            >
              {"夏令时重复小时"}
            </button>
            <button
              data-s-ziweicalendarinput=""
              onClick={() => {
                example("day");
              }}
            >
              {"春节前23点"}
            </button>
          </div>
          <form
            data-s-ziweicalendarinput=""
            class={"zc-form " + sx.zcForm}
            onSubmit={($event) => {
              $event.preventDefault();
              calculate();
            }}
          >
            <div
              data-s-ziweicalendarinput=""
              class={"zc-form-row " + sx.zcFormRow}
            >
              <label data-s-ziweicalendarinput="">
                {"公历记录时间"}
                <input
                  data-s-ziweicalendarinput=""
                  value={form.value.wallTime}
                  type="datetime-local"
                  min="1950-01-01T00:00"
                  max="2099-12-31T23:59"
                  required={true}
                  onInput={($event) => {
                    form.value.wallTime = $event.currentTarget.value;
                  }}
                />
              </label>
              <label data-s-ziweicalendarinput="">
                {"记录采用的钟表时间"}
                <select
                  data-s-ziweicalendarinput=""
                  ref={selectValue(() => form.value.recordBasis)}
                  onChange={($event) => {
                    form.value.recordBasis = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweicalendarinput="" value="unknown">
                    {"尚未确认"}
                  </option>
                  <option data-s-ziweicalendarinput="" value="legal-clock">
                    {"原始法定钟表时间，未扣夏令时"}
                  </option>
                  <option data-s-ziweicalendarinput="" value="standard-beijing">
                    {"已经核实还原为UTC+8标准时"}
                  </option>
                </select>
              </label>
            </div>
            <div
              data-s-ziweicalendarinput=""
              class={"zc-form-row " + sx.zcFormRow}
            >
              <label data-s-ziweicalendarinput="">
                {"试算换日口径"}
                <select
                  data-s-ziweicalendarinput=""
                  ref={selectValue(() => form.value.dayBoundary)}
                  onChange={($event) => {
                    form.value.dayBoundary = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweicalendarinput="" value="compare">
                    {"23点附近保留两种日界"}
                  </option>
                  <option data-s-ziweicalendarinput="" value="midnight">
                    {"采用0点换日"}
                  </option>
                  <option data-s-ziweicalendarinput="" value="zi-start">
                    {"采用23点换日"}
                  </option>
                </select>
              </label>
              <label data-s-ziweicalendarinput="">
                {"试算时间基准"}
                <select
                  data-s-ziweicalendarinput=""
                  ref={selectValue(() => form.value.calculationBasis)}
                  onChange={($event) => {
                    form.value.calculationBasis = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweicalendarinput="" value="standard-beijing">
                    {"采用UTC+8标准时试算"}
                  </option>
                  <option data-s-ziweicalendarinput="" value="true-solar">
                    {"需要真太阳时，先核资料"}
                  </option>
                </select>
              </label>
            </div>
            <p data-s-ziweicalendarinput="" class={"zc-note " + sx.zcNote}>
              {
                "“已还原标准时”不再重复扣夏令时。出生记录若用地方时、境外时区或只是大概时间，请先核实，勿直接套入。"
              }
            </p>
            <div
              data-s-ziweicalendarinput=""
              class={"zc-actions " + sx.zcActions}
            >
              <button
                data-s-ziweicalendarinput=""
                type="submit"
                class={"zc-primary " + sx.zcPrimary}
              >
                {"核对时间与日历"}
              </button>
              <button
                data-s-ziweicalendarinput=""
                type="button"
                disabled={!result.value}
                class="zc-text"
                onClick={download}
              >
                {"导出时间核对"}
              </button>
            </div>
            <Show when={error.value}>
              <p
                data-s-ziweicalendarinput=""
                role="alert"
                class={"zc-error " + sx.zcError}
              >
                {error.value}
              </p>
            </Show>
            <Show when={notice.value}>
              <p
                data-s-ziweicalendarinput=""
                role="status"
                class={"zc-note " + sx.zcNote}
              >
                {notice.value}
              </p>
            </Show>
          </form>
          <Show when={result.value}>
            <section
              data-s-ziweicalendarinput=""
              aria-label="公历时间核对结果"
              aria-live="polite"
              class={"zc-result " + sx.zcResult}
            >
              <Show
                when={result.value.status === "held"}
                fallback={
                  <Group>
                    <Show when={result.value.reason}>
                      <p
                        data-s-ziweicalendarinput=""
                        class={"zc-result-note " + sx.zcResultNote}
                      >
                        {result.value.reason}
                      </p>
                    </Show>
                    <For each={result.value.candidates}>
                      {(candidate, i) => (
                        <article
                          data-s-ziweicalendarinput=""
                          class={"zc-candidate " + sx.zcCandidate}
                        >
                          <h3 data-s-ziweicalendarinput="">
                            {result.value.candidates.length > 1
                              ? "候选 " + (i() + 1) + " · "
                              : ""}
                            {candidate.policyLabel}
                            {candidate.policiesEquivalent
                              ? " · 此时两种日界一致"
                              : ""}
                          </h3>
                          <dl data-s-ziweicalendarinput="">
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">
                                {"原记录偏移"}
                              </dt>
                              <dd data-s-ziweicalendarinput="">
                                {"UTC"}
                                {candidate.recordOffset}
                                {candidate.daylightSaving
                                  ? " · 当时夏令时"
                                  : ""}
                              </dd>
                            </div>
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">
                                {"UTC+8标准时"}
                              </dt>
                              <dd data-s-ziweicalendarinput="">
                                {candidate.standardTime.replace("T", " ")}
                              </dd>
                            </div>
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">
                                {"原记录日期农历"}
                              </dt>
                              <dd data-s-ziweicalendarinput="">
                                {candidate.recordSolarDate}
                                {" · "}
                                {lunarText(candidate.recordLunar)}
                              </dd>
                            </div>
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">
                                {"标准日期农历"}
                              </dt>
                              <dd data-s-ziweicalendarinput="">
                                {candidate.standardSolarDate}
                                {" · "}
                                {lunarText(candidate.standardLunar)}
                              </dd>
                            </div>
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">
                                {"试算采用日期"}
                              </dt>
                              <dd data-s-ziweicalendarinput="">
                                {candidate.calculationDate}
                                {candidate.dateShiftDays
                                  ? " · 按所选日界推进一天"
                                  : ""}
                              </dd>
                            </div>
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">
                                {"试算采用农历"}
                              </dt>
                              <dd data-s-ziweicalendarinput="">
                                {lunarText(candidate.lunar)}
                              </dd>
                            </div>
                            <div data-s-ziweicalendarinput="">
                              <dt data-s-ziweicalendarinput="">{"试算时辰"}</dt>
                              <dd data-s-ziweicalendarinput="">
                                {candidate.hour}
                                {"时"}
                              </dd>
                            </div>
                          </dl>
                          <Show
                            when={candidate.baseTrial.status === "held"}
                            fallback={
                              <Group>
                                <p
                                  data-s-ziweicalendarinput=""
                                  class={"zc-base-summary " + sx.zcBaseSummary}
                                >
                                  {"命宫在"}
                                  {candidate.baseTrial.candidates[0].life}
                                  {"，身宫在"}
                                  {candidate.baseTrial.candidates[0].body}
                                  {"。"}
                                </p>
                                <button
                                  data-s-ziweicalendarinput=""
                                  class="zc-text"
                                  onClick={() => {
                                    apply(candidate);
                                  }}
                                >
                                  {"带入"}
                                  {result.value.candidates.length > 1
                                    ? "候选 " + (i() + 1)
                                    : "该结果"}
                                  {"查看宫位图"}
                                </button>
                              </Group>
                            }
                          >
                            <p
                              data-s-ziweicalendarinput=""
                              class={"zc-held-note " + sx.zcHeldNote}
                            >
                              {candidate.baseTrial.reason}
                            </p>
                          </Show>
                        </article>
                      )}
                    </For>
                  </Group>
                }
              >
                <div
                  data-s-ziweicalendarinput=""
                  role="status"
                  class={"zc-held " + sx.zcHeld}
                >
                  <h3 data-s-ziweicalendarinput="">{"先核实这一处。"}</h3>
                  <p data-s-ziweicalendarinput="">{result.value.reason}</p>
                  <Show when={result.value.civil.candidates.length}>
                    <p
                      data-s-ziweicalendarinput=""
                      class={"zc-note " + sx.zcNote}
                    >
                      {"绝对时刻已经还原并保留；当前没有据此安置宫位。"}
                    </p>
                  </Show>
                </div>
              </Show>
              <p data-s-ziweicalendarinput="" class={"zc-note " + sx.zcNote}>
                {result.value.boundary}
              </p>
            </section>
          </Show>
          <details
            data-s-ziweicalendarinput=""
            class={"zc-sources " + sx.zcSources}
          >
            <summary data-s-ziweicalendarinput="">
              {"时间数据与日历核验范围"}
            </summary>
            <p data-s-ziweicalendarinput="">
              {"北京时间历史偏移采用 "}
              <a
                data-s-ziweicalendarinput=""
                href={ZIWEI_TIME_SOURCE.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {"IANA tzdb 2026f · Asia/Shanghai"}
              </a>
              {
                "，固定处理1986—1991年的夏令时起止。未来时间法规变化需要更新数据。"
              }
            </p>
            <p data-s-ziweicalendarinput="">
              {"日历计算使用 lunar-javascript 1.7.8，独立核验采用香港天文台的"}
              <a
                data-s-ziweicalendarinput=""
                href="https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2023e.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                {"2023年历表"}
              </a>
              {"和"}
              <a
                data-s-ziweicalendarinput=""
                href="https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2024e.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                {"2024年历表"}
              </a>
              {"；其他年份仍需扩大核对。"}
            </p>
            <p data-s-ziweicalendarinput="">
              {
                "换日与是否使用太阳时属于待核定的流派选择，分别保存，不当作时区换算的事实。"
              }
            </p>
          </details>
        </div>
      </details>
    </>
  );
}
