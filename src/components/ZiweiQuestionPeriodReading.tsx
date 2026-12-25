import {
  selectValue,
  cell,
  derived,
  observe,
  onCleanup,
  makeEmitter,
} from "../state";
import { sx } from "./ZiweiQuestionPeriodReading.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  ziweiQuestionPeriodTargets,
  buildZiweiQuestionPeriodReading,
} from "../ziweiQuestionPeriodReading.js";
import { selectZiweiPeriodComparisonTarget } from "../ziweiQuestionPeriodComparisonTargets.js";
import ZiweiPeriodComparisonControls from "./ZiweiPeriodComparisonControls.tsx";
import ZiweiPeriodSourceMonth from "./ZiweiPeriodSourceMonth.tsx";
import "./ZiweiQuestionPeriodReading.css";
export default function ZiweiQuestionPeriodReading(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const targets = derived(() =>
    ziweiQuestionPeriodTargets(
      props.candidate,
      props.interpretation,
      props.topicId,
      props.date,
    ),
  );
  const targetIdentity = derived(() => JSON.stringify(targets.value));
  const selected = cell(""),
    year = cell(null),
    result = cell(null),
    busy = cell(false),
    error = cell(""),
    progress = cell("");
  let token = 0;
  const target = derived(() =>
    targets.value.find((t) => t.id === selected.value),
  );
  const yearChoice = derived(() =>
    year.value === "all" ? "all" : Number(year.value),
  );
  function clear() {
    token++;
    result.value = null;
    busy.value = false;
    error.value = "";
    progress.value = "";
  }
  // Browsing another valid day does not change a closed period calculation.
  // Invalid dates or a different derived range still invalidate it immediately.
  observe(
    [
      () => props.candidate,
      () => props.interpretation,
      () => props.topicId,
      () => props.timeIndex,
      targetIdentity,
    ],
    clear,
    {
      flush: "sync",
    },
  );
  // A new interpretation object can come from browsing another date. Keep the
  // explicit event/year while it remains valid, without retaining old results.
  observe(
    [targets, selected],
    () => {
      const next = selectZiweiPeriodComparisonTarget(
        targets.value,
        selected.value,
        year.value,
        {
          defaultYear: Number(props.date?.slice(0, 4)),
          preferAll: false,
        },
      );
      selected.value = next.id;
      year.value = next.year;
    },
    {
      immediate: true,
    },
  );
  observe([selected, year], clear, {
    flush: "sync",
  });
  onCleanup(clear);
  async function load(includeSourceMonths = false) {
    clear();
    const current = token;
    busy.value = true;
    try {
      const r = await buildZiweiQuestionPeriodReading(
        props.candidate,
        props.interpretation,
        props.topicId,
        selected.value,
        yearChoice.value,
        props.timeIndex,
        props.date,
        {
          includeSourceMonths,
          shouldCancel: () => token !== current,
          onProgress: (p) => {
            if (token === current)
              progress.value = `已核对${p.done}／${p.total}日`;
          },
        },
      );
      if (token === current && r.status !== "cancelled") result.value = r;
    } catch (e) {
      if (token === current) error.value = e.message;
    } finally {
      if (token === current) busy.value = false;
    }
  }
  const changed = (keys) =>
    keys
      .map(
        (k) =>
          ({
            decadal: "大限",
            yearly: "流年",
            monthly: "流月",
          })[k],
      )
      .join("、");
  function openSegment(segment, event) {
    emit("select-date", {
      date: segment.start,
      scope: "monthly",
      destination: "query",
      returnElement: event?.currentTarget?.closest(".zqp") || null,
    });
  }

  return (
    <>
      <Show when={targets.value.length}>
        <details
          data-s-ziweiquestionperiodreading=""
          aria-label="本项期限内的年月层阅读"
          class={"zqp " + sx.zqp}
        >
          <summary data-s-ziweiquestionperiodreading="">
            {"把所问期限展开：逐段查看年月层联系"}
          </summary>
          <p data-s-ziweiquestionperiodreading="">
            {
              "逐日计算所选候选与查询时辰，再按本命、大限、流年及流月结构分段。可核对一个公历年，也可展开本项期限的全部可计算年份；流日、流时与具体事件结果继续单独核对。"
            }
          </p>
          <label data-s-ziweiquestionperiodreading="">
            {"本次核对的事件或阶段"}
            <select
              data-s-ziweiquestionperiodreading=""
              ref={selectValue(() => selected.value)}
              onChange={($event) => {
                selected.value = $event.currentTarget.value;
              }}
            >
              <For each={targets.value}>
                {(t) => (
                  <option data-s-ziweiquestionperiodreading="" value={t.id}>
                    {t.label}
                    {t.status === "held" ? " · 待核" : ""}
                  </option>
                )}
              </For>
            </select>
          </label>
          <Show
            when={target.value?.status === "held"}
            fallback={
              <Show when={target.value}>
                <Group>
                  <label data-s-ziweiquestionperiodreading="">
                    {"核对所问期限的范围"}
                    <select
                      data-s-ziweiquestionperiodreading=""
                      ref={selectValue(() => year.value)}
                      onChange={($event) => {
                        year.value = $event.currentTarget.value;
                      }}
                    >
                      <Show when={target.value.years.length > 1}>
                        <option
                          data-s-ziweiquestionperiodreading=""
                          value="all"
                        >
                          {"整个所问期限（全部可计算年份）"}
                        </option>
                      </Show>
                      <For each={target.value.years}>
                        {(y) => (
                          <option
                            data-s-ziweiquestionperiodreading=""
                            value={y}
                          >
                            {y}
                            {"年"}
                          </option>
                        )}
                      </For>
                    </select>
                  </label>
                  <p data-s-ziweiquestionperiodreading="">
                    {"本项可浏览范围："}
                    {target.value.ranges
                      .map((r) => r.from + " 至 " + r.to)
                      .join("；")}
                    {"。单份阅读针对当前候选；多候选可在下方另行对照。"}
                  </p>
                  <button
                    data-s-ziweiquestionperiodreading=""
                    type="button"
                    disabled={busy.value}
                    onClick={() => {
                      load(false);
                    }}
                  >
                    {busy.value
                      ? "正在逐日核对…"
                      : year.value === "all"
                        ? "核对本项整个期限的年月联系"
                        : "核对本项所选年的年月联系"}
                  </button>
                  <button
                    data-s-ziweiquestionperiodreading=""
                    type="button"
                    disabled={busy.value}
                    onClick={() => {
                      load(true);
                    }}
                  >
                    {"另核本项期限内的三种流月定位"}
                  </button>
                  <Show when={busy.value}>
                    <button
                      data-s-ziweiquestionperiodreading=""
                      type="button"
                      onClick={clear}
                    >
                      {"取消逐日核对"}
                    </button>
                  </Show>
                </Group>
              </Show>
            }
          >
            <p data-s-ziweiquestionperiodreading="">{target.value.reason}</p>
          </Show>
          <Show when={busy.value}>
            <p data-s-ziweiquestionperiodreading="" role="status">
              {progress.value}
            </p>
          </Show>
          <Show when={error.value}>
            <p data-s-ziweiquestionperiodreading="" role="alert">
              {error.value}
            </p>
          </Show>
          <ZiweiPeriodComparisonControls
            packet={props.packet}
            interpretation={props.interpretation}
            topicId={props.topicId}
            timeIndex={props.timeIndex}
            date={props.date}
          />
          <Show when={result.value}>
            <Group>
              <Show when={result.value.rangeLimited}>
                <p data-s-ziweiquestionperiodreading="">
                  {
                    "部分文字期限超出当前候选出生日期或1950—2099排盘范围，本次只核对上方可计算交集。"
                  }
                </p>
              </Show>
              <Show when={result.value.includeSourceMonths}>
                <p data-s-ziweiquestionperiodreading="">
                  {"本次同时核对三种流月位置公式；"}
                  {result.value.sourceMonthKnownDays}
                  {
                    "日的三项定位均可核对，其他日期的已知位置及待核条件分别保留。"
                  }
                </p>
              </Show>
              <p data-s-ziweiquestionperiodreading="">
                {"本次核对"}
                {result.value.year === "all"
                  ? "本项期限全部可计算范围内"
                  : result.value.year + "年中本项期限内"}
                {"的"}
                {result.value.requestedDays}
                {"日；"}
                {result.value.availableDays}
                {"日的所列层次可核对，按结构分为"}
                {result.value.segments.length}
                {"段。不是事件发生日数或成功次数。"}
              </p>
              <For each={result.value.segments}>
                {(s) => (
                  <details data-s-ziweiquestionperiodreading="">
                    <summary data-s-ziweiquestionperiodreading="">
                      {s.start}
                      {" 至 "}
                      {s.end}
                      {" · "}
                      {s.status === "held"
                        ? "资料待核"
                        : s.scopes.find((l) => l.key === "monthly")?.ganzhi +
                          "流月"}
                    </summary>
                    <Show when={s.reason}>
                      <p data-s-ziweiquestionperiodreading="">{s.reason}</p>
                    </Show>
                    <ZiweiPeriodSourceMonth
                      review={s.sourceMonth}
                      changed={s.sourceMonthChanged}
                    />
                    <Show
                      when={s.changedLayers.length}
                      fallback={
                        <p data-s-ziweiquestionperiodreading="">
                          {
                            "本段按已算层次及虚岁分别定位；相同联系的持续不表示事件强度增加。"
                          }
                        </p>
                      }
                    >
                      <p data-s-ziweiquestionperiodreading="">
                        {"与上一连续段相比："}
                        {changed(s.changedLayers)}
                        {"结构变化。"}
                      </p>
                    </Show>
                    <p data-s-ziweiquestionperiodreading="">
                      {"本段虚岁"}
                      {s.age}
                      {"；以下位置按段首日核对，固定使用所选查询时辰。"}
                    </p>
                    <For each={s.scopes}>
                      {(l) => (
                        <article data-s-ziweiquestionperiodreading="">
                          <h5 data-s-ziweiquestionperiodreading="">
                            {l.name}
                            {l.ganzhi ? " · " + l.ganzhi : ""}
                          </h5>
                          <p data-s-ziweiquestionperiodreading="">
                            {l.summary}
                          </p>
                          <Show when={l.focus.length}>
                            <ul data-s-ziweiquestionperiodreading="">
                              <For each={l.focus}>
                                {(r) => (
                                  <li data-s-ziweiquestionperiodreading="">
                                    {r.star}
                                    {"化"}
                                    {r.kind}
                                    {"：本命"}
                                    {r.palace}
                                    {"（"}
                                    {r.branch}
                                    {"）"}
                                    {r.layerPalace
                                      ? "／" + r.layerName + r.layerPalace
                                      : ""}
                                    {"；"}
                                    {r.effect}
                                    {"。"}
                                    {r.relevanceLabel}
                                    {"。"}
                                  </li>
                                )}
                              </For>
                            </ul>
                          </Show>
                        </article>
                      )}
                    </For>
                    <Show when={s.interactions.length}>
                      <details data-s-ziweiquestionperiodreading="">
                        <summary data-s-ziweiquestionperiodreading="">
                          {"本段跨层重复与并存关系"}
                        </summary>
                        <For each={s.interactions}>
                          {(r) => (
                            <p data-s-ziweiquestionperiodreading="">
                              {r.title}
                              {"。"}
                              {r.text}
                            </p>
                          )}
                        </For>
                      </details>
                    </Show>
                    <button
                      data-s-ziweiquestionperiodreading=""
                      type="button"
                      onClick={($event) => {
                        openSegment(s, $event);
                      }}
                    >
                      {"查看 "}
                      {s.start}
                      {" 完整盘面与来源"}
                    </button>
                  </details>
                )}
              </For>
              <p data-s-ziweiquestionperiodreading="">
                {result.value.boundary}
              </p>
              <p data-s-ziweiquestionperiodreading="">
                {"位置与基础象意参考："}
                <a
                  data-s-ziweiquestionperiodreading=""
                  href="https://docs.iztro.com/learn/horoscope"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {"固定软件运限分层"}
                </a>
                {"、"}
                <a
                  data-s-ziweiquestionperiodreading=""
                  href="https://docs.iztro.com/learn/mutagen"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {"四化说明"}
                </a>
                {"。筛选范围与分段阅读为观易的组织。"}
              </p>
            </Group>
          </Show>
        </details>
      </Show>
    </>
  );
}
