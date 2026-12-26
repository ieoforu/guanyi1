import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import {
  compareTimeline,
  focusAreas,
  timelineAt,
  timelineTopic,
} from "../ziweiLifeTimeline.js";
import { shiftZiweiQuery } from "../ziweiQueryNavigation.js";
import {
  resolveZiweiDecadeTarget,
  buildZiweiDecadeYearNavigation,
} from "../ziweiDecadeYearNavigation.js";
import type { buildProfessionalChart } from "../ziweiProfessionalChart.js";
import type { ReviewSeed } from "../practice.ts";
import { sx as s } from "./Practice.stylex";
import { sx } from "./ZiweiTimeline.stylex";
type Candidate = ReturnType<
  typeof buildProfessionalChart
>["candidates"][number];
export default function ZiweiTimeline(props: {
  candidate: Candidate;
  first: string;
  date: string;
  hour: number;
  topic: string;
  question?: string;
  multiple: boolean;
  onDate: (value: string) => void;
  onReview?: (entry: ReviewSeed) => void;
}) {
  const [area, selectArea] = createSignal<string>();
  const [issue, setIssue] = createSignal("");
  const [comparing, compare] = createSignal(false);
  const [showYears, yearsOpen] = createSignal(false);
  createEffect(
    () => props.topic,
    () => {
      selectArea(undefined);
      compare(false);
    },
    { defer: true },
  );
  const target = () => area() ?? timelineTopic(props.topic);
  const reading = createMemo(() => {
    try {
      return {
        value: timelineAt(
          props.candidate,
          props.date,
          target(),
          props.hour,
          target() === props.topic ? props.question : "",
        ),
      };
    } catch (e) {
      return { error: e.message };
    }
  });
  const at = () => reading().value;
  const comparison = createMemo(() =>
    comparing() && at()
      ? compareTimeline(props.candidate, props.date, target(), at(), props.hour)
      : null,
  );
  const decades = () =>
    props.candidate.decades.filter(
      (d) =>
        d.yearRange[0] <= 2099 &&
        d.yearRange[1] >= Number(props.first.slice(0, 4)),
    );
  const currentAge = () =>
    decades()
      .find((d) => d.index === at()?.periods.decadal?.index && at()?.layers[0])
      ?.ageRange.join("–");
  const years = createMemo(() =>
    showYears() && at()
      ? buildZiweiDecadeYearNavigation(
          props.candidate,
          props.date,
          props.hour,
          at().periods,
        )
      : null,
  );
  function move(date: string) {
    if (!date || date < props.first || date > "2099-12-31") {
      setIssue("请选择 " + props.first + " 至 2099-12-31 之间的日期。");
      return;
    }
    setIssue("");
    props.onDate(date);
  }
  function moveStep(unit: string, amount: number) {
    try {
      move(shiftZiweiQuery(props.date, props.hour, unit, amount).date);
    } catch {
      setIssue("已到可查询范围边界。");
    }
  }
  function decade(index: number) {
    const r = resolveZiweiDecadeTarget(props.candidate, index, props.hour);
    if (r.status === "ready") move(r.entry.date);
    else setIssue(r.reason);
  }
  function record() {
    const r = at();
    props.onReview?.({
      title: props.date + " · " + r.name,
      question: r.question || r.background,
      action: r.action,
      basis:
        props.date +
        "，早子时。" +
        r.layers
          .filter(Boolean)
          .map((l) => l.caption)
          .join("") +
        (props.multiple ? "仅对应当前候选盘。" : ""),
    });
  }
  return (
    <div class={s.stack}>
      <Show when={props.multiple}>
        <p class={s.body}>这里仅看当前选择的候选盘，其他候选需分别核对。</p>
      </Show>
      <div class={s.row}>
        <label>
          观察日期
          <input
            class={s.field}
            aria-label="时间线观察日期"
            type="date"
            value={props.date}
            min={props.first}
            max="2099-12-31"
            onChange={(e) => move(e.currentTarget.value)}
          />
        </label>
        <Show when={!at()?.young}>
          <label>
            关注什么
            <select
              class={s.field}
              aria-label="时间线主题"
              value={target()}
              onChange={(e) => selectArea(e.currentTarget.value)}
            >
              <For each={Object.entries(focusAreas)}>
                {([id, item]) => <option value={id}>{item[0]}</option>}
              </For>
            </select>
          </label>
        </Show>
      </div>
      <div class={sx.steps}>
        <For each={["上一年", "上个月", "下个月", "下一年"]}>
          {(label, i) => (
            <button
              type="button"
              class={s.inline}
              onClick={() =>
                moveStep(
                  [0, 3].includes(i()) ? "year" : "month",
                  i() < 2 ? -1 : 1,
                )
              }
            >
              {label}
            </button>
          )}
        </For>
      </div>
      <Show when={issue() || reading().error}>
        <p role="alert">{issue() || reading().error}</p>
      </Show>
      <Show when={at()?.blocked}>
        <p role="status" class={s.body}>
          {at()?.blocked}
        </p>
      </Show>
      <Show when={at() && !at().blocked}>
        <details>
          <summary class={sx.expand}>
            切换大限与年份　{currentAge() ? "虚岁 " + currentAge() : ""}
          </summary>
          <nav aria-label="人生阶段" class={sx.ages}>
            <For each={decades()}>
              {(d) => (
                <button
                  class={sx.age}
                  type="button"
                  aria-pressed={
                    at().periods.decadal?.name === "大限" &&
                    at().periods.decadal.index === d.index
                      ? "true"
                      : "false"
                  }
                  onClick={() => decade(d.index)}
                >
                  {d.ageRange.join("–")} 岁
                </button>
              )}
            </For>
          </nav>
          <Show when={!at().layers[0]}>
            <p class={s.body}>当前日期没有可用的大限，暂看流年和流月。</p>
          </Show>
          <Show when={at().layers[0]}>
            <details onToggle={(e) => yearsOpen(e.currentTarget.open)}>
              <summary class={sx.expand}>按年份查看这一阶段</summary>
              <div class={sx.ages}>
                <For each={years()?.entries ?? []}>
                  {(entry) => (
                    <button
                      type="button"
                      class={sx.age}
                      aria-pressed={
                        entry.year === Number(props.date.slice(0, 4))
                          ? "true"
                          : "false"
                      }
                      onClick={() => move(entry.date)}
                    >
                      {entry.year}年
                    </button>
                  )}
                </For>
              </div>
              <p class={s.body}>
                {years()?.reason ||
                  "每年取一个已核对属于本大限的日期，优先用 7 月 1 日。年初年末可能分属不同阶段。"}
              </p>
            </details>
          </Show>
        </details>
        <div class={s.stack} aria-live="polite">
          <h3 class={s.title}>
            {at().name}　·　{props.date}
          </h3>
          <Show when={at().question}>
            <p class={s.body}>{at().question}</p>
          </Show>
          <For each={at().layers.filter(Boolean)}>
            {(l) => (
              <div class={s.line}>
                <span class={s.eyebrow}>
                  {l.label}　{l.stem}
                </span>
                <div class={sx.prompt}>{l.hint}</div>
                <div class={sx.fact}>{l.caption}</div>
              </div>
            )}
          </For>
        </div>
        <div class={s.row}>
          <button
            class={s.inline}
            type="button"
            aria-expanded={comparing() ? "true" : "false"}
            onClick={() => compare((x) => !x)}
          >
            {comparing() ? "收起对照" : "与上一年同日对照"}
          </button>
          <Show when={props.onReview}>
            <button type="button" class={s.inline} onClick={record}>
              记下这个阶段 ↗
            </button>
          </Show>
        </div>
        <Show when={comparison()}>
          {(c) => (
            <div class={s.line}>
              <Show when={c().priorDate}>
                <span class={s.eyebrow}>
                  {c().priorDate}
                  {c().clamped ? " · 上一年没有 2 月 29 日，取 2 月末" : ""}
                </span>
                <p>{c().old?.caption}</p>
              </Show>
              <p class={s.body}>{c().change || c().reason}</p>
            </div>
          )}
        </Show>
      </Show>
      <p class={s.body}>
        按所选公历日期的早子时取样，用主题主宫比较不同时间。生活追问另可参考其他宫。大限指阶段背景，流年和流月用于选取对照问题。同一颗星跨层出现只作一次观察。这里没有判断整月的吉凶，也不替你确定事情发生的日期。
      </p>
    </div>
  );
}
