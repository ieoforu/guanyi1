import { selectValue } from "../dom";
import { sx } from "./ZiweiPlainReading.stylex";
import { Group, asyncPage } from "../ui";
import type { JSX } from "@solidjs/web";
import type { professionalPeriods } from "../ziweiProfessionalChart.js";
import { For, Show, createSignal, createMemo, createEffect } from "solid-js";

import { ArrowUp, ChevronLeft, ChevronRight } from "../icons";
import {
  natalReading,
  palaceReading,
  palaceTitle,
  decadeChoices,
  periodReading,
  decadeTimeline,
} from "../ziweiPlainReading.js";
import { resolveZiweiDecadeTarget } from "../ziweiDecadeYearNavigation.js";
import { shiftZiweiQuery } from "../ziweiQueryNavigation.js";
import { ZIWEI_PALACE_NAMES } from "../ziweiBase.js";
import { account, openPanel } from "../privateAccess.js";
import { chartSummary } from "../ziweiPrivateFacts.js";
import "./ZiweiPlainReading.css";
const LiangReading = asyncPage(() => import("./ZiweiLiangReading.tsx"));
type Palace = { name: string; branch: string; branchIndex: number };
export type ReadingProps = {
  topicId?: string;
  question?: string;
  candidate: {
    time?: { policyLabel?: string };
    chart: {
      palaces: (Palace & { majorStars: unknown[]; supportStars: unknown[] })[];
    };
  };
  selected?: Palace;
  query: { periods?: ReturnType<typeof professionalPeriods>; error?: string };
  date: string;
  hour: number;
  tab: string;
  first: string;
  onSelect: (palace: Palace) => void;
  onDate: (date: string) => void;
  onBoard: () => void;
  onTab: (tab: string) => void;
};
export default function ZiweiPlainReading(incoming: ReadingProps) {
  const props = incoming;
  const [showLiang, setShowLiang] = createSignal(false);
  const chart = createMemo(() => props.candidate.chart);
  const inventory = createMemo(() =>
    ZIWEI_PALACE_NAMES.map((name) => {
      const p = chart().palaces.find((item) => item.name === name);
      const label = (s) =>
        s.name +
        (s.brightness ? "（" + s.brightness + "）" : "") +
        (s.mutagen ? "化" + s.mutagen : "");
      return {
        name,
        branch: p.branch,
        main: p.majorStars.map(label).join("、") || "无主星",
        other: p.supportStars.map(label).join("、"),
      };
    }),
  );
  const natal = createMemo(() => natalReading(chart()));
  const detail = createMemo(
    () => props.selected && palaceReading(chart(), props.selected),
  );
  const [work, setWork] = createSignal<string>(() => {
    void props.candidate;
    return "general";
  });
  const consultation = createMemo(
    () =>
      account()?.ai &&
      chartSummary(
        props.candidate,
        props.query,
        props.tab,
        props.date,
        work(),
        props.selected,
      ),
  );
  const periods = createMemo(() =>
    periodReading(props.candidate, props.query.periods, props.tab, work()),
  );
  const decades = createMemo(() => decadeChoices(props.candidate));
  const year = createMemo(() => props.tab === "yearly");
  const labels = {
    禄: "可能的机会",
    权: "主动安排",
    科: "进展与认可",
    忌: "容易费心",
  };
  const [issue, setIssue] = createSignal("");
  const [timeline, setTimeline] = createSignal<ReturnType<
    typeof decadeTimeline
  > | null>(null);
  const [waiting, setWaiting] = createSignal(false);
  let timer: ReturnType<typeof setTimeout>;
  createEffect(
    () => [props.candidate, props.tab, props.date, props.hour, work()],
    () => {
      setTimeline(null);
      setWaiting(false);
      setIssue("");
      return () => clearTimeout(timer);
    },
  );
  function expandYears() {
    clearTimeout(timer);
    setWaiting(true);
    timer = setTimeout(() => {
      try {
        setTimeline(
          decadeTimeline(
            props.candidate,
            props.date,
            props.hour,
            props.query.periods,
            work(),
          ),
        );
      } catch {
        setTimeline([]);
      } finally {
        setWaiting(false);
      }
    }, 40);
  }
  function visit(row) {
    props.onDate(row.date);
    props.onTab("yearly");
  }
  function read(name) {
    props.onSelect(chart().palaces.find((p) => p.name === name));
  }
  function adjacent(n) {
    read(
      ZIWEI_PALACE_NAMES[
        (ZIWEI_PALACE_NAMES.indexOf(props.selected.name) + n + 12) % 12
      ],
    );
  }
  const choose: JSX.EventHandler<HTMLSelectElement, Event> = (e) => {
    const index = Number(e.currentTarget.value);
    e.currentTarget.value = String(periods()?.decade?.index ?? "");
    const target = resolveZiweiDecadeTarget(props.candidate, index, props.hour);
    if (target.status !== "ready") {
      setIssue("这个十年超出了可查询的日期范围。");
      return;
    }
    setIssue("");
    props.onDate(target.entry.date);
  };
  function shift(n) {
    try {
      const next = shiftZiweiQuery(props.date, props.hour, "year", n).date;
      if (next < props.first) throw new Error();
      setIssue("");
      props.onDate(next);
    } catch {
      setIssue("只能查询出生以后、2099 年以内的日期。");
    }
  }
  const setDate: JSX.EventHandler<HTMLInputElement, Event> = (e) => {
    const input = e.currentTarget;
    if (!input.value || !input.validity.valid) {
      input.value = props.date;
      setIssue("请选择出生以后、2099 年以内的日期。");
      return;
    }
    setIssue("");
    props.onDate(input.value);
  };

  return (
    <>
      <section
        data-s-ziweiplainreading=""
        aria-label="白话解读"
        class={["zr-reading", sx.zrReading]}
      >
        <Show when={consultation()}>
          <button
            data-s-ziweiplainreading=""
            type="button"
            class="gy-consult"
            onClick={() => {
              openPanel(consultation());
            }}
          >
            {"✦　AI 深度解盘　↗"}
          </button>
        </Show>
        <details
          data-s-ziweiplainreading=""
          class={["zr-liang", sx.zrLiang]}
          onToggle={($event) => {
            setShowLiang($event.currentTarget.open);
          }}
        >
          <summary data-s-ziweiplainreading="">
            {"飞星专题解读 "}
            <span data-s-ziweiplainreading="">{"十二专题 · 本地查看"}</span>
          </summary>
          <Show when={showLiang()}>
            <LiangReading
              topicId={props.topicId}
              question={props.question}
              candidate={props.candidate}
              date={props.date}
              hour={props.hour}
              periods={props.query?.periods}
            />
          </Show>
        </details>
        <Show
          when={props.tab === "natal"}
          fallback={
            <Show
              when={props.tab === "palace" && detail()}
              fallback={
                <Show when={props.tab === "decadal" || year()}>
                  <Group>
                    <Show
                      when={year()}
                      fallback={
                        <label
                          data-s-ziweiplainreading=""
                          class={["zr-decade", sx.zrDecade]}
                        >
                          {"每十年的主题 · 虚岁 "}
                          <select
                            data-s-ziweiplainreading=""
                            aria-label="选择大限"
                            ref={selectValue(
                              () => periods()?.decade?.index ?? "",
                            )}
                            onChange={choose}
                          >
                            <option
                              data-s-ziweiplainreading=""
                              value=""
                              disabled={true}
                            >
                              {"选择十年"}
                            </option>
                            <For each={decades()}>
                              {(d) => (
                                <option
                                  data-s-ziweiplainreading=""
                                  value={d.index}
                                  disabled={d.start > 2099}
                                >
                                  {d.years}
                                  {" · "}
                                  {d.ages}
                                  {" · "}
                                  {palaceTitle(d.palace)}
                                </option>
                              )}
                            </For>
                          </select>
                        </label>
                      }
                    >
                      <div
                        data-s-ziweiplainreading=""
                        class={["zr-step", sx.zrStep]}
                      >
                        <button
                          data-s-ziweiplainreading=""
                          type="button"
                          aria-label="前一年"
                          onClick={() => {
                            shift(-1);
                          }}
                        >
                          <ChevronLeft
                            scope={{ "data-s-ziweiplainreading": "" }}
                            size={18}
                          />
                        </button>
                        <label
                          data-s-ziweiplainreading=""
                          class={["zr-date", sx.zrDate]}
                        >
                          <input
                            data-s-ziweiplainreading=""
                            aria-label="流年查询日期"
                            type="date"
                            lang="zh-CN"
                            min={props.first}
                            max="2099-12-31"
                            value={props.date}
                            onChange={setDate}
                          />
                        </label>
                        <button
                          data-s-ziweiplainreading=""
                          type="button"
                          aria-label="后一年"
                          onClick={() => {
                            shift(1);
                          }}
                        >
                          <ChevronRight
                            scope={{ "data-s-ziweiplainreading": "" }}
                            size={18}
                          />
                        </button>
                      </div>
                    </Show>
                    <Show when={issue() || props.query.error}>
                      <p data-s-ziweiplainreading="" role="alert">
                        {issue() || props.query.error}
                      </p>
                    </Show>
                    <Show
                      when={periods()}
                      fallback={
                        <Show when={!props.query.error}>
                          <p data-s-ziweiplainreading="">
                            {year()
                              ? "当前日期没有可用的流年。"
                              : "当前日期还没有对应的大限，请从上方选择十年。"}
                          </p>
                        </Show>
                      }
                    >
                      <Group>
                        <header data-s-ziweiplainreading="">
                          <Show
                            when={year()}
                            fallback={
                              <small data-s-ziweiplainreading="">
                                {periods().decade?.ages}
                                {" · 约 "}
                                {periods().decade?.years}
                                {" 年"}
                              </small>
                            }
                          >
                            <small data-s-ziweiplainreading="">
                              {periods().name}
                              {"年 · 虚岁 "}
                              {periods().age}
                              {" 岁"}
                            </small>
                          </Show>
                          <h3 data-s-ziweiplainreading="">
                            {year()
                              ? periods().summary.title
                              : periods().headline}
                          </h3>
                          <small data-s-ziweiplainreading="">
                            {year() ? "流年" : "大限"}
                            {"命宫落在本命"}
                            {periods().source}
                          </small>
                          <Show
                            when={!periods().early}
                            fallback={
                              <p data-s-ziweiplainreading="">
                                {periods().example}
                                {periods().tip}
                              </p>
                            }
                          >
                            <Group>
                              <Show when={!year()}>
                                <p data-s-ziweiplainreading="">
                                  {periods().example}
                                </p>
                              </Show>
                              <p data-s-ziweiplainreading="" class="zr-primary">
                                {periods().summary.line}
                                {"。"}
                              </p>
                              <Show when={periods().summary.second}>
                                <p data-s-ziweiplainreading="">
                                  <b data-s-ziweiplainreading="">
                                    {"同时留意"}
                                  </b>
                                  {"　"}
                                  {periods().summary.second}
                                  {"。"}
                                </p>
                              </Show>
                            </Group>
                          </Show>
                          <Show when={!year() && periods().early}>
                            <p data-s-ziweiplainreading="">
                              {
                                "这一天还不到虚岁十八，先讲成长和学习。逐年查看时按当年虚岁解读。"
                              }
                            </p>
                          </Show>
                        </header>
                        <Show when={periods().stories.length}>
                          <section data-s-ziweiplainreading="">
                            <h4 data-s-ziweiplainreading="" class="zr-sub">
                              {year() ? "今年" : "这十年"}
                              {"的生活情景"}
                            </h4>
                            <Show
                              when={
                                !year() ||
                                periods().stories.some((s) =>
                                  ["官禄", "迁移"].includes(s.topic),
                                )
                              }
                            >
                              <label
                                data-s-ziweiplainreading=""
                                class={["zr-lens", sx.zrLens]}
                              >
                                {"工作与出行举例 "}
                                <select
                                  data-s-ziweiplainreading=""
                                  value={work()}
                                  aria-label="工作与出行举例"
                                  onChange={($event) => {
                                    setWork($event.currentTarget.value);
                                  }}
                                >
                                  <option
                                    data-s-ziweiplainreading=""
                                    value="general"
                                  >
                                    {"一般职场"}
                                  </option>
                                  <option
                                    data-s-ziweiplainreading=""
                                    value="independent"
                                  >
                                    {"自营与接单"}
                                  </option>
                                  <option
                                    data-s-ziweiplainreading=""
                                    value="personal"
                                  >
                                    {"生活与退休"}
                                  </option>
                                </select>
                              </label>
                            </Show>
                            <small data-s-ziweiplainreading="">
                              {
                                "以下是传统象意提供的可能情景，不能确定事情会发生。"
                              }
                            </small>
                            <div data-s-ziweiplainreading="" class="zr-pair">
                              <For each={periods().stories}>
                                {(story) => (
                                  <article data-s-ziweiplainreading="">
                                    <h4 data-s-ziweiplainreading="">
                                      {story.title}
                                    </h4>
                                    <small data-s-ziweiplainreading="">
                                      {story.signals}
                                    </small>
                                    <p data-s-ziweiplainreading="">
                                      {story.story}
                                    </p>
                                    <Show when={story.conditions}>
                                      <p data-s-ziweiplainreading="">
                                        {story.conditions}
                                      </p>
                                    </Show>
                                    <Show when={story.extra}>
                                      <small data-s-ziweiplainreading="">
                                        {story.extra}
                                      </small>
                                    </Show>
                                  </article>
                                )}
                              </For>
                            </div>
                          </section>
                        </Show>
                        <Show when={!periods().early}>
                          <section data-s-ziweiplainreading="">
                            <h4 data-s-ziweiplainreading="" class="zr-sub">
                              {year()
                                ? "流年命宫 · " + periods().headline
                                : "这十年的生活重心"}
                            </h4>
                            <Show when={year() && periods().decade}>
                              <p data-s-ziweiplainreading="">
                                {"约 "}
                                {periods().decade.years}
                                {" 年，大限命宫在本命"}
                                {palaceTitle(periods().decade.palace)}
                                {"，十年重心是"}
                                {periods().decade.theme}
                                {"。"}
                              </p>
                            </Show>
                            <Show when={year()}>
                              <p data-s-ziweiplainreading="">
                                {periods().example}
                                {periods().tip}
                              </p>
                            </Show>
                            <Show when={periods().pivot}>
                              <p data-s-ziweiplainreading="">
                                {periods().pivot}
                              </p>
                            </Show>
                            <Show when={periods().turning}>
                              <p data-s-ziweiplainreading="">
                                {periods().turning}
                              </p>
                            </Show>
                          </section>
                        </Show>
                        <h4 data-s-ziweiplainreading="" class="zr-sub">
                          {year() ? "流年" : "大限"}
                          {"三方四正"}
                        </h4>
                        <Show when={periods().axis}>
                          <p data-s-ziweiplainreading="">{periods().axis}</p>
                        </Show>
                        <div data-s-ziweiplainreading="" class="zr-pair">
                          <For each={periods().rows.slice(0, 4)}>
                            {(row) => (
                              <article data-s-ziweiplainreading="">
                                <small data-s-ziweiplainreading="">
                                  {row.placement}
                                </small>
                                <h4 data-s-ziweiplainreading="">
                                  {row.source}
                                </h4>
                                <Show when={row.overlay}>
                                  <small data-s-ziweiplainreading="">
                                    {row.overlay}
                                  </small>
                                </Show>
                                <p data-s-ziweiplainreading="">{row.line}</p>
                                <Show when={row.pair}>
                                  <p data-s-ziweiplainreading="">{row.pair}</p>
                                </Show>
                                <Show when={row.bridge}>
                                  <p data-s-ziweiplainreading="">
                                    {row.bridge}
                                  </p>
                                </Show>
                              </article>
                            )}
                          </For>
                        </div>
                        <For each={periods().patterns}>
                          {(item) => (
                            <article data-s-ziweiplainreading="">
                              <h4 data-s-ziweiplainreading="">
                                {year() ? "流年" : "大限"}
                                {" · "}
                                {item.title}
                              </h4>
                              <small data-s-ziweiplainreading="">
                                {item.facts}
                              </small>
                              <p data-s-ziweiplainreading="">{item.story}</p>
                              <p data-s-ziweiplainreading="" class="zr-light">
                                {item.condition}
                              </p>
                            </article>
                          )}
                        </For>
                        <details data-s-ziweiplainreading="">
                          <summary data-s-ziweiplainreading="">
                            {"感情、家庭等其余八宫"}
                          </summary>
                          <For each={periods().rows.slice(4)}>
                            {(row) => (
                              <article data-s-ziweiplainreading="">
                                <small data-s-ziweiplainreading="">
                                  {row.placement}
                                </small>
                                <h4 data-s-ziweiplainreading="">
                                  {row.source}
                                </h4>
                                <Show when={row.overlay}>
                                  <small data-s-ziweiplainreading="">
                                    {row.overlay}
                                  </small>
                                </Show>
                                <p data-s-ziweiplainreading="">{row.line}</p>
                                <Show when={row.pair}>
                                  <p data-s-ziweiplainreading="">{row.pair}</p>
                                </Show>
                                <Show when={row.bridge}>
                                  <p data-s-ziweiplainreading="">
                                    {row.bridge}
                                  </p>
                                </Show>
                              </article>
                            )}
                          </For>
                        </details>
                        <h4 data-s-ziweiplainreading="" class="zr-sub">
                          {year() ? "流年" : "大限"}
                          {"四化 · "}
                          {year()
                            ? "这一年可能遇到的事"
                            : "这十年值得留意的变化"}
                        </h4>
                        <div data-s-ziweiplainreading="" class="zr-pair">
                          <For each={periods().events}>
                            {(event) => (
                              <article data-s-ziweiplainreading="">
                                <small data-s-ziweiplainreading="">
                                  {event.placement}
                                </small>
                                <h4 data-s-ziweiplainreading="">
                                  {event.star}
                                  {"化"}
                                  {event.kind}
                                  {" · "}
                                  {labels[event.kind]}
                                </h4>
                                <p data-s-ziweiplainreading="">
                                  {event.reason}
                                </p>
                                <p data-s-ziweiplainreading="">{event.scene}</p>
                                <p data-s-ziweiplainreading="">
                                  {event.tip}
                                  {"。"}
                                </p>
                              </article>
                            )}
                          </For>
                        </div>
                        <Show when={!year()}>
                          <section data-s-ziweiplainreading="">
                            <h4 data-s-ziweiplainreading="" class="zr-sub">
                              {"这一步大限，逐年看"}
                            </h4>
                            <small data-s-ziweiplainreading="">
                              {"按所列日期查看，年初交界时可能仍在上一流年。"}
                            </small>
                            <Show
                              when={!timeline()}
                              fallback={
                                <Show when={!timeline().length}>
                                  <p data-s-ziweiplainreading="">
                                    {
                                      "暂时无法核对这一限的完整年份，可以切到流年，按日期查看。"
                                    }
                                  </p>
                                </Show>
                              }
                            >
                              <button
                                data-s-ziweiplainreading=""
                                type="button"
                                disabled={waiting()}
                                class="zr-period-link"
                                onClick={expandYears}
                              >
                                {waiting() ? "正在核对流年…" : "展开逐年解读"}{" "}
                                <ChevronRight
                                  scope={{ "data-s-ziweiplainreading": "" }}
                                  size={16}
                                />
                              </button>
                            </Show>
                            <For each={timeline()}>
                              {(row) => (
                                <button
                                  data-s-ziweiplainreading=""
                                  type="button"
                                  class="zr-link"
                                  onClick={() => {
                                    visit(row);
                                  }}
                                >
                                  <span data-s-ziweiplainreading="">
                                    <b data-s-ziweiplainreading="">
                                      {row.name}
                                      {"年 · "}
                                      {row.age}
                                      {" 岁"}
                                    </b>
                                    <small data-s-ziweiplainreading="">
                                      {row.date}
                                    </small>
                                  </span>
                                  <span data-s-ziweiplainreading="">
                                    <b data-s-ziweiplainreading="">
                                      {row.headline}
                                    </b>
                                    <br data-s-ziweiplainreading="" />
                                    {row.line}
                                    {row.line.endsWith("。") ? "" : "。"}
                                    <Show when={row.second}>
                                      <small data-s-ziweiplainreading="">
                                        {"同时留意　"}
                                        {row.second}
                                        {"。"}
                                      </small>
                                    </Show>
                                  </span>
                                  <ChevronRight
                                    scope={{ "data-s-ziweiplainreading": "" }}
                                    size={16}
                                  />
                                </button>
                              )}
                            </For>
                          </section>
                        </Show>
                        <button
                          data-s-ziweiplainreading=""
                          type="button"
                          class="zr-period-link"
                          onClick={() => {
                            props.onTab(year() ? "decadal" : "yearly");
                          }}
                        >
                          {year() ? "看这一年的大限" : "看这十年里的流年"}{" "}
                          <ChevronRight
                            scope={{ "data-s-ziweiplainreading": "" }}
                            size={16}
                          />
                        </button>
                      </Group>
                    </Show>
                  </Group>
                </Show>
              }
            >
              <Group>
                <div data-s-ziweiplainreading="" class={["zr-step", sx.zrStep]}>
                  <button
                    data-s-ziweiplainreading=""
                    type="button"
                    aria-label="上一宫"
                    onClick={() => {
                      adjacent(-1);
                    }}
                  >
                    <ChevronLeft
                      scope={{ "data-s-ziweiplainreading": "" }}
                      size={18}
                    />
                  </button>
                  <select
                    data-s-ziweiplainreading=""
                    aria-label="选择宫位"
                    ref={selectValue(() => props.selected.name)}
                    onChange={($event) => {
                      read($event.currentTarget.value);
                    }}
                  >
                    <For each={ZIWEI_PALACE_NAMES}>
                      {(name) => (
                        <option data-s-ziweiplainreading="" value={name}>
                          {palaceTitle(name)}
                        </option>
                      )}
                    </For>
                  </select>
                  <button
                    data-s-ziweiplainreading=""
                    type="button"
                    aria-label="下一宫"
                    onClick={() => {
                      adjacent(1);
                    }}
                  >
                    <ChevronRight
                      scope={{ "data-s-ziweiplainreading": "" }}
                      size={18}
                    />
                  </button>
                </div>
                <header data-s-ziweiplainreading="">
                  <small data-s-ziweiplainreading="">
                    {palaceTitle(props.selected.name)}
                    {" · "}
                    {props.selected.branch}
                  </small>
                  <h3 data-s-ziweiplainreading="">{detail().headline}</h3>
                  <p data-s-ziweiplainreading="">{detail().meaning}</p>
                  <p data-s-ziweiplainreading="">{detail().lead}</p>
                </header>
                <Show when={props.selected.name === "命宫"}>
                  <details data-s-ziweiplainreading="">
                    <summary data-s-ziweiplainreading="">
                      {"十二宫星曜总览"}
                    </summary>
                    <For each={inventory()}>
                      {(p) => (
                        <button
                          data-s-ziweiplainreading=""
                          type="button"
                          class="zr-link"
                          onClick={() => {
                            read(p.name);
                          }}
                        >
                          <b data-s-ziweiplainreading="">
                            {palaceTitle(p.name)}
                            {" · "}
                            {p.branch}
                          </b>
                          <span data-s-ziweiplainreading="">
                            {p.main}
                            <Show when={p.other}>
                              <small data-s-ziweiplainreading="">
                                {p.other}
                              </small>
                            </Show>
                          </span>
                          <ChevronRight
                            scope={{ "data-s-ziweiplainreading": "" }}
                            size={16}
                          />
                        </button>
                      )}
                    </For>
                  </details>
                </Show>
                <div data-s-ziweiplainreading="" class="zr-stars">
                  <For each={detail().stars}>
                    {(star) => (
                      <article data-s-ziweiplainreading="">
                        <small data-s-ziweiplainreading="">
                          {star.category}
                        </small>
                        <h4 data-s-ziweiplainreading="">
                          {star.name}
                          <Show when={star.level}>
                            <i data-s-ziweiplainreading="">{star.level}</i>
                          </Show>
                          <Show when={star.mutagen}>
                            <i data-s-ziweiplainreading="">
                              {"化"}
                              {star.mutagen}
                            </i>
                          </Show>
                          <span data-s-ziweiplainreading="">{star.trait}</span>
                        </h4>
                        <p data-s-ziweiplainreading="">{star.everyday}</p>
                        <Show when={star.light}>
                          <p data-s-ziweiplainreading="" class="zr-light">
                            {star.light}
                          </p>
                        </Show>
                        <Show when={star.change}>
                          <p data-s-ziweiplainreading="">{star.change}</p>
                        </Show>
                        <Show when={star.tip}>
                          <p data-s-ziweiplainreading="">{star.tip}</p>
                        </Show>
                      </article>
                    )}
                  </For>
                </div>
                <Show when={detail().borrowed}>
                  <section data-s-ziweiplainreading="">
                    <h4 data-s-ziweiplainreading="" class="zr-sub">
                      {"借看对宫主星"}
                    </h4>
                    <For each={detail().reference}>
                      {(s) => <p data-s-ziweiplainreading="">{s}</p>}
                    </For>
                  </section>
                </Show>
                <h4 data-s-ziweiplainreading="" class="zr-sub">
                  {detail().borrowed ? "本宫和对宫合看" : "同宫合看"}
                </h4>
                <For each={detail().blend}>
                  {(line) => <p data-s-ziweiplainreading="">{line}</p>}
                </For>
                <h4 data-s-ziweiplainreading="" class="zr-sub">
                  {palaceTitle(props.selected.name)}
                  {"的三方四正"}
                </h4>
                <p data-s-ziweiplainreading="">{detail().axis}</p>
                <For each={detail().patterns}>
                  {(item) => (
                    <p data-s-ziweiplainreading="">
                      <b data-s-ziweiplainreading="">{item.title}</b>
                      {" · "}
                      {item.facts}
                      {"。"}
                      {item.story}
                      {item.condition}
                    </p>
                  )}
                </For>
                <For each={detail().related}>
                  {(link) => (
                    <button
                      data-s-ziweiplainreading=""
                      type="button"
                      class="zr-link"
                      onClick={() => {
                        read(link.name);
                      }}
                    >
                      <span data-s-ziweiplainreading="">
                        <b data-s-ziweiplainreading="">
                          {palaceTitle(link.name)}
                        </b>
                        <small data-s-ziweiplainreading="">{link.role}</small>
                      </span>
                      <span data-s-ziweiplainreading="">
                        <small data-s-ziweiplainreading="">{link.source}</small>
                        {link.line}
                      </span>
                      <ChevronRight
                        scope={{ "data-s-ziweiplainreading": "" }}
                        size={16}
                      />
                    </button>
                  )}
                </For>
                <Show when={props.selected.name !== "父母"}>
                  <button
                    data-s-ziweiplainreading=""
                    type="button"
                    class="zr-period-link"
                    onClick={() => {
                      adjacent(1);
                    }}
                  >
                    {"继续看下一宫 "}
                    <ChevronRight
                      scope={{ "data-s-ziweiplainreading": "" }}
                      size={16}
                    />
                  </button>
                </Show>
                <button
                  data-s-ziweiplainreading=""
                  type="button"
                  class="zr-period-link"
                  onClick={() => {
                    props.onTab("natal");
                  }}
                >
                  {"合看本命格局 "}
                  <ChevronRight
                    scope={{ "data-s-ziweiplainreading": "" }}
                    size={16}
                  />
                </button>
              </Group>
            </Show>
          }
        >
          <Group>
            <header data-s-ziweiplainreading="">
              <small data-s-ziweiplainreading="">{"本命 · 你做事的底色"}</small>
              <h3 data-s-ziweiplainreading="">{natal().title}</h3>
              <p data-s-ziweiplainreading="">{natal().portrait}</p>
            </header>
            <div data-s-ziweiplainreading="" class="zr-pair">
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"你的优势"}</h4>
                <p data-s-ziweiplainreading="">{natal().strength}</p>
              </article>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"容易吃亏的地方"}</h4>
                <p data-s-ziweiplainreading="">{natal().watch}</p>
              </article>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"工作与收入"}</h4>
                <p data-s-ziweiplainreading="">{natal().path}</p>
              </article>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"感情与日常"}</h4>
                <p data-s-ziweiplainreading="">{natal().life}</p>
              </article>
            </div>
            <p data-s-ziweiplainreading="">{natal().body}</p>
            <h4 data-s-ziweiplainreading="" class="zr-sub">
              {"本命三方四正 · 命财官迁"}
            </h4>
            <p data-s-ziweiplainreading="">{natal().together}</p>
            <For each={natal().links}>
              {(link) => (
                <button
                  data-s-ziweiplainreading=""
                  type="button"
                  class="zr-link"
                  onClick={() => {
                    read(link.name);
                  }}
                >
                  <span data-s-ziweiplainreading="">
                    <b data-s-ziweiplainreading="">{palaceTitle(link.name)}</b>
                    <small data-s-ziweiplainreading="">{link.source}</small>
                  </span>
                  <span data-s-ziweiplainreading="">{link.line}</span>
                  <ChevronRight
                    scope={{ "data-s-ziweiplainreading": "" }}
                    size={16}
                  />
                </button>
              )}
            </For>
            <Show when={natal().resources || natal().friction}>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">
                  {"哪些事有人帮，哪些事要多费力"}
                </h4>
                <Show when={natal().resources}>
                  <p data-s-ziweiplainreading="">{natal().resources}</p>
                </Show>
                <Show when={natal().friction}>
                  <p data-s-ziweiplainreading="">{natal().friction}</p>
                </Show>
              </article>
            </Show>
            <h4 data-s-ziweiplainreading="" class="zr-sub">
              {"先天组合"}
            </h4>
            <Show when={!natal().patterns.length}>
              <p data-s-ziweiplainreading="">
                {
                  "命宫这一组没有凑齐目前收录的具名组合。上面四宫各自的长处和限制仍然成立。"
                }
              </p>
            </Show>
            <For each={natal().patterns}>
              {(item) => (
                <article data-s-ziweiplainreading="">
                  <h4 data-s-ziweiplainreading="">{item.title}</h4>
                  <small data-s-ziweiplainreading="">{item.facts}</small>
                  <p data-s-ziweiplainreading="">{item.story}</p>
                  <p data-s-ziweiplainreading="" class="zr-light">
                    {item.condition}
                  </p>
                </article>
              )}
            </For>
            <h4 data-s-ziweiplainreading="" class="zr-sub">
              {"生年四化"}
            </h4>
            <div data-s-ziweiplainreading="" class="zr-pair">
              <For each={natal().shifts}>
                {(s) => (
                  <article data-s-ziweiplainreading="">
                    <h4 data-s-ziweiplainreading="">
                      {s.star}
                      {"化"}
                      {s.kind}
                      {" · "}
                      {palaceTitle(s.name)}
                    </h4>
                    <p data-s-ziweiplainreading="">{s.line}</p>
                  </article>
                )}
              </For>
            </div>
            <button
              data-s-ziweiplainreading=""
              type="button"
              class="zr-period-link"
              onClick={() => {
                props.onTab("decadal");
              }}
            >
              {"接着看十年大限 "}
              <ChevronRight
                scope={{ "data-s-ziweiplainreading": "" }}
                size={16}
              />
            </button>
          </Group>
        </Show>
        <button
          data-s-ziweiplainreading=""
          type="button"
          class="zr-up"
          onClick={() => {
            props.onBoard();
          }}
        >
          {"回到命盘 "}
          <ArrowUp scope={{ "data-s-ziweiplainreading": "" }} size={15} />
        </button>
      </section>
    </>
  );
}
