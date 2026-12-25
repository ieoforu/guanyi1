import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  nodeRef,
} from "../state";
import { sx } from "./ZiweiChart.stylex";
import { For, Show } from "solid-js";

import { buildZiweiChart, ZIWEI_CHART_VERSION } from "../ziweiChart.js";
import { ZIWEI_BRANCHES, ZIWEI_BRANCH_POSITIONS } from "../ziweiBase.js";
import { readZiweiPalace } from "../ziweiPalaceReading.js";
import { scrollTo } from "../motion";
import { ZIWEI_SUPPORT_COLORS } from "../data/ziweiSupport.js";
import ZiweiTransformationReview from "./ZiweiTransformationReview.tsx";
import "./ZiweiChart.css";
export default function ZiweiChart(incoming: any = {}) {
  const props = incoming;
  const form = mutableCell({
    date: "",
    time: "",
    recordBasis: "legal-clock",
    dayBoundary: "compare",
  });
  const packet = cell(null),
    selectedId = cell(""),
    selectedBranch = cell(null),
    isDemo = cell(false),
    error = cell(""),
    notice = cell("");
  const readingRoot = cell(null);
  const showSupport = cell(true);
  const candidate = derived(() =>
    packet.value?.candidates.find((c) => c.id === selectedId.value),
  );
  const chart = derived(() => candidate.value?.chart || null);
  const reading = derived(() =>
    chart.value && selectedBranch.value !== null
      ? readZiweiPalace(chart.value, selectedBranch.value)
      : null,
  );
  const palaces = derived(() =>
    chart.value
      ? [...chart.value.palaces].sort((a, b) => a.branchIndex - b.branchIndex)
      : [],
  );
  const relatedBranches = derived(
    () => reading.value?.related.map((p) => p.branchIndex) || [],
  );
  observe(
    form,
    () => {
      packet.value = null;
      selectedId.value = "";
      selectedBranch.value = null;
      isDemo.value = false;
      error.value = "";
      notice.value = "出生资料已更改，请重新排盘。";
    },
    {
      deep: true,
      flush: "sync",
    },
  );
  observe(
    selectedId,
    () => {
      selectedBranch.value =
        chart.value?.palaces.find((p) => p.name === "命宫")?.branchIndex ??
        null;
    },
    {
      flush: "sync",
    },
  );
  function input() {
    if (!form.value.date || !form.value.time)
      throw new Error("请填写出生日期和钟表时间。");
    return {
      wallTime: form.value.date + "T" + form.value.time,
      recordBasis: form.value.recordBasis,
      dayBoundary: form.value.dayBoundary,
      calculationBasis: "standard-beijing",
    };
  }
  function create() {
    packet.value = null;
    selectedId.value = "";
    selectedBranch.value = null;
    error.value = "";
    notice.value = "";
    isDemo.value = false;
    try {
      packet.value = buildZiweiChart(input());
      if (packet.value.candidates.length === 1)
        selectedId.value = packet.value.candidates[0].id;
    } catch (e) {
      error.value = e.message;
    }
  }
  function demo() {
    packet.value = buildZiweiChart({
      wallTime: "2024-02-10T12:00",
      recordBasis: "standard-beijing",
      dayBoundary: "compare",
      calculationBasis: "standard-beijing",
    });
    selectedId.value = packet.value.candidates[0].id;
    isDemo.value = true;
    error.value = "";
    notice.value = "";
  }
  function choosePalace(branch) {
    selectedBranch.value = branch;
  }
  function candidateLabel(c) {
    return `${c.time.standardTime.replace("T", " ")} · ${c.time.policyLabel}${c.chart ? " · 命宫" + c.chart.life : " · 暂缓安星"}`;
  }
  function exportChart() {
    const data = {
      ...packet.value,
      example: isDemo.value,
      selectedCandidateId: selectedId.value,
      selectedBranch: selectedBranch.value,
      reading: reading.value,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `观易-紫微${isDemo.value ? "示例" : "命盘"}-${ZIWEI_CHART_VERSION}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  demo();

  return (
    <>
      <section
        data-s-ziweichart=""
        id="zw-chart"
        aria-labelledby="z-chart-title"
        class={["z-chart-section", sx.zChartSection]}
      >
        <header
          data-s-ziweichart=""
          class={["z-chart-heading", sx.zChartHeading]}
        >
          <div data-s-ziweichart="">
            <p data-s-ziweichart="" class={["z-overline", sx.zOverline]}>
              {"观星入盘"}
            </p>
            <h2 data-s-ziweichart="" id="z-chart-title">
              {"一盘十二宫，"}
              <span data-s-ziweichart="">{"读懂不同的自己。"}</span>
            </h2>
          </div>
          <p data-s-ziweichart="">
            {"落笔生辰，星曜各归其位。"}
            <br data-s-ziweichart="" />
            {"点击一宫，展开这一面的解读。"}
          </p>
        </header>
        <form
          data-s-ziweichart=""
          class={["z-birth-form", sx.zBirthForm]}
          onSubmit={($event) => {
            $event.preventDefault();
            create();
          }}
        >
          <div data-s-ziweichart="" class={["z-birth-fields", sx.zBirthFields]}>
            <label data-s-ziweichart="">
              {"公历出生日期"}
              <input
                data-s-ziweichart=""
                value={form.value.date}
                type="date"
                min="1950-01-01"
                max="2099-12-31"
                required={true}
                onInput={($event) => {
                  form.value.date = $event.currentTarget.value;
                }}
              />
            </label>
            <label data-s-ziweichart="">
              {"出生钟表时间"}
              <input
                data-s-ziweichart=""
                value={form.value.time}
                type="time"
                required={true}
                onInput={($event) => {
                  form.value.time = $event.currentTarget.value;
                }}
              />
            </label>
            <button
              data-s-ziweichart=""
              type="submit"
              class={["z-create", sx.zCreate]}
            >
              {"生成命盘 "}
              <span data-s-ziweichart="" aria-hidden="true">
                {"↗"}
              </span>
            </button>
            <button
              data-s-ziweichart=""
              type="button"
              class={["z-demo", sx.zDemo]}
              onClick={demo}
            >
              {"先看示例"}
            </button>
          </div>
          <details data-s-ziweichart="" class={["z-settings", sx.zSettings]}>
            <summary data-s-ziweichart="">
              {"时间口径 "}
              <span data-s-ziweichart="">{"中国大陆 · 北京时间"}</span>
            </summary>
            <div
              data-s-ziweichart=""
              class={["z-settings-content", sx.zSettingsContent]}
            >
              <label data-s-ziweichart="">
                {"这份时间记录"}
                <select
                  data-s-ziweichart=""
                  ref={selectValue(() => form.value.recordBasis)}
                  onChange={($event) => {
                    form.value.recordBasis = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweichart="" value="legal-clock">
                    {"当时钟表原始记录（自动核夏令时）"}
                  </option>
                  <option data-s-ziweichart="" value="standard-beijing">
                    {"已经校正为东八区标准时"}
                  </option>
                  <option data-s-ziweichart="" value="unknown">
                    {"暂不清楚记录口径"}
                  </option>
                </select>
              </label>
              <label data-s-ziweichart="">
                {"子时换日"}
                <select
                  data-s-ziweichart=""
                  ref={selectValue(() => form.value.dayBoundary)}
                  onChange={($event) => {
                    form.value.dayBoundary = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweichart="" value="compare">
                    {"23点时保留两种候选"}
                  </option>
                  <option data-s-ziweichart="" value="midnight">
                    {"0点换日"}
                  </option>
                  <option data-s-ziweichart="" value="zi-start">
                    {"23点换日"}
                  </option>
                </select>
              </label>
              <p data-s-ziweichart="">
                {
                  "当前支持1950—2099年中国大陆出生记录，按东八区标准时演算。海外时区、真太阳时及闰月安星尚未开放；时间或换日有分歧时分别展示，不自动替你选定。"
                }
              </p>
            </div>
          </details>
          <Show when={error.value}>
            <p
              data-s-ziweichart=""
              role="alert"
              class={["z-form-error", sx.zFormError]}
            >
              {error.value}
            </p>
          </Show>
          <Show when={notice.value}>
            <p
              data-s-ziweichart=""
              role="status"
              class={["z-form-notice", sx.zFormNotice]}
            >
              {notice.value}
            </p>
          </Show>
        </form>
        <Show when={packet.value?.candidates.length > 1}>
          <div data-s-ziweichart="" class="z-candidates">
            <h3 data-s-ziweichart="">
              {"出生时间有 "}
              {packet.value.candidates.length}
              {" 个候选，请选择后查看"}
            </h3>
            <p data-s-ziweichart="">{packet.value.reason}</p>
            <label data-s-ziweichart="">
              {"查看哪一份候选"}
              <select
                data-s-ziweichart=""
                ref={selectValue(() => selectedId.value)}
                onChange={($event) => {
                  selectedId.value = $event.currentTarget.value;
                }}
              >
                <option data-s-ziweichart="" disabled={true} value="">
                  {"请选择，不合并不同口径"}
                </option>
                <For each={packet.value.candidates}>
                  {(c) => (
                    <option data-s-ziweichart="" value={c.id}>
                      {candidateLabel(c)}
                    </option>
                  )}
                </For>
              </select>
            </label>
          </div>
        </Show>
        <Show
          when={
            packet.value &&
            (packet.value.status === "held" ||
              (candidate.value && !chart.value))
          }
        >
          <div data-s-ziweichart="" role="status" class="z-held">
            <h3 data-s-ziweichart="">{"这份资料暂时不能生成命盘"}</h3>
            <p data-s-ziweichart="">
              {candidate.value?.reason || packet.value.reason}
            </p>
            <p data-s-ziweichart="">
              {"请核对记录后再试，或先查看示例盘的交互。"}
            </p>
          </div>
        </Show>
        <Show
          when={chart.value}
          fallback={
            <Show when={!packet.value}>
              <div data-s-ziweichart="" class={["z-chart-idle", sx.zChartIdle]}>
                <span data-s-ziweichart="" aria-hidden="true">
                  {"✧"}
                </span>
                <h3 data-s-ziweichart="">{"星盘，始于你的生辰。"}</h3>
                <p data-s-ziweichart="">{"填写资料后生成命盘，或先看示例。"}</p>
                <button data-s-ziweichart="" type="button" onClick={demo}>
                  {"浏览示例命盘 ↗"}
                </button>
              </div>
            </Show>
          }
        >
          <div data-s-ziweichart="" class={["z-chart-result", sx.zChartResult]}>
            <div
              data-s-ziweichart=""
              class={["z-chart-toolbar", sx.zChartToolbar]}
            >
              <span
                data-s-ziweichart=""
                class={{
                  "z-demo-badge": isDemo.value,
                }}
              >
                {isDemo.value ? "示例命盘 · 非个人资料" : "本次命盘"}{" "}
                <small data-s-ziweichart="">{"主辅星基础盘"}</small>
              </span>
              <button data-s-ziweichart="" type="button" onClick={exportChart}>
                {"导出盘面 ↗"}
              </button>
            </div>
            <div
              data-s-ziweichart=""
              role="group"
              aria-label="命盘显示方式"
              class={["z-chart-view", sx.zChartView]}
            >
              <span data-s-ziweichart="">{"盘面显示"}</span>
              <button
                data-s-ziweichart=""
                type="button"
                aria-pressed={!showSupport.value ? "true" : "false"}
                onClick={() => {
                  showSupport.value = false;
                }}
              >
                {"主星"}
              </button>
              <button
                data-s-ziweichart=""
                type="button"
                aria-pressed={showSupport.value ? "true" : "false"}
                onClick={() => {
                  showSupport.value = true;
                }}
              >
                {"主辅星"}
              </button>
            </div>
            <div
              data-s-ziweichart=""
              role="group"
              aria-label="十二宫命盘，点击宫位查看下方解读"
              class={["z-palace-grid", sx.zPalaceGrid]}
            >
              <For each={palaces.value}>
                {(p) => (
                  <button
                    data-s-ziweichart=""
                    type="button"
                    style={{
                      "grid-row": ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],
                      "grid-column": ZIWEI_BRANCH_POSITIONS[p.branchIndex][1],
                    }}
                    aria-pressed={
                      selectedBranch.value === p.branchIndex ? "true" : "false"
                    }
                    aria-label={`${p.name}，${p.ganzhi}，${p.majorStars.map((s) => s.name).join("、") || "无十四主星"}${showSupport.value && p.supportStars.length ? "，辅星" + p.supportStars.map((s) => s.name).join("、") : ""}${p.isBody ? "，身宫" : ""}`}
                    aria-controls="z-palace-reading"
                    class={[
                      "z-palace",
                      sx.zPalace,
                      {
                        "is-related": relatedBranches.value.includes(
                          p.branchIndex,
                        ),
                      },
                    ]}
                    onClick={() => {
                      choosePalace(p.branchIndex);
                    }}
                  >
                    <span
                      data-s-ziweichart=""
                      class={["z-palace-top", sx.zPalaceTop]}
                    >
                      <span data-s-ziweichart="">{p.ganzhi}</span>
                      <Show when={p.isBody}>
                        <i data-s-ziweichart="">{"身宫"}</i>
                      </Show>
                    </span>
                    <span
                      data-s-ziweichart=""
                      class={["z-palace-stars", sx.zPalaceStars]}
                    >
                      <For each={p.majorStars}>
                        {(s) => (
                          <span data-s-ziweichart="" class={s.group}>
                            {s.name}
                          </span>
                        )}
                      </For>
                      <Show when={!p.majorStars.length}>
                        <small data-s-ziweichart="">{"无主星"}</small>
                      </Show>
                    </span>
                    <Show when={showSupport.value}>
                      <span
                        data-s-ziweichart=""
                        class={["z-palace-support", sx.zPalaceSupport]}
                      >
                        <For each={p.supportStars}>
                          {(s) => (
                            <span
                              data-s-ziweichart=""
                              style={{
                                color: ZIWEI_SUPPORT_COLORS[s.tone],
                              }}
                            >
                              {s.name}
                            </span>
                          )}
                        </For>
                      </span>
                    </Show>
                    <span
                      data-s-ziweichart=""
                      class={["z-palace-name", sx.zPalaceName]}
                    >
                      {p.name}
                      <Show when={selectedBranch.value === p.branchIndex}>
                        <span data-s-ziweichart="" aria-hidden="true">
                          {"✧"}
                        </span>
                      </Show>
                    </span>
                  </button>
                )}
              </For>
              <div
                data-s-ziweichart=""
                class={["z-chart-center", sx.zChartCenter]}
              >
                <span
                  data-s-ziweichart=""
                  aria-hidden="true"
                  class={["z-center-seal", sx.zCenterSeal]}
                >
                  {"✦"}
                </span>
                <p
                  data-s-ziweichart=""
                  class={["z-center-brand", sx.zCenterBrand]}
                >
                  {"观 易"}
                </p>
                <h3 data-s-ziweichart="">{"紫微命盘"}</h3>
                <p data-s-ziweichart="">
                  {candidate.value.time.standardTime.slice(0, 10)}
                  <br data-s-ziweichart="" />
                  {candidate.value.time.standardTime.slice(11, 16)}
                  {" · "}
                  {candidate.value.time.hour}
                  {"时"}
                </p>
                <p data-s-ziweichart="" class="z-center-lunar">
                  {"农历"}
                  {candidate.value.time.lunar.year}
                  {"年"}
                  <br data-s-ziweichart="" />
                  {candidate.value.time.lunar.leap ? "闰" : ""}
                  {candidate.value.time.lunar.month}
                  {"月"}
                  {candidate.value.time.lunar.day}
                  {"日"}
                </p>
                <div
                  data-s-ziweichart=""
                  class={["z-center-bureau", sx.zCenterBureau]}
                >
                  {chart.value.fiveElement.label}
                </div>
                <small data-s-ziweichart="">
                  {"命宫"}
                  {chart.value.life}
                  {" · 身宫"}
                  {chart.value.body}
                  <br data-s-ziweichart="" />
                  {candidate.value.time.policyLabel}
                </small>
                <span
                  data-s-ziweichart=""
                  class={["z-center-hint", sx.zCenterHint]}
                >
                  {"点亮一宫 · 向下细读"}
                </span>
              </div>
            </div>
            <Show when={reading.value}>
              <button
                data-s-ziweichart=""
                type="button"
                class={["z-selection-preview", sx.zSelectionPreview]}
                onClick={() => {
                  scrollTo("#z-palace-reading", {
                    offset: -95,
                  });
                }}
              >
                <span data-s-ziweichart="">
                  {reading.value.palace.name}
                  <small data-s-ziweichart="">
                    {reading.value.theme.title}
                  </small>
                </span>
                <span data-s-ziweichart="">
                  {"阅读解盘 "}
                  <i data-s-ziweichart="" aria-hidden="true">
                    {"↓"}
                  </i>
                </span>
              </button>
            </Show>
            <div
              data-s-ziweichart=""
              class={["z-chart-footnote", sx.zChartFootnote]}
            >
              <span data-s-ziweichart="">
                <i data-s-ziweichart="" class="z-key-selected" />
                {"当前宫位"}
              </span>
              <span data-s-ziweichart="">
                <i data-s-ziweichart="" class="z-key-related" />
                {"关联三宫"}
              </span>
              <p data-s-ziweichart="">
                {
                  "已排十四主星与十四辅星；其余杂曜、庙旺、四化及运限待补齐。颜色只区分类别，不表示吉凶评分。"
                }
              </p>
            </div>
            <Show when={reading.value}>
              <section
                data-s-ziweichart=""
                id="z-palace-reading"
                ref={nodeRef(readingRoot)}
                aria-labelledby="z-reading-title"
                aria-live="polite"
                aria-atomic="true"
                class={["z-reading", sx.zReading]}
              >
                <div
                  data-s-ziweichart=""
                  class={["z-reading-heading", sx.zReadingHeading]}
                >
                  <div data-s-ziweichart="">
                    <span
                      data-s-ziweichart=""
                      class={["z-reading-number", sx.zReadingNumber]}
                    >
                      {String(reading.value.palace.branchIndex + 1).padStart(
                        2,
                        "0",
                      )}
                      {" / "}
                      {ZIWEI_BRANCHES[reading.value.palace.branchIndex]}
                    </span>
                    <p
                      data-s-ziweichart=""
                      class={["z-overline", sx.zOverline]}
                    >
                      {reading.value.palace.name}
                      {" · 宫位解读"}
                    </p>
                    <h3 data-s-ziweichart="" id="z-reading-title">
                      {reading.value.theme.title}
                    </h3>
                  </div>
                  <span
                    data-s-ziweichart=""
                    aria-hidden="true"
                    class={["z-reading-glyph", sx.zReadingGlyph]}
                  >
                    {reading.value.palace.branch}
                  </span>
                </div>
                <p
                  data-s-ziweichart=""
                  class={["z-reading-fact", sx.zReadingFact]}
                >
                  {reading.value.facts}
                </p>
                <p
                  data-s-ziweichart=""
                  class={["z-reading-intro", sx.zReadingIntro]}
                >
                  {reading.value.theme.intro}
                </p>
                <div
                  data-s-ziweichart=""
                  class={["z-reading-angle", sx.zReadingAngle]}
                >
                  <span data-s-ziweichart="">{"这宫先这样读"}</span>
                  <p data-s-ziweichart="">{reading.value.readingAngle}</p>
                </div>
                <Show
                  when={reading.value.starNotes.length}
                  fallback={
                    <div
                      data-s-ziweichart=""
                      class={["z-empty-reading", sx.zEmptyReading]}
                    >
                      <h4 data-s-ziweichart="">{"空宫，也有它的阅读方式"}</h4>
                      <p data-s-ziweichart="">
                        {reading.value.combinationNote}
                      </p>
                      <p data-s-ziweichart="">
                        {"对面是"}
                        {reading.value.opposite.name}
                        {"（"}
                        {reading.value.opposite.ganzhi}
                        {"），主星为"}
                        {reading.value.opposite.majorStars
                          .map((s) => s.name)
                          .join("、") || "无十四主星"}
                        {
                          "。传统读法会把对宫作为参考；参考不等于将星曜移动到本宫。"
                        }
                      </p>
                    </div>
                  }
                >
                  <div
                    data-s-ziweichart=""
                    class={["z-star-notes", sx.zStarNotes]}
                  >
                    <For each={reading.value.starNotes}>
                      {(s) => (
                        <article data-s-ziweichart="">
                          <div data-s-ziweichart="">
                            <h4 data-s-ziweichart="">{s.name}</h4>
                            <span data-s-ziweichart="">{s.tag}</span>
                          </div>
                          <p data-s-ziweichart="">{s.text}</p>
                        </article>
                      )}
                    </For>
                  </div>
                </Show>
                <Show when={reading.value.starNotes.length}>
                  <p
                    data-s-ziweichart=""
                    class={["z-combination-note", sx.zCombinationNote]}
                  >
                    {reading.value.combinationNote}
                  </p>
                </Show>
                <Show when={reading.value.supportAvailable}>
                  <section
                    data-s-ziweichart=""
                    aria-labelledby="z-support-title"
                    class={["z-support-reading", sx.zSupportReading]}
                  >
                    <div
                      data-s-ziweichart=""
                      class={["z-support-heading", sx.zSupportHeading]}
                    >
                      <h4 data-s-ziweichart="" id="z-support-title">
                        {"同宫辅星，补充看这一面"}
                      </h4>
                      <small data-s-ziweichart="">
                        {reading.value.supportNotes.length}
                        {" 颗"}
                      </small>
                    </div>
                    <p data-s-ziweichart="">{reading.value.supportFact}</p>
                    <Show when={reading.value.supportNotes.length}>
                      <dl data-s-ziweichart="">
                        <For each={reading.value.supportNotes}>
                          {(s) => (
                            <div data-s-ziweichart="">
                              <dt data-s-ziweichart="">
                                {s.name}
                                <small data-s-ziweichart="">{s.tag}</small>
                              </dt>
                              <dd data-s-ziweichart="">{s.text}</dd>
                            </div>
                          )}
                        </For>
                      </dl>
                    </Show>
                    <Show when={reading.value.supportNotes.length}>
                      <p data-s-ziweichart="" class="z-support-scope">
                        {
                          "以上为基础词义，需要结合主星与全盘；同宫星曜不按数量相加成吉凶。"
                        }
                      </p>
                    </Show>
                  </section>
                </Show>
                <div
                  data-s-ziweichart=""
                  class={["z-reading-bottom", sx.zReadingBottom]}
                >
                  <div data-s-ziweichart="" class="z-related">
                    <h4 data-s-ziweichart="">{"放回全盘，一起看"}</h4>
                    <p data-s-ziweichart="">
                      {
                        "与本宫相隔四格的两宫，加上正对面的宫位，构成传统所说的“三方四正”。点击可继续阅读。"
                      }
                    </p>
                    <div data-s-ziweichart="">
                      <For each={reading.value.related}>
                        {(p, i) => (
                          <button
                            data-s-ziweichart=""
                            type="button"
                            onClick={() => {
                              choosePalace(p.branchIndex);
                            }}
                          >
                            <small data-s-ziweichart="">
                              {i() === 2 ? "对宫" : "三合"}
                            </small>
                            {p.name}
                            <span data-s-ziweichart="" aria-hidden="true">
                              {"↗"}
                            </span>
                          </button>
                        )}
                      </For>
                    </div>
                  </div>
                  <div data-s-ziweichart="" class="z-reflection">
                    <h4 data-s-ziweichart="">{"带回生活的两个问题"}</h4>
                    <For each={reading.value.theme.questions}>
                      {(q, i) => (
                        <p data-s-ziweichart="">
                          <small data-s-ziweichart="">
                            {"0"}
                            {i() + 1}
                          </small>
                          {q}
                        </p>
                      )}
                    </For>
                  </div>
                </div>
                <details
                  data-s-ziweichart=""
                  class={["z-reading-details", sx.zReadingDetails]}
                >
                  <summary data-s-ziweichart="">
                    {"查看排盘依据与解读范围"}
                  </summary>
                  <div data-s-ziweichart="">
                    <p data-s-ziweichart="">{reading.value.scope}</p>
                    <p data-s-ziweichart="">
                      {"概念参考"}
                      <a
                        data-s-ziweichart=""
                        href={reading.value.source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {reading.value.source.title}
                      </a>
                      <Show when={reading.value.supportSource}>
                        <a
                          data-s-ziweichart=""
                          href={reading.value.supportSource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {reading.value.supportSource.title}
                        </a>
                      </Show>
                      {"，这里只提供基础词义说明，不套用单星断语。"}
                    </p>
                    <ol data-s-ziweichart="">
                      <For each={chart.value.steps}>
                        {(step, i) => <li data-s-ziweichart="">{step.text}</li>}
                      </For>
                    </ol>
                    <p data-s-ziweichart="">
                      {"输入记录："}
                      {packet.value.calendar.civil.normalizedRecord}
                      {"；采用标准时："}
                      {candidate.value.time.standardTime}
                      {"。生年采用当前候选的农历年，"}
                      {candidate.value.time.policyLabel}
                      {"。"}
                    </p>
                    <p data-s-ziweichart="">
                      {"主星安星来源："}
                      {candidate.value.major.majorSource.title}
                      {"（"}
                      {candidate.value.major.majorSource.locator}
                      {"）。"}
                      {candidate.value.major.majorSource.identity}
                    </p>
                    <p data-s-ziweichart="">
                      {"辅星安星来源："}
                      {candidate.value.support.source.title}
                      {"（"}
                      {candidate.value.support.source.locator}
                      {"）。年支采用"}
                      {candidate.value.support.input.yearBranch}
                      {"，天马采用年系排法。"}
                    </p>
                    <p data-s-ziweichart="">
                      {
                        "当前资料与软件默认四化表的三处化科差异已登记，尚未在盘面使用任一四化表。"
                      }
                    </p>
                    <p data-s-ziweichart="">
                      {candidate.value.major.verificationScope}
                    </p>
                    <p data-s-ziweichart="">{ZIWEI_CHART_VERSION}</p>
                  </div>
                </details>
                <Show when={candidate.value.transformationReview}>
                  <details
                    data-s-ziweichart=""
                    class={["z-reading-details", sx.zReadingDetails]}
                  >
                    <summary data-s-ziweichart="">{"核对生年四化"}</summary>
                    <ZiweiTransformationReview
                      review={candidate.value.transformationReview}
                      branchIndex={selectedBranch.value}
                    />
                  </details>
                </Show>
              </section>
            </Show>
          </div>
        </Show>
        <p data-s-ziweichart="" class={["z-privacy", sx.zPrivacy]}>
          {"出生资料只在当前页面计算，不自动保存或上传。"}
        </p>
      </section>
    </>
  );
}
