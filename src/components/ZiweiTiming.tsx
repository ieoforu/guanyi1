import { sx } from "./ZiweiTiming.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import {
  cell,
  derived,
  observe,
  afterRender,
  onCleanup,
  markRaw,
  classes,
  makeEmitter,
  toNumber,
} from "../state";
import ZiweiSourceTiming from "./ZiweiSourceTiming.tsx";
import ZiweiFeixingTiming from "./ZiweiFeixingTiming.tsx";
import ZiweiFeixingYear from "./ZiweiFeixingYear.tsx";
import ZiweiFeixingChildhood from "./ZiweiFeixingChildhood.tsx";
import ZiweiFeixingDecade from "./ZiweiFeixingDecade.tsx";
import ZiweiFeixingDynamicBody from "./ZiweiFeixingDynamicBody.tsx";
import ZiweiFeixingYearComparison from "./ZiweiFeixingYearComparison.tsx";
import ZiweiSourceMonthComparison from "./ZiweiSourceMonthComparison.tsx";
import ZiweiCandidateFacet from "./ZiweiCandidateFacet.tsx";
import ZiweiComparisonContext from "./ZiweiComparisonContext.tsx";
import { buildZiweiComparisonContext } from "../ziweiComparisonContext.js";
import ZiweiMonthStepper from "./ZiweiMonthStepper.tsx";
import ZiweiLuChildhoodReview from "./ZiweiLuChildhoodReview.tsx";
import ZiweiLuSmallLimitReview from "./ZiweiLuSmallLimitReview.tsx";
import ZiweiLuDecadeReview from "./ZiweiLuDecadeReview.tsx";
import ZiweiLuFlowStemsReview from "./ZiweiLuFlowStemsReview.tsx";
import {
  analyzeZiweiLayers,
  compareZiweiCandidatesAsync,
} from "../ziweiDynamics.js";
import { buildZiweiMonthCalendarAsync } from "../ziweiMonthCalendar.js";
import { buildZiweiJointCalendar } from "../ziweiJointCalendar.js";
import { buildZiweiDecadeYearNavigation } from "../ziweiDecadeYearNavigation.js";
import {
  resolveZiweiLayerPalaceReturn,
  ziweiLayerPalaceKey,
} from "../ziweiTopicPalaceNavigation.js";
import {
  resolveZiweiLayerStarReturn,
  ziweiLayerStarKey,
} from "../ziweiLayerStarIdentity.js";
import "./ZiweiTiming.css";
export default function ZiweiTiming(incoming: any = {}) {
  const props = merge({ topicId: "career" }, incoming);
  const emit = makeEmitter(props);
  const analysis = derived<Record<string, any>>(() =>
    analyzeZiweiLayers(props.candidate, props.topicId, props.periods, {
      date: props.date,
      timeIndex: props.timeIndex,
    }),
  );
  const year = cell(Number(props.date?.slice(0, 4)) || 2026),
    calendar = cell(null),
    busy = cell(false),
    calendarProgress = cell(""),
    error = cell(""),
    sensitivity = cell(null),
    selectedLayer = cell("yearly");
  const selectedScope = derived(() =>
    analysis.value.scopes.find((s) => s.key === selectedLayer.value),
  );
  observe(
    () => [props.restorePalace, analysis.value],
    () => {
      const r = props.restorePalace,
        resolve =
          r?.navigationKind === "layer-star"
            ? resolveZiweiLayerStarReturn
            : resolveZiweiLayerPalaceReturn;
      if (
        resolve(
          props.candidate,
          props.topicId,
          r,
          {
            date: props.date,
            timeIndex: props.timeIndex,
          },
          props.periods,
        )
      )
        selectedLayer.value = r.layerKey;
    },
    {
      immediate: true,
      flush: "sync",
    },
  );
  function openLayerStar(layer, row) {
    if (
      layer !== selectedScope.value ||
      layer.status !== "ready" ||
      !layer.rows.includes(row)
    )
      return;
    const hits = props.candidate.chart.palaces.filter(
      (p) => p.branchIndex === row.branchIndex && p.name === row.palace,
    );
    if (hits.length !== 1) return;
    emit("open-layer-star", {
      navigationKind: "layer-star",
      candidate: props.candidate,
      topicId: props.topicId,
      date: props.date,
      timeIndex: props.timeIndex,
      layerKey: layer.key,
      kind: row.kind,
      star: row.star,
      branchIndex: row.branchIndex,
      palaceName: row.palace,
      ganzhi: hits[0].ganzhi,
    });
  }
  function openLayerPalace(layer, p) {
    if (
      layer !== selectedScope.value ||
      layer.status !== "ready" ||
      !layer.themePalaces.includes(p)
    )
      return;
    const hits = props.candidate.chart.palaces.filter(
      (t) =>
        t.branch === p.branch &&
        t.name === p.natalName &&
        t.ganzhi === p.ganzhi,
    );
    if (hits.length !== 1) return;
    emit("open-layer-palace", {
      navigationKind: "layer-palace",
      candidate: props.candidate,
      topicId: props.topicId,
      date: props.date,
      timeIndex: props.timeIndex,
      layerKey: layer.key,
      layerPalace: p.layerName,
      branchIndex: hits[0].branchIndex,
      palaceName: p.natalName,
      ganzhi: p.ganzhi,
    });
  }
  const candidateBusy = cell(false),
    candidateProgress = cell(""),
    candidateError = cell(""),
    comparisonContext = cell(null);
  let candidateToken = 0,
    stopCandidateYield = null;
  function clearSensitivity() {
    candidateToken++;
    stopCandidateYield?.();
    sensitivity.value = null;
    comparisonContext.value = null;
    candidateBusy.value = false;
    candidateProgress.value = "";
    candidateError.value = "";
  }
  function waitForCandidateYield(paint) {
    return new Promise<void>((resolve) => {
      let frame = null,
        timer = null,
        finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (frame !== null) cancelAnimationFrame(frame);
        if (timer !== null) clearTimeout(timer);
        if (stopCandidateYield === finish) stopCandidateYield = null;
        resolve();
      };
      stopCandidateYield = finish;
      if (paint)
        frame = requestAnimationFrame(() => {
          frame = null;
          timer = setTimeout(finish, 0);
        });
      else timer = setTimeout(finish, 0);
    });
  }
  const loadToken = cell(0);
  let stopCalendarWait = null;
  function clearCalendar() {
    loadToken.value++;
    stopCalendarWait?.();
    calendar.value = null;
    busy.value = false;
    calendarProgress.value = "";
    error.value = "";
  }
  function waitForCalendarPaint() {
    return new Promise<void>((resolve) => {
      let frame = null,
        timer = null,
        finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (frame !== null) cancelAnimationFrame(frame);
        if (timer !== null) clearTimeout(timer);
        if (stopCalendarWait === finish) stopCalendarWait = null;
        resolve();
      };
      stopCalendarWait = finish;
      frame = requestAnimationFrame(() => {
        frame = null;
        timer = setTimeout(finish, 0);
      });
    });
  }
  const joint = cell(null),
    jointBusy = cell(false),
    jointProgress = cell("");
  let jointToken = 0;
  function clearJoint() {
    jointToken++;
    joint.value = null;
    jointBusy.value = false;
    jointProgress.value = "";
  }
  observe(
    () => [props.packet, props.timeIndex, props.topicId, year.value],
    clearJoint,
  );
  onCleanup(() => {
    clearCalendar();
    clearJoint();
    clearSensitivity();
  });
  async function loadJoint() {
    const token = ++jointToken;
    jointBusy.value = true;
    joint.value = null;
    jointProgress.value = "";
    error.value = "";
    try {
      const result = await buildZiweiJointCalendar(
        props.packet,
        props.topicId,
        Number(year.value),
        props.timeIndex,
        {
          shouldCancel: () => token !== jointToken,
          onProgress: (p) => {
            if (token === jointToken)
              jointProgress.value =
                p.phase === "calendar-boundaries"
                  ? `候选${p.candidate}/${p.candidates} · 月段边界 ${p.done}/${p.total}`
                  : `${p.phase === "calendars" ? "核对候选月段" : "比较共同日期段"} ${p.done}/${p.total}`;
          },
        },
      );
      if (token === jointToken && result.status === "ready")
        joint.value = markRaw(result);
    } catch (e) {
      if (token === jointToken) error.value = e.message;
    } finally {
      if (token === jointToken) {
        jointBusy.value = false;
        jointProgress.value = "";
      }
    }
  }
  async function selectJoint(s) {
    selectSegment(s);
    await afterRender();
    compareCandidates();
  }
  const jointStatus = (s) =>
    s.status === "held"
      ? s.hasDifferences
        ? "部分待核，已核项目有差异"
        : "资料待核"
      : s.status === "same"
        ? "所列事实一致"
        : "存在差异";
  const sourceMonthStatus = (s) =>
    !s || s.status === "held"
      ? s?.hasDifferences
        ? "部分待核，已核项目有差异"
        : "资料待核"
      : s.status === "same"
        ? "所列条件与位置一致"
        : "条件或位置有差异";
  const nativeRowStatus = (r) =>
    r.status === "held"
      ? r.hasDifferences
        ? "部分待核，已核项目有差异"
        : "部分资料不足"
      : r.consistent
        ? "所列项目一致"
        : "存在差异";
  const jointFacetStatus = (f) =>
    f.name +
    (f.status === "held"
      ? f.hasDifferences
        ? "待核，已核候选有差异"
        : "待核"
      : "有差异");
  observe(
    () => analysis.value.scopes.map((s) => s.key),
    (keys) => {
      if (!keys.includes(selectedLayer.value)) selectedLayer.value = "origin";
    },
    {
      immediate: true,
    },
  );
  observe(
    () => [props.candidate, props.timeIndex],
    () => {
      clearCalendar();
    },
  );
  observe(
    () => props.date,
    (date) => {
      const n = Number(date?.slice(0, 4));
      if (n && n !== year.value) {
        year.value = n;
        calendar.value = null;
      }
    },
  );
  observe(
    () => [
      props.candidate,
      props.timeIndex,
      props.date,
      props.topicId,
      props.packet,
    ],
    clearSensitivity,
  );
  observe(year, clearCalendar);
  async function loadCalendar() {
    clearCalendar();
    const token = loadToken.value,
      candidate = props.candidate,
      requestedYear = Number(year.value),
      timeIndex = props.timeIndex;
    busy.value = true;
    try {
      await afterRender();
      if (token !== loadToken.value) return;
      // Render the pending state first, and release both queued callbacks on a
      // candidate/year/hour change or unmount. Never begin a stale calculation.
      await waitForCalendarPaint();
      if (token !== loadToken.value) return;
      const result = await buildZiweiMonthCalendarAsync(
        candidate,
        requestedYear,
        timeIndex,
        {
          shouldCancel: () => token !== loadToken.value,
          onProgress: (p) => {
            if (token === loadToken.value)
              calendarProgress.value = `${p.year}年 · 已核对${p.done}/${p.total}个候选边界`;
          },
        },
      );
      if (token === loadToken.value && result.status !== "cancelled")
        calendar.value = markRaw(result);
    } catch (e) {
      if (token === loadToken.value) error.value = e.message;
    } finally {
      if (token === loadToken.value) {
        busy.value = false;
        calendarProgress.value = "";
      }
    }
  }
  async function compareCandidates() {
    clearSensitivity();
    const token = candidateToken;
    candidateBusy.value = true;
    let paint = true;
    try {
      const context = buildZiweiComparisonContext(
        props.packet,
        props.date,
        props.timeIndex,
      );
      const result = await compareZiweiCandidatesAsync(
        props.packet,
        props.topicId,
        props.date,
        props.timeIndex,
        {
          includeShortPeriods: true,
          shouldCancel: () => token !== candidateToken,
          yieldControl: () => {
            const first = paint;
            paint = false;
            return waitForCandidateYield(first);
          },
          onProgress: (p) => {
            if (token === candidateToken)
              candidateProgress.value = `${
                {
                  periods: "核对候选运限",
                  "native-palaces": "核对主题宫位",
                  sources: "核对独立资料",
                }[p.phase] || "核对候选"
              } ${p.done}/${p.total}`;
          },
        },
      );
      if (token === candidateToken && result.status === "ready") {
        sensitivity.value = markRaw(result.comparison);
        comparisonContext.value = markRaw(context);
      }
    } catch (e) {
      if (token === candidateToken) candidateError.value = e.message;
    } finally {
      if (token === candidateToken) {
        candidateBusy.value = false;
        candidateProgress.value = "";
      }
    }
  }
  function selectSegment(s) {
    selectedLayer.value = "monthly";
    emit("select-date", {
      date: s.start,
      scope: "monthly",
    });
  }
  const annualNavigation = derived(() =>
    buildZiweiDecadeYearNavigation(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
    ),
  );
  function selectYear(entry) {
    if (!annualNavigation.value.entries.some((e) => e.date === entry?.date))
      return;
    year.value = entry.year;
    selectedLayer.value = "yearly";
    emit("select-date", {
      date: entry.date,
      scope: "yearly",
    });
  }

  return (
    <>
      <section
        data-s-ziweitiming=""
        aria-label="年月分层解读"
        class={"zy-timing " + sx.zyTiming}
      >
        <header data-s-ziweitiming="">
          <p data-s-ziweitiming="" class={"zy-overline " + sx.zyOverline}>
            {analysis.value.topic.name}
            {" · 时间层次"}
          </p>
          <h3 data-s-ziweitiming="">{"把年份与月份，放回全盘。"}</h3>
        </header>
        <p data-s-ziweitiming="" class="zy-note">
          {props.date}
          {" · 当前阅读"}
          {selectedScope.value?.name || "本命"}
        </p>
        <p data-s-ziweitiming="" aria-live="polite" class="zy-summary">
          {selectedScope.value?.summary || analysis.value.summary}
        </p>
        <Show
          when={
            analysis.value.queryBasis?.status === "ready" &&
            analysis.value.scopes.some((s) => s.status === "ready")
          }
        >
          <p data-s-ziweitiming="" class="zy-note">
            {"本次查询："}
            {analysis.value.queryBasis.date}
            {" · "}
            {analysis.value.queryBasis.hour}
            {"；采用日期 "}
            {analysis.value.queryBasis.effectiveDate}
            {"。宫名、干支及四化按当前候选与所选表核对。"}
          </p>
        </Show>
        <div
          data-s-ziweitiming=""
          role="group"
          aria-label="解读时间层次"
          class={"zy-layer-tabs " + sx.zyLayerTabs}
        >
          <For each={analysis.value.scopes}>
            {(l) => (
              <button
                data-s-ziweitiming=""
                type="button"
                aria-pressed={selectedLayer.value === l.key ? "true" : "false"}
                onClick={() => {
                  selectedLayer.value = l.key;
                }}
              >
                {l.name}
                <small data-s-ziweitiming="">
                  {l.status === "ready"
                    ? l.ganzhi
                    : l.status === "not-started"
                      ? "尚未进入"
                      : "待核"}
                </small>
              </button>
            )}
          </For>
        </div>
        <For
          each={analysis.value.scopes.filter(
            (s) => s.key === selectedLayer.value,
          )}
        >
          {(l) => (
            <article data-s-ziweitiming="" class="zy-layer">
              <Show
                when={l.status !== "ready"}
                fallback={
                  <Show
                    when={l.key === "origin"}
                    fallback={
                      <p data-s-ziweitiming="">
                        {l.ganzhi}
                        {l.name}
                        {"命宫落本命"}
                        {l.landing}
                        {"。本层宫名与本命宫名分别看。"}
                      </p>
                    }
                  >
                    <p data-s-ziweitiming="">
                      {"先看出生盘的星曜与四化，再叠加运限。"}
                    </p>
                  </Show>
                }
              >
                <p data-s-ziweitiming="" role="status">
                  {l.reason}
                </p>
              </Show>
              <dl data-s-ziweitiming="" class="zy-transforms">
                <For each={l.rows}>
                  {(r) => (
                    <div
                      data-s-ziweitiming=""
                      class={classes({
                        "is-topic": r.relevant,
                      })}
                    >
                      <dt data-s-ziweitiming="">
                        <button
                          data-s-ziweitiming=""
                          type="button"
                          data-layer-star={ziweiLayerStarKey({
                            layerKey: l.key,
                            kind: r.kind,
                          })}
                          class={"zy-star-origin " + sx.zyStarOrigin}
                          onClick={() => {
                            openLayerStar(l, r);
                          }}
                        >
                          {"查看"}
                          {l.name}
                          {r.star}
                          {"化"}
                          {r.kind}
                          {"的本命原位"}
                        </button>
                        <small data-s-ziweitiming="">
                          {"本命"}
                          {r.palace}
                          {" · "}
                          {r.branch}
                          <Show when={r.layerPalace}>
                            <Group>
                              {"／"}
                              {l.name}
                              {r.layerPalace}
                            </Group>
                          </Show>
                        </small>
                      </dt>
                      <dd data-s-ziweitiming="">
                        <small
                          data-s-ziweitiming=""
                          class={"zy-frame-label " + sx.zyFrameLabel}
                        >
                          {r.relevanceLabel}
                        </small>
                        {r.relevant
                          ? r.effect
                          : "本命与本层宫名均未直接对应所列主题入口，沿其他宫位联系继续看。"}
                      </dd>
                    </div>
                  )}
                </For>
              </dl>
              <Show when={l.status === "ready" && l.key !== "origin"}>
                <p data-s-ziweitiming="" class="zy-note">
                  {"高亮分别检查本命宫名和"}
                  {l.name}
                  {
                    "宫名；同一颗四化星即使两者均有关，也只保留一行，不叠加次数或强度。"
                  }
                </p>
              </Show>
              <Show when={l.themePalaces?.length}>
                <details data-s-ziweitiming="">
                  <summary data-s-ziweitiming="">
                    {"本层主题宫位叠到哪里"}
                  </summary>
                  <For each={l.themePalaces}>
                    {(p) => (
                      <div
                        data-s-ziweitiming=""
                        class={"zy-layer-palace " + sx.zyLayerPalace}
                      >
                        <p data-s-ziweitiming="">
                          {l.name}
                          {p.layerName}
                          {"叠本命"}
                          {p.natalName}
                          {"（"}
                          {p.ganzhi}
                          {"）。"}
                        </p>
                        <button
                          data-s-ziweitiming=""
                          type="button"
                          data-layer-palace={ziweiLayerPalaceKey({
                            layerKey: l.key,
                            layerPalace: p.layerName,
                          })}
                          onClick={() => {
                            openLayerPalace(l, p);
                          }}
                        >
                          {"查看"}
                          {l.name}
                          {p.layerName}
                          {"的本命原位 · "}
                          {p.natalName}
                        </button>
                      </div>
                    )}
                  </For>
                </details>
              </Show>
            </article>
          )}
        </For>
        <details data-s-ziweitiming="" class="zy-interactions">
          <summary data-s-ziweitiming="">
            {"本命与运限，哪些信息重复或并存"}
          </summary>
          <Show
            when={analysis.value.interactions.length}
            fallback={
              <p data-s-ziweitiming="">
                {
                  "已完整核对的层次中，未见这组“同星重复／不同化”或“跨层禄忌同宫”结构；不据此判断主题没有变化。"
                }
              </p>
            }
          >
            <Group>
              <For each={analysis.value.interactions}>
                {(r, i) => (
                  <article data-s-ziweitiming="">
                    <h4 data-s-ziweitiming="">{r.title}</h4>
                    <p data-s-ziweitiming="">{r.text}</p>
                    <For each={r.facts}>
                      {(f) => (
                        <p data-s-ziweitiming="" class="zy-note">
                          {f.layerName}
                          {f.star}
                          {"化"}
                          {f.kind}
                          {"：本命"}
                          {f.palace}
                          <Show when={f.layerPalace}>
                            <Group>
                              {"／"}
                              {f.layerName}
                              {f.layerPalace}
                            </Group>
                          </Show>
                          {" · "}
                          {f.relevanceLabel}
                          {"。"}
                        </p>
                      )}
                    </For>
                  </article>
                )}
              </For>
            </Group>
          </Show>
          <Show when={analysis.value.incompleteLayers.length}>
            <p data-s-ziweitiming="" class="zy-note">
              {analysis.value.incompleteLayers.join("、")}
              {"资料不足，未纳入重复或并存结构的完整核对。"}
            </p>
          </Show>
        </details>
        <Show when={annualNavigation.value.status !== "not-started"}>
          <div data-s-ziweitiming="" class="zy-years">
            <h4 data-s-ziweitiming="">{"按当前大限核对公历年入口"}</h4>
            <Show
              when={annualNavigation.value.status === "held"}
              fallback={
                <Group>
                  <div data-s-ziweitiming="" role="group" aria-label="流年选择">
                    <For each={annualNavigation.value.entries}>
                      {(entry) => (
                        <button
                          data-s-ziweitiming=""
                          type="button"
                          aria-pressed={
                            Number(props.date?.slice(0, 4)) === entry.year
                              ? "true"
                              : "false"
                          }
                          onClick={() => {
                            selectYear(entry);
                          }}
                        >
                          {entry.year}
                          {"年"}
                          <small data-s-ziweitiming="">
                            {"打开 "}
                            {entry.date}
                          </small>
                        </button>
                      )}
                    </For>
                  </div>
                  <p data-s-ziweitiming="" class="zy-note">
                    {annualNavigation.value.boundary}
                  </p>
                </Group>
              }
            >
              <p data-s-ziweitiming="" class="zy-note">
                {annualNavigation.value.reason}
              </p>
            </Show>
          </div>
        </Show>
        <ZiweiMonthStepper
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          onSelectDate={(v) => {
            selectedLayer.value = "monthly";
            emit("select-date", v);
          }}
        />
        <div
          data-s-ziweitiming=""
          class={"zy-calendar-head " + sx.zyCalendarHead}
        >
          <h4 data-s-ziweitiming="">{"公历年内的流月分段"}</h4>
          <div data-s-ziweitiming="">
            <label data-s-ziweitiming="">
              {"浏览年份"}
              <input
                data-s-ziweitiming=""
                value={year.value}
                type="number"
                min="1950"
                max="2099"
                onInput={($event) => {
                  year.value = toNumber($event.currentTarget.value);
                }}
              />
            </label>
            <button
              data-s-ziweitiming=""
              type="button"
              disabled={busy.value}
              onClick={loadCalendar}
            >
              {busy.value ? "正在计算…" : "展开全年月段"}
            </button>
            <Show when={busy.value}>
              <button
                data-s-ziweitiming=""
                type="button"
                onClick={clearCalendar}
              >
                {"取消全年月段"}
              </button>
            </Show>
          </div>
        </div>
        <Show when={busy.value}>
          <p data-s-ziweitiming="" role="status" class="zy-note">
            {calendarProgress.value || "正在准备全年月段核对…"}
          </p>
        </Show>
        <Show when={error.value}>
          <p data-s-ziweitiming="" role="alert" class="zy-error">
            {error.value}
          </p>
        </Show>
        <Show when={calendar.value}>
          <Group>
            <p data-s-ziweitiming="" class="zy-note">
              {calendar.value.year}
              {"年 · "}
              {calendar.value.basis}
              {" · "}
              {calendar.value.note}
            </p>
            <div
              data-s-ziweitiming=""
              role="group"
              aria-label="流月日期范围"
              class={"zy-months " + sx.zyMonths}
            >
              <For each={calendar.value.segments}>
                {(s) => (
                  <button
                    data-s-ziweitiming=""
                    type="button"
                    aria-pressed={
                      props.date >= s.start && props.date <= s.end
                        ? "true"
                        : "false"
                    }
                    onClick={() => {
                      selectSegment(s);
                    }}
                  >
                    <span data-s-ziweitiming="">{s.label}</span>
                    <strong data-s-ziweitiming="">
                      {s.ganzhi}
                      {"月"}
                      <small data-s-ziweitiming="">
                        {"月命入本命"}
                        {s.monthPalace}
                      </small>
                    </strong>
                    <small data-s-ziweitiming="">
                      {s.start}
                      {" — "}
                      {s.end}
                    </small>
                  </button>
                )}
              </For>
            </div>
          </Group>
        </Show>
        <Show when={props.packet.candidates.length > 1}>
          <section
            data-s-ziweitiming=""
            aria-label="候选全年共同分段"
            class={"zy-joint " + sx.zyJoint}
          >
            <h4 data-s-ziweitiming="">{"把所有候选放在同一条年历上"}</h4>
            <p data-s-ziweitiming="" class="zy-note">
              {"采用上方浏览年份 "}
              {year.value}
              {
                " 与所选运限时辰，合并各候选实际换月及运限边界。每段按起日核对软件盘面、指定文献流月与飞星资料年度，各自列状态；可同步日期，再展开该日的候选依据。"
              }
            </p>
            <button
              data-s-ziweitiming=""
              type="button"
              disabled={jointBusy.value}
              onClick={loadJoint}
            >
              {jointBusy.value ? "正在共同分段…" : "比较全年共同分段"}
            </button>
            <Show when={jointBusy.value}>
              <button data-s-ziweitiming="" type="button" onClick={clearJoint}>
                {"取消全年比较"}
              </button>
            </Show>
            <Show when={jointProgress.value}>
              <p data-s-ziweitiming="" role="status" class="zy-note">
                {jointProgress.value}
              </p>
            </Show>
            <Show when={joint.value}>
              <Group>
                <For each={joint.value.candidates}>
                  {(c) => (
                    <p data-s-ziweitiming="" class="zy-note">
                      {c.label}
                      {"："}
                      {c.time}
                      {" · "}
                      {c.policy}
                    </p>
                  )}
                </For>
                <For each={joint.value.segments}>
                  {(s) => (
                    <details data-s-ziweitiming="" class="zy-joint-segment">
                      <summary data-s-ziweitiming="">
                        {s.start}
                        {" — "}
                        {s.end}
                        {" · 软件盘面："}
                        {jointStatus(s)}
                        {" · 王氏文献流月："}
                        {sourceMonthStatus(s.sourceMonth)}
                        {" · 飞星资料流月："}
                        {sourceMonthStatus(s.sourceFeixingMonth)}
                        {" · 飞星资料年度："}
                        {sourceMonthStatus(s.sourceFeixingYear)}
                        {" · 大限与跨层取舍："}
                        {sourceMonthStatus(s.sourceFeixingLayers)}
                      </summary>
                      <For each={s.states}>
                        {(c, i) => (
                          <p data-s-ziweitiming="" class="zy-note">
                            {"候选"}
                            {i() + 1}
                            {"："}
                            {c.available ? c.label : c.reason}
                          </p>
                        )}
                      </For>
                      <Show when={s.reason}>
                        <p data-s-ziweitiming="">{s.reason}</p>
                      </Show>
                      <For each={s.rows}>
                        {(r) => (
                          <p data-s-ziweitiming="">
                            {r.name}
                            {"："}
                            {r.facets
                              .filter((f) => f.status !== "same")
                              .map(jointFacetStatus)
                              .join("、") || "所列项目一致"}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <ZiweiSourceMonthComparison review={s.sourceMonth} />
                      <ZiweiSourceMonthComparison
                        review={s.sourceFeixingMonth}
                      />
                      <ZiweiFeixingYearComparison
                        review={s.sourceFeixingYear}
                      />
                      <ZiweiFeixingYearComparison
                        review={s.sourceFeixingLayers}
                      />
                      <button
                        data-s-ziweitiming=""
                        type="button"
                        onClick={() => {
                          selectJoint(s);
                        }}
                      >
                        {"查看 "}
                        {s.start}
                        {" 候选依据"}
                      </button>
                    </details>
                  )}
                </For>
                <p data-s-ziweitiming="" class="zy-note">
                  {joint.value.boundary}
                </p>
              </Group>
            </Show>
          </section>
        </Show>
        <Show when={props.packet.candidates.length > 1}>
          <div data-s-ziweitiming="" class="zy-sensitivity">
            <h4 data-s-ziweitiming="">{"出生时间分歧，会改变这一主题吗"}</h4>
            <p data-s-ziweitiming="">
              {
                "逐份比较主题宫位、三方四正的主辅杂曜及庙旺、生年四化，以及所选日期及时辰的阶段（童限／大限）、流年、流月、流日、流时宫位和四化。日时层仅核当前软件查询点，文献公式的待核独立保留。只在当前页面展示。"
              }
            </p>
            <button
              data-s-ziweitiming=""
              type="button"
              disabled={candidateBusy.value}
              onClick={compareCandidates}
            >
              {candidateBusy.value
                ? "正在比较候选盘…"
                : "比较 " + props.packet.candidates.length + " 份候选盘"}
            </button>
            <Show when={candidateBusy.value}>
              <button
                data-s-ziweitiming=""
                type="button"
                onClick={clearSensitivity}
              >
                {"取消候选比较"}
              </button>
            </Show>
            <Show when={candidateProgress.value}>
              <p data-s-ziweitiming="" role="status" class="zy-note">
                {candidateProgress.value}
              </p>
            </Show>
            <Show when={candidateError.value}>
              <p data-s-ziweitiming="" role="alert" class="zy-error">
                {candidateError.value}
              </p>
            </Show>
            <Show when={sensitivity.value}>
              <Group>
                <ZiweiComparisonContext context={comparisonContext.value} />
                <For each={sensitivity.value.causes}>
                  {(cause, i) => (
                    <p data-s-ziweitiming="">
                      <strong data-s-ziweitiming="">
                        {cause.kind === "birth-data"
                          ? "出生资料分歧"
                          : "规则口径分歧"}
                      </strong>
                      {"："}
                      {cause.text}
                    </p>
                  )}
                </For>
                <ZiweiSourceMonthComparison
                  review={sensitivity.value.sourceMonth}
                />
                <ZiweiSourceMonthComparison
                  review={sensitivity.value.sourceFeixingMonth}
                />
                <ZiweiFeixingYearComparison
                  review={sensitivity.value.sourceFeixingYear}
                />
                <ZiweiFeixingYearComparison
                  review={sensitivity.value.sourceFeixingLayers}
                />
                <For each={sensitivity.value.rows}>
                  {(r) => (
                    <article data-s-ziweitiming="">
                      <h4 data-s-ziweitiming="">
                        {r.name}{" "}
                        <small data-s-ziweitiming="">
                          {nativeRowStatus(r)}
                        </small>
                      </h4>
                      <For each={r.values}>
                        {(v, i) => (
                          <p data-s-ziweitiming="">
                            {"候选"}
                            {i() + 1}
                            {"："}
                            {v.text}
                          </p>
                        )}
                      </For>
                      <For each={r.facets}>
                        {(f) => (
                          <ZiweiCandidateFacet facet={f} palaceName={r.name} />
                        )}
                      </For>
                    </article>
                  )}
                </For>
                <p data-s-ziweitiming="" class="zy-note">
                  {sensitivity.value.boundary}
                </p>
              </Group>
            </Show>
          </div>
        </Show>
        <ZiweiLuDecadeReview
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiLuSmallLimitReview
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiLuChildhoodReview
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiLuFlowStemsReview
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiSourceTiming
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiFeixingChildhood
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiFeixingDecade
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiFeixingYear
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <ZiweiFeixingDynamicBody
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
          topicId={props.topicId}
        />
        <ZiweiFeixingTiming
          candidate={props.candidate}
          date={props.date}
          timeIndex={props.timeIndex}
          periods={props.periods}
        />
        <p data-s-ziweitiming="" class="zy-note">
          {analysis.value.boundary}
        </p>
        <p data-s-ziweitiming="" class="zy-source">
          {"依据："}
          <For each={analysis.value.sources}>
            {(s) => (
              <a
                data-s-ziweitiming=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
            )}
          </For>
          {"。主题取舍与分层阅读顺序为观易的产品框架。"}
        </p>
      </section>
    </>
  );
}
