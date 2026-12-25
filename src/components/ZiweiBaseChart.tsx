import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  toNumber,
  toggleChoice,
} from "../state";
import { sx } from "./ZiweiBaseChart.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import ZiweiCalendarInput from "./ZiweiCalendarInput.tsx";
import { buildZiweiMajor, stemForZiweiLunarYear } from "../ziweiMajor.js";
import { ZIWEI_HEAVENLY_STEMS } from "../data/ziweiMajor.js";
import {
  buildZiweiBase,
  ZIWEI_BRANCHES,
  ZIWEI_BRANCH_POSITIONS,
} from "../ziweiBase.js";
import {
  ZIWEI_BASE_RULES,
  ZIWEI_RESEARCH_SOURCES,
} from "../data/ziweiResearch.js";
import "./ZiweiBaseChart.css";
export default function ZiweiBaseChart(incoming: any = {}) {
  const props = incoming;
  const months = [
    "正月",
    "二月",
    "三月",
    "四月",
    "五月",
    "六月",
    "七月",
    "八月",
    "九月",
    "十月",
    "十一月",
    "十二月",
  ];
  const form = mutableCell({
    lunarMonth: 1,
    monthKind: "regular",
    hours: [0],
  });
  const result = cell(null),
    error = cell(""),
    notice = cell(""),
    activeId = cell(""),
    focusedBranch = cell(2);
  const calendarBinding = cell(null);
  const chartMode = cell("base"),
    starInput = mutableCell({
      yearStem: "",
      lunarDay: "",
      lunarYear: null,
      yearBasis: "supplied-stem",
    });
  let importingCalendar = false;
  const active = derived(
    () =>
      result.value?.candidates.find((c) => c.id === activeId.value) ||
      result.value?.candidates[0] ||
      null,
  );
  const focused = derived(
    () =>
      active.value?.palaces.find(
        (p) => p.branchIndex === focusedBranch.value,
      ) || null,
  );
  function invalidateInputs() {
    result.value = null;
    error.value = "";
    notice.value = "";
    activeId.value = "";
    if (!importingCalendar) {
      calendarBinding.value = null;
      starInput.value.yearBasis = "supplied-stem";
      starInput.value.lunarYear = null;
    }
  }
  observe(form, invalidateInputs, {
    deep: true,
    flush: "sync",
  });
  observe(
    () => [starInput.value.yearStem, starInput.value.lunarDay],
    invalidateInputs,
    {
      flush: "sync",
    },
  );
  observe(
    chartMode,
    () => {
      result.value = null;
      error.value = "";
      notice.value = "";
      activeId.value = "";
    },
    {
      flush: "sync",
    },
  );
  function applyCalendar(e) {
    const selected = e.timeVerification.candidates.find(
      (c) => c.id === e.selectedCandidateId,
    );
    importingCalendar = true;
    try {
      form.value = {
        ...e.baseInput,
        hours: [...e.baseInput.hours],
      };
      starInput.value = {
        yearStem: stemForZiweiLunarYear(selected.lunar.year),
        lunarDay: selected.lunar.day,
        lunarYear: selected.lunar.year,
        yearBasis: "candidate-lunar-year",
      };
    } finally {
      importingCalendar = false;
    }
    calculate();
    calendarBinding.value = {
      selectedCandidateId: e.selectedCandidateId,
      result: e.timeVerification,
    };
    notice.value = "已带入公历核对候选，时间与换日依据会随本次试算导出。";
  }
  function calendarChanged() {
    if (!calendarBinding.value) return;
    form.value = {
      lunarMonth: 1,
      monthKind: "unknown",
      hours: [],
    };
    starInput.value = {
      yearStem: "",
      lunarDay: "",
      lunarYear: null,
      yearBasis: "supplied-stem",
    };
    notice.value = "公历资料已改动，请重新核对并带入；原宫位图已停止显示。";
  }
  function selectCandidate(id) {
    activeId.value = id;
    focusedBranch.value = active.value.palaces.find(
      (p) => p.name === "命宫",
    ).branchIndex;
  }
  function calculate() {
    try {
      const next =
        chartMode.value === "major"
          ? buildZiweiMajor({
              ...form.value,
              ...starInput.value,
            })
          : buildZiweiBase(form.value);
      result.value = next;
      error.value = "";
      notice.value = "";
      if (next.candidates.length) selectCandidate(next.candidates[0].id);
    } catch (e) {
      result.value = null;
      error.value = e.message;
    }
  }
  function example(kind) {
    chartMode.value = kind === "major" ? "major" : "base";
    form.value =
      kind === "uncertain"
        ? {
            lunarMonth: 6,
            monthKind: "regular",
            hours: [3, 4],
          }
        : kind === "leap"
          ? {
              lunarMonth: 2,
              monthKind: "leap",
              hours: [0],
            }
          : {
              lunarMonth: 1,
              monthKind: "regular",
              hours: [0],
            };
    if (kind === "major")
      starInput.value = {
        yearStem: "甲",
        lunarDay: 1,
        lunarYear: null,
        yearBasis: "supplied-stem",
      };
    calculate();
  }
  function allHours() {
    form.value.hours =
      form.value.hours.length === 12 ? [] : ZIWEI_BRANCHES.map((_, i) => i);
  }
  function download() {
    if (!result.value) return;
    const packet = {
      ...result.value,
      selectedCandidateId: active.value?.id || null,
      calendarEvidence: calendarBinding.value,
      provenance: {
        source: ZIWEI_RESEARCH_SOURCES.find(
          (s) => s.id === result.value.sourceId,
        ),
        rules: ZIWEI_BASE_RULES,
      },
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(packet, null, 2)], {
        type: "application/json;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "观易-紫微基础试算.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice.value = "已生成基础试算下载，包含输入、候选、规则版本和来源。";
  }

  return (
    <>
      <section
        data-s-ziweibasechart=""
        id="zw-basechart"
        aria-labelledby="zw-base-title"
        class={["zb-section", sx.zbSection]}
      >
        <header data-s-ziweibasechart="" class={["zb-heading", sx.zbHeading]}>
          <p data-s-ziweibasechart="" class={["zb-eyebrow", sx.zbEyebrow]}>
            {"从一条规则，看懂一步计算"}
          </p>
          <h2 data-s-ziweibasechart="" id="zw-base-title">
            {"命身有位，来处可寻。"}
          </h2>
          <p data-s-ziweibasechart="">
            {"输入已确认的农历月份与时辰，演算命身十二宫。"}
            <br data-s-ziweibasechart="" />
            {"再补充生年干与农历日，可试算五行局和十四主星；当前仍为研究版。"}
          </p>
        </header>
        <ZiweiCalendarInput
          onApply={applyCalendar}
          onChanged={calendarChanged}
        />
        <div
          data-s-ziweibasechart=""
          role="group"
          aria-label="基础试算教学示例"
          class={["zb-examples", sx.zbExamples]}
        >
          <span data-s-ziweibasechart="">{"先看一个示例"}</span>
          <button
            data-s-ziweibasechart=""
            onClick={() => {
              example("standard");
            }}
          >
            {"正月子时"}
          </button>
          <button
            data-s-ziweibasechart=""
            onClick={() => {
              example("major");
            }}
          >
            {"甲年正月初一 · 十四主星"}
          </button>
          <button
            data-s-ziweibasechart=""
            onClick={() => {
              example("uncertain");
            }}
          >
            {"六月 · 卯辰待定"}
          </button>
          <button
            data-s-ziweibasechart=""
            onClick={() => {
              example("leap");
            }}
          >
            {"闰月 · 需复核"}
          </button>
        </div>
        <div data-s-ziweibasechart="" class={["zb-layout", sx.zbLayout]}>
          <form
            data-s-ziweibasechart=""
            class={["zb-form", sx.zbForm]}
            onSubmit={($event) => {
              $event.preventDefault();
              calculate();
            }}
          >
            <label
              data-s-ziweibasechart=""
              class={["zb-mode-label", sx.zbModeLabel]}
            >
              {"试算内容"}
              <select
                data-s-ziweibasechart=""
                ref={selectValue(() => chartMode.value)}
                onChange={($event) => {
                  chartMode.value = $event.currentTarget.value;
                }}
              >
                <option data-s-ziweibasechart="" value="base">
                  {"命身十二宫"}
                </option>
                <option data-s-ziweibasechart="" value="major">
                  {"五行局与十四主星"}
                </option>
              </select>
            </label>
            <Show when={chartMode.value === "major"}>
              <div
                data-s-ziweibasechart=""
                class={["zb-form-row", sx.zbFormRow]}
              >
                <label data-s-ziweibasechart="">
                  {"本次采用的生年干"}
                  <select
                    data-s-ziweibasechart=""
                    ref={selectValue(() => starInput.value.yearStem)}
                    onChange={($event) => {
                      starInput.value.yearStem = $event.currentTarget.value;
                    }}
                  >
                    <option data-s-ziweibasechart="" value="">
                      {"请明确选取"}
                    </option>
                    <For each={ZIWEI_HEAVENLY_STEMS}>
                      {(stem) => (
                        <option data-s-ziweibasechart="" value={stem}>
                          {stem}
                        </option>
                      )}
                    </For>
                  </select>
                </label>
                <label data-s-ziweibasechart="">
                  {"采用的农历出生日"}
                  <input
                    data-s-ziweibasechart=""
                    value={starInput.value.lunarDay}
                    type="number"
                    min="1"
                    max="30"
                    placeholder="初一为1，三十为30"
                    onInput={($event) => {
                      starInput.value.lunarDay = toNumber(
                        $event.currentTarget.value,
                      );
                    }}
                  />
                </label>
              </div>
            </Show>
            <Show when={chartMode.value === "major"}>
              <p data-s-ziweibasechart="" class={["zb-note", sx.zbNote]}>
                {starInput.value.yearBasis === "candidate-lunar-year"
                  ? "按所选候选的农历" +
                    starInput.value.lunarYear +
                    "年取年干；这是本次研究口径。"
                  : "生年干须明确提供；不按公历年或生肖猜填。农历日需与实际年月核对。"}
              </p>
            </Show>
            <p data-s-ziweibasechart="" class={["zb-note", sx.zbNote]}>
              {
                "默认值为教学示例，请按已核实资料选择。这里不把公历月份换成农历，也不从钟表时间推定时辰。"
              }
            </p>
            <div data-s-ziweibasechart="" class={["zb-form-row", sx.zbFormRow]}>
              <label data-s-ziweibasechart="">
                {"已确认的农历月份"}
                <select
                  data-s-ziweibasechart=""
                  ref={selectValue(() => form.value.lunarMonth)}
                  onChange={($event) => {
                    form.value.lunarMonth = toNumber(
                      $event.currentTarget.value,
                    );
                  }}
                >
                  <For each={months}>
                    {(m, i) => (
                      <option data-s-ziweibasechart="" value={i() + 1}>
                        {m}
                      </option>
                    )}
                  </For>
                </select>
              </label>
              <label data-s-ziweibasechart="">
                {"是否为闰月"}
                <select
                  data-s-ziweibasechart=""
                  ref={selectValue(() => form.value.monthKind)}
                  onChange={($event) => {
                    form.value.monthKind = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweibasechart="" value="regular">
                    {"普通农历月"}
                  </option>
                  <option data-s-ziweibasechart="" value="leap">
                    {"闰月"}
                  </option>
                  <option data-s-ziweibasechart="" value="unknown">
                    {"尚未确认"}
                  </option>
                </select>
              </label>
            </div>
            <fieldset data-s-ziweibasechart="">
              <legend data-s-ziweibasechart="">{"已确认或待比较的时辰"}</legend>
              <p data-s-ziweibasechart="" class={["zb-note", sx.zbNote]}>
                {"不确定时可以多选，每个候选单独计算。"}
              </p>
              <div
                data-s-ziweibasechart=""
                class={["zb-hour-grid", sx.zbHourGrid]}
              >
                <For each={ZIWEI_BRANCHES}>
                  {(hour, i) => (
                    <label data-s-ziweibasechart="">
                      <input
                        data-s-ziweibasechart=""
                        checked={form.value.hours.includes(i())}
                        type="checkbox"
                        value={i()}
                        onChange={($event) => {
                          form.value.hours = toggleChoice(
                            form.value.hours,
                            i(),
                            $event.currentTarget.checked,
                          );
                        }}
                      />
                      {hour}
                      {"时"}
                    </label>
                  )}
                </For>
              </div>
              <button
                data-s-ziweibasechart=""
                type="button"
                class="zb-text"
                onClick={allHours}
              >
                {form.value.hours.length === 12
                  ? "清空时辰选择"
                  : "时辰完全不明，保留十二种"}
              </button>
            </fieldset>
            <div
              data-s-ziweibasechart=""
              class={["zb-form-actions", sx.zbFormActions]}
            >
              <button
                data-s-ziweibasechart=""
                type="submit"
                class={["zb-primary", sx.zbPrimary]}
              >
                {"计算基础宫位"}
              </button>
              <button
                data-s-ziweibasechart=""
                type="button"
                disabled={!result.value}
                class="zb-text"
                onClick={download}
              >
                {"导出试算"}
              </button>
            </div>
            <Show when={error.value}>
              <p
                data-s-ziweibasechart=""
                role="alert"
                class={["zb-error", sx.zbError]}
              >
                {error.value}
              </p>
            </Show>
            <Show when={notice.value}>
              <p
                data-s-ziweibasechart=""
                role="status"
                class={["zb-note", sx.zbNote]}
              >
                {notice.value}
              </p>
            </Show>
          </form>
          <div data-s-ziweibasechart="" class={["zb-output", sx.zbOutput]}>
            <Show
              when={!result.value}
              fallback={
                <Show
                  when={result.value.status === "held"}
                  fallback={
                    <Show when={active.value}>
                      <Group>
                        <div
                          data-s-ziweibasechart=""
                          class={["zb-output-heading", sx.zbOutputHeading]}
                        >
                          <span data-s-ziweibasechart="">
                            {"命宫在"}
                            {active.value.life}
                            {" · 身宫在"}
                            {active.value.body}
                          </span>
                          <small data-s-ziweibasechart="">
                            {months[result.value.input.lunarMonth - 1]}
                            {" · "}
                            {active.value.hour}
                            {"时 · "}
                            {active.value.fiveElement
                              ? active.value.fiveElement.label +
                                " · 十四主星研究试算"
                              : "研究试算"}
                          </small>
                        </div>
                        <Show when={result.value.candidates.length > 1}>
                          <div
                            data-s-ziweibasechart=""
                            class={["zb-candidates", sx.zbCandidates]}
                          >
                            <p data-s-ziweibasechart="">
                              {result.value.candidates.length}
                              {"个时辰候选，分别保留。"}
                            </p>
                            <p
                              data-s-ziweibasechart=""
                              class={["zb-note", sx.zbNote]}
                            >
                              {result.value.uncertainty}
                            </p>
                            <div
                              data-s-ziweibasechart=""
                              role="group"
                              aria-label="选择查看的时辰候选"
                            >
                              <For each={result.value.candidates}>
                                {(candidate) => (
                                  <button
                                    data-s-ziweibasechart=""
                                    aria-pressed={
                                      candidate.id === active.value.id
                                        ? "true"
                                        : "false"
                                    }
                                    onClick={() => {
                                      selectCandidate(candidate.id);
                                    }}
                                  >
                                    {candidate.hour}
                                    {"时 · 命"}
                                    {candidate.life}
                                    {" · 身"}
                                    {candidate.body}
                                  </button>
                                )}
                              </For>
                            </div>
                          </div>
                        </Show>
                        <div
                          data-s-ziweibasechart=""
                          role="group"
                          aria-label="命宫身宫十二宫基础试算图，地支位置固定"
                          class={[
                            "zb-chart",
                            sx.zbChart,
                            {
                              "has-major-stars": !!active.value.majorStars,
                            },
                          ]}
                        >
                          <For each={active.value.palaces}>
                            {(p) => (
                              <button
                                data-s-ziweibasechart=""
                                style={{
                                  "grid-row":
                                    ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],
                                  "grid-column":
                                    ZIWEI_BRANCH_POSITIONS[p.branchIndex][1],
                                }}
                                aria-label={
                                  p.name +
                                  "在" +
                                  p.branch +
                                  (p.isBody ? "，叠身宫" : "")
                                }
                                aria-pressed={
                                  p.branchIndex === focusedBranch.value
                                    ? "true"
                                    : "false"
                                }
                                class={{
                                  "is-life": p.name === "命宫",
                                  "is-body": p.isBody,
                                }}
                                onClick={() => {
                                  focusedBranch.value = p.branchIndex;
                                }}
                              >
                                <span data-s-ziweibasechart="">
                                  {p.stem || ""}
                                  {p.branch}
                                </span>
                                <b data-s-ziweibasechart="">{p.name}</b>
                                <Show when={p.isBody}>
                                  <small data-s-ziweibasechart="">
                                    {"身宫"}
                                  </small>
                                </Show>
                                <Show when={p.majorStars}>
                                  <span
                                    data-s-ziweibasechart=""
                                    class="zb-stars"
                                  >
                                    <For each={p.majorStars}>
                                      {(star) => (
                                        <i data-s-ziweibasechart="">
                                          {star.name}
                                        </i>
                                      )}
                                    </For>
                                    <Show when={!p.majorStars.length}>
                                      <i
                                        data-s-ziweibasechart=""
                                        class="zb-no-major"
                                      >
                                        {"无主星"}
                                      </i>
                                    </Show>
                                  </span>
                                </Show>
                              </button>
                            )}
                          </For>
                          <div
                            data-s-ziweibasechart=""
                            class={["zb-chart-center", sx.zbChartCenter]}
                          >
                            <span data-s-ziweibasechart="">
                              {active.value.hour}
                              {"时"}
                            </span>
                            <b data-s-ziweibasechart="">{"命身十二宫"}</b>
                            <small data-s-ziweibasechart="">
                              {active.value.majorStars
                                ? "主星已安 · 辅曜未全"
                                : "尚未安星"}
                            </small>
                          </div>
                        </div>
                        <p
                          data-s-ziweibasechart=""
                          class={["zb-chart-key", sx.zbChartKey]}
                        >
                          <span data-s-ziweibasechart="">{"金色：命宫"}</span>
                          <span data-s-ziweibasechart="">
                            {"紫色边线：身宫所在"}
                          </span>
                        </p>
                        <Show when={focused.value}>
                          <p
                            data-s-ziweibasechart=""
                            aria-live="polite"
                            class={["zb-focused", sx.zbFocused]}
                          >
                            {focused.value.name}
                            {"在"}
                            {focused.value.branch}
                            {focused.value.isBody ? "，身宫叠在这一宫" : "。"}
                            {focused.value.isBody ? "。" : ""}
                            {"这里只显示位置，不由单一宫位推断现实结果。"}
                          </p>
                        </Show>
                        <Show when={result.value.candidates.length > 1}>
                          <details data-s-ziweibasechart="" class="zb-detail">
                            <summary data-s-ziweibasechart="">
                              {"比较全部候选"}
                            </summary>
                            <div data-s-ziweibasechart="" class="zb-table-wrap">
                              <table data-s-ziweibasechart="">
                                <caption data-s-ziweibasechart="">
                                  {"同一月份，不同时辰的命宫与身宫"}
                                </caption>
                                <thead data-s-ziweibasechart="">
                                  <tr data-s-ziweibasechart="">
                                    <th data-s-ziweibasechart="">{"时辰"}</th>
                                    <th data-s-ziweibasechart="">{"命宫"}</th>
                                    <th data-s-ziweibasechart="">{"身宫"}</th>
                                    <th data-s-ziweibasechart="">
                                      {"身宫叠于"}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody data-s-ziweibasechart="">
                                  <For each={result.value.candidates}>
                                    {(candidate) => (
                                      <tr data-s-ziweibasechart="">
                                        <th data-s-ziweibasechart="">
                                          {candidate.hour}
                                        </th>
                                        <td data-s-ziweibasechart="">
                                          {candidate.life}
                                        </td>
                                        <td data-s-ziweibasechart="">
                                          {candidate.body}
                                        </td>
                                        <td data-s-ziweibasechart="">
                                          {candidate.bodyPalace}
                                        </td>
                                      </tr>
                                    )}
                                  </For>
                                </tbody>
                              </table>
                            </div>
                            <p
                              data-s-ziweibasechart=""
                              class={["zb-note", sx.zbNote]}
                            >
                              {result.value.differences.length}
                              {
                                "个宫名的地支位置随候选改变；本轮不依据人生经历反推或挑选时辰。"
                              }
                            </p>
                          </details>
                        </Show>
                        <details data-s-ziweibasechart="" class="zb-detail">
                          <summary data-s-ziweibasechart="">
                            {"查看计算步骤与来源"}
                          </summary>
                          <ol data-s-ziweibasechart="">
                            <For each={active.value.steps}>
                              {(step, i) => (
                                <li data-s-ziweibasechart="">
                                  <p data-s-ziweibasechart="">{step.text}</p>
                                  <small data-s-ziweibasechart="">
                                    {step.ruleId}
                                  </small>
                                </li>
                              )}
                            </For>
                          </ol>
                          <p
                            data-s-ziweibasechart=""
                            class={["zb-note", sx.zbNote]}
                          >
                            {result.value.version}
                            {" · 固定转录版本 "}
                            {result.value.sourceRevision}
                            {"。转录已核对，书影和两派正式采用口径待核。"}
                          </p>
                        </details>
                        <Show when={active.value.majorStars}>
                          <details data-s-ziweibasechart="" class="zb-detail">
                            <summary data-s-ziweibasechart="">
                              {"十四主星位置与五行局依据"}
                            </summary>
                            <p
                              data-s-ziweibasechart=""
                              class={["zb-note", sx.zbNote]}
                            >
                              {"命宫"}
                              {active.value.fiveElement.ganzhi}
                              {"，纳音"}
                              {active.value.fiveElement.nayin}
                              {"，"}
                              {active.value.fiveElement.label}
                              {"。"}
                              {result.value.yearBasisNote}
                            </p>
                            <div data-s-ziweibasechart="" class="zb-table-wrap">
                              <table data-s-ziweibasechart="">
                                <thead data-s-ziweibasechart="">
                                  <tr data-s-ziweibasechart="">
                                    <th data-s-ziweibasechart="">{"主星"}</th>
                                    <th data-s-ziweibasechart="">{"地支"}</th>
                                    <th data-s-ziweibasechart="">{"宫名"}</th>
                                  </tr>
                                </thead>
                                <tbody data-s-ziweibasechart="">
                                  <For each={active.value.majorStars}>
                                    {(star) => (
                                      <tr data-s-ziweibasechart="">
                                        <th data-s-ziweibasechart="">
                                          {star.name}
                                        </th>
                                        <td data-s-ziweibasechart="">
                                          {star.branch}
                                        </td>
                                        <td data-s-ziweibasechart="">
                                          {star.palace}
                                        </td>
                                      </tr>
                                    )}
                                  </For>
                                </tbody>
                              </table>
                            </div>
                            <p
                              data-s-ziweibasechart=""
                              class={["zb-note", sx.zbNote]}
                            >
                              {result.value.majorSource.title}
                              {
                                " · PDF第35—45页已按本轮采用部分核对，具体出版版本未核。校验文件摘要 "
                              }
                              {result.value.majorSource.sha256.slice(0, 16)}
                              {"…；未形成两派完整采用规则。"}
                            </p>
                            <a
                              data-s-ziweibasechart=""
                              href={result.value.majorSource.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              class={["zb-source-link", sx.zbSourceLink]}
                            >
                              {"查看研究来源"}
                            </a>
                          </details>
                        </Show>
                        <p
                          data-s-ziweibasechart=""
                          class={["zb-note zb-boundary", sx.zbNote]}
                        >
                          {result.value.boundary}
                        </p>
                      </Group>
                    </Show>
                  }
                >
                  <div data-s-ziweibasechart="" role="status" class="zb-held">
                    <h3 data-s-ziweibasechart="">{"这一步，先留待核实。"}</h3>
                    <p data-s-ziweibasechart="">{result.value.reason}</p>
                    <p data-s-ziweibasechart="" class={["zb-note", sx.zbNote]}>
                      {
                        "未安置命身十二宫，也未生成任何判断。可以导出本次暂停原因。"
                      }
                    </p>
                  </div>
                </Show>
              }
            >
              <div data-s-ziweibasechart="" class="zb-empty">
                <span
                  data-s-ziweibasechart=""
                  aria-hidden="true"
                  class={["zb-empty-symbol", sx.zbEmptySymbol]}
                >
                  {"寅"}
                </span>
                <h3 data-s-ziweibasechart="">{"先定月份，再定时辰。"}</h3>
                <p data-s-ziweibasechart="">
                  {
                    "从寅宫起正月。命宫逆数时辰，身宫顺数时辰。计算后，可以展开每一步。"
                  }
                </p>
              </div>
            </Show>
          </div>
        </div>
      </section>
    </>
  );
}
