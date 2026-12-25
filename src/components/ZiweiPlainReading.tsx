import { selectValue, cell, derived, observe, makeEmitter } from "../state";
import { sx } from "./ZiweiPlainReading.stylex";
import { Group, asyncPage } from "../ui";
import { For, Show } from "solid-js";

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
export default function ZiweiPlainReading(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const LiangReading = asyncPage(() => import("./ZiweiLiangReading.tsx"));
  const showLiang = cell(false);
  const chart = derived(() => props.candidate.chart);
  const inventory = derived(() =>
    ZIWEI_PALACE_NAMES.map((name) => {
      const p = chart.value.palaces.find((item) => item.name === name);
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
  const natal = derived(() => natalReading(chart.value));
  const detail = derived(
    () => props.selected && palaceReading(chart.value, props.selected),
  );
  const work = cell("general");
  const consultation = derived(
    () =>
      account.value?.ai &&
      chartSummary(
        props.candidate,
        props.query,
        props.tab,
        props.date,
        work.value,
        props.selected,
      ),
  );
  const periods = derived(() =>
    periodReading(props.candidate, props.query.periods, props.tab, work.value),
  );
  const decades = derived(() => decadeChoices(props.candidate));
  const year = derived(() => props.tab === "yearly");
  const labels = {
    禄: "可能的机会",
    权: "主动安排",
    科: "进展与认可",
    忌: "容易费心",
  };
  const issue = cell("");
  const timeline = cell(null);
  const waiting = cell(false);
  let version = 0;
  function expandYears() {
    const current = version;
    waiting.value = true;
    setTimeout(() => {
      if (version !== current) return;
      try {
        timeline.value = decadeTimeline(
          props.candidate,
          props.date,
          props.hour,
          props.query.periods,
          work.value,
        );
      } catch {
        timeline.value = [];
      } finally {
        waiting.value = false;
      }
    }, 40);
  }
  function visit(row) {
    emit("date", row.date);
    emit("tab", "yearly");
  }
  observe(
    () => props.candidate,
    () => {
      work.value = "general";
    },
  );
  observe(
    () => [props.candidate, props.tab, props.date, work.value],
    () => {
      version++;
      timeline.value = null;
      waiting.value = false;
      issue.value = "";
    },
  );
  function read(name) {
    emit(
      "select",
      chart.value.palaces.find((p) => p.name === name),
    );
  }
  function adjacent(n) {
    read(
      ZIWEI_PALACE_NAMES[
        (ZIWEI_PALACE_NAMES.indexOf(props.selected.name) + n + 12) % 12
      ],
    );
  }
  function choose(e) {
    const index = Number(e.target.value);
    e.target.value = periods.value?.decade?.index ?? "";
    const target = resolveZiweiDecadeTarget(props.candidate, index, props.hour);
    if (target.status !== "ready") {
      issue.value = "这个十年超出了可查询的日期范围。";
      return;
    }
    issue.value = "";
    emit("date", target.entry.date);
  }
  function shift(n) {
    try {
      const next = shiftZiweiQuery(props.date, props.hour, "year", n).date;
      if (next < props.first) throw new Error();
      issue.value = "";
      emit("date", next);
    } catch {
      issue.value = "只能查询出生以后、2099 年以内的日期。";
    }
  }
  function setDate(e) {
    const input = e.target;
    if (!input.value || !input.validity.valid) {
      input.value = props.date;
      issue.value = "请选择出生以后、2099 年以内的日期。";
      return;
    }
    issue.value = "";
    emit("date", input.value);
  }

  return (
    <>
      <section
        data-s-ziweiplainreading=""
        aria-label="白话解读"
        class={"zr-reading " + sx.zrReading}
      >
        <Show when={consultation.value}>
          <button
            data-s-ziweiplainreading=""
            type="button"
            class="gy-consult"
            onClick={() => {
              openPanel(consultation.value);
            }}
          >
            {"✦　AI 深度解盘　↗"}
          </button>
        </Show>
        <details
          data-s-ziweiplainreading=""
          class={"zr-liang " + sx.zrLiang}
          onToggle={($event) => {
            showLiang.value = $event.currentTarget.open;
          }}
        >
          <summary data-s-ziweiplainreading="">
            {"飞星专题解读 "}
            <span data-s-ziweiplainreading="">{"十二专题 · 本地查看"}</span>
          </summary>
          <Show when={showLiang.value}>
            <LiangReading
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
              when={props.tab === "palace" && detail.value}
              fallback={
                <Show when={props.tab === "decadal" || year.value}>
                  <Group>
                    <Show
                      when={year.value}
                      fallback={
                        <label
                          data-s-ziweiplainreading=""
                          class={"zr-decade " + sx.zrDecade}
                        >
                          {"每十年的主题 · 虚岁 "}
                          <select
                            data-s-ziweiplainreading=""
                            aria-label="选择大限"
                            ref={selectValue(
                              () => periods.value?.decade?.index ?? "",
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
                            <For each={decades.value}>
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
                        class={"zr-step " + sx.zrStep}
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
                          class={"zr-date " + sx.zrDate}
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
                    <Show when={issue.value || props.query.error}>
                      <p data-s-ziweiplainreading="" role="alert">
                        {issue.value || props.query.error}
                      </p>
                    </Show>
                    <Show
                      when={periods.value}
                      fallback={
                        <Show when={!props.query.error}>
                          <p data-s-ziweiplainreading="">
                            {year.value
                              ? "当前日期没有可用的流年。"
                              : "当前日期还没有对应的大限，请从上方选择十年。"}
                          </p>
                        </Show>
                      }
                    >
                      <Group>
                        <header data-s-ziweiplainreading="">
                          <Show
                            when={year.value}
                            fallback={
                              <small data-s-ziweiplainreading="">
                                {periods.value.decade?.ages}
                                {" · 约 "}
                                {periods.value.decade?.years}
                                {" 年"}
                              </small>
                            }
                          >
                            <small data-s-ziweiplainreading="">
                              {periods.value.name}
                              {"年 · 虚岁 "}
                              {periods.value.age}
                              {" 岁"}
                            </small>
                          </Show>
                          <h3 data-s-ziweiplainreading="">
                            {year.value
                              ? periods.value.summary.title
                              : periods.value.headline}
                          </h3>
                          <small data-s-ziweiplainreading="">
                            {year.value ? "流年" : "大限"}
                            {"命宫落在本命"}
                            {periods.value.source}
                          </small>
                          <Show
                            when={!periods.value.early}
                            fallback={
                              <p data-s-ziweiplainreading="">
                                {periods.value.example}
                                {periods.value.tip}
                              </p>
                            }
                          >
                            <Group>
                              <Show when={!year.value}>
                                <p data-s-ziweiplainreading="">
                                  {periods.value.example}
                                </p>
                              </Show>
                              <p data-s-ziweiplainreading="" class="zr-primary">
                                {periods.value.summary.line}
                                {"。"}
                              </p>
                              <Show when={periods.value.summary.second}>
                                <p data-s-ziweiplainreading="">
                                  <b data-s-ziweiplainreading="">
                                    {"同时留意"}
                                  </b>
                                  {"　"}
                                  {periods.value.summary.second}
                                  {"。"}
                                </p>
                              </Show>
                            </Group>
                          </Show>
                          <Show when={!year.value && periods.value.early}>
                            <p data-s-ziweiplainreading="">
                              {
                                "这一天还不到虚岁十八，先讲成长和学习。逐年查看时按当年虚岁解读。"
                              }
                            </p>
                          </Show>
                        </header>
                        <Show when={periods.value.stories.length}>
                          <section data-s-ziweiplainreading="">
                            <h4 data-s-ziweiplainreading="" class="zr-sub">
                              {year.value ? "今年" : "这十年"}
                              {"的生活情景"}
                            </h4>
                            <Show
                              when={
                                !year.value ||
                                periods.value.stories.some((s) =>
                                  ["官禄", "迁移"].includes(s.topic),
                                )
                              }
                            >
                              <label
                                data-s-ziweiplainreading=""
                                class={"zr-lens " + sx.zrLens}
                              >
                                {"工作与出行举例 "}
                                <select
                                  data-s-ziweiplainreading=""
                                  ref={selectValue(() => work.value)}
                                  aria-label="工作与出行举例"
                                  onChange={($event) => {
                                    work.value = $event.currentTarget.value;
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
                              <For each={periods.value.stories}>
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
                        <Show when={!periods.value.early}>
                          <section data-s-ziweiplainreading="">
                            <h4 data-s-ziweiplainreading="" class="zr-sub">
                              {year.value
                                ? "流年命宫 · " + periods.value.headline
                                : "这十年的生活重心"}
                            </h4>
                            <Show when={year.value && periods.value.decade}>
                              <p data-s-ziweiplainreading="">
                                {"约 "}
                                {periods.value.decade.years}
                                {" 年，大限命宫在本命"}
                                {palaceTitle(periods.value.decade.palace)}
                                {"，十年重心是"}
                                {periods.value.decade.theme}
                                {"。"}
                              </p>
                            </Show>
                            <Show when={year.value}>
                              <p data-s-ziweiplainreading="">
                                {periods.value.example}
                                {periods.value.tip}
                              </p>
                            </Show>
                            <Show when={periods.value.pivot}>
                              <p data-s-ziweiplainreading="">
                                {periods.value.pivot}
                              </p>
                            </Show>
                            <Show when={periods.value.turning}>
                              <p data-s-ziweiplainreading="">
                                {periods.value.turning}
                              </p>
                            </Show>
                          </section>
                        </Show>
                        <h4 data-s-ziweiplainreading="" class="zr-sub">
                          {year.value ? "流年" : "大限"}
                          {"三方四正"}
                        </h4>
                        <Show when={periods.value.axis}>
                          <p data-s-ziweiplainreading="">
                            {periods.value.axis}
                          </p>
                        </Show>
                        <div data-s-ziweiplainreading="" class="zr-pair">
                          <For each={periods.value.rows.slice(0, 4)}>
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
                        <For each={periods.value.patterns}>
                          {(item) => (
                            <article data-s-ziweiplainreading="">
                              <h4 data-s-ziweiplainreading="">
                                {year.value ? "流年" : "大限"}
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
                          <For each={periods.value.rows.slice(4)}>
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
                          {year.value ? "流年" : "大限"}
                          {"四化 · "}
                          {year.value
                            ? "这一年可能遇到的事"
                            : "这十年值得留意的变化"}
                        </h4>
                        <div data-s-ziweiplainreading="" class="zr-pair">
                          <For each={periods.value.events}>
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
                        <Show when={!year.value}>
                          <section data-s-ziweiplainreading="">
                            <h4 data-s-ziweiplainreading="" class="zr-sub">
                              {"这一步大限，逐年看"}
                            </h4>
                            <small data-s-ziweiplainreading="">
                              {"按所列日期查看，年初交界时可能仍在上一流年。"}
                            </small>
                            <Show
                              when={!timeline.value}
                              fallback={
                                <Show when={!timeline.value.length}>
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
                                disabled={waiting.value}
                                class="zr-period-link"
                                onClick={expandYears}
                              >
                                {waiting.value
                                  ? "正在核对流年…"
                                  : "展开逐年解读"}{" "}
                                <ChevronRight
                                  scope={{ "data-s-ziweiplainreading": "" }}
                                  size={16}
                                />
                              </button>
                            </Show>
                            <For each={timeline.value}>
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
                            emit("tab", year.value ? "decadal" : "yearly");
                          }}
                        >
                          {year.value ? "看这一年的大限" : "看这十年里的流年"}{" "}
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
                <div data-s-ziweiplainreading="" class={"zr-step " + sx.zrStep}>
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
                      read($event.target.value);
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
                  <h3 data-s-ziweiplainreading="">{detail.value.headline}</h3>
                  <p data-s-ziweiplainreading="">{detail.value.meaning}</p>
                  <p data-s-ziweiplainreading="">{detail.value.lead}</p>
                </header>
                <Show when={props.selected.name === "命宫"}>
                  <details data-s-ziweiplainreading="">
                    <summary data-s-ziweiplainreading="">
                      {"十二宫星曜总览"}
                    </summary>
                    <For each={inventory.value}>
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
                  <For each={detail.value.stars}>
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
                <Show when={detail.value.borrowed}>
                  <section data-s-ziweiplainreading="">
                    <h4 data-s-ziweiplainreading="" class="zr-sub">
                      {"借看对宫主星"}
                    </h4>
                    <For each={detail.value.reference}>
                      {(s) => <p data-s-ziweiplainreading="">{s}</p>}
                    </For>
                  </section>
                </Show>
                <h4 data-s-ziweiplainreading="" class="zr-sub">
                  {detail.value.borrowed ? "本宫和对宫合看" : "同宫合看"}
                </h4>
                <For each={detail.value.blend}>
                  {(line) => <p data-s-ziweiplainreading="">{line}</p>}
                </For>
                <h4 data-s-ziweiplainreading="" class="zr-sub">
                  {palaceTitle(props.selected.name)}
                  {"的三方四正"}
                </h4>
                <p data-s-ziweiplainreading="">{detail.value.axis}</p>
                <For each={detail.value.patterns}>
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
                <For each={detail.value.related}>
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
                    emit("tab", "natal");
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
              <h3 data-s-ziweiplainreading="">{natal.value.title}</h3>
              <p data-s-ziweiplainreading="">{natal.value.portrait}</p>
            </header>
            <div data-s-ziweiplainreading="" class="zr-pair">
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"你的优势"}</h4>
                <p data-s-ziweiplainreading="">{natal.value.strength}</p>
              </article>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"容易吃亏的地方"}</h4>
                <p data-s-ziweiplainreading="">{natal.value.watch}</p>
              </article>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"工作与收入"}</h4>
                <p data-s-ziweiplainreading="">{natal.value.path}</p>
              </article>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">{"感情与日常"}</h4>
                <p data-s-ziweiplainreading="">{natal.value.life}</p>
              </article>
            </div>
            <p data-s-ziweiplainreading="">{natal.value.body}</p>
            <h4 data-s-ziweiplainreading="" class="zr-sub">
              {"本命三方四正 · 命财官迁"}
            </h4>
            <p data-s-ziweiplainreading="">{natal.value.together}</p>
            <For each={natal.value.links}>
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
            <Show when={natal.value.resources || natal.value.friction}>
              <article data-s-ziweiplainreading="">
                <h4 data-s-ziweiplainreading="">
                  {"哪些事有人帮，哪些事要多费力"}
                </h4>
                <Show when={natal.value.resources}>
                  <p data-s-ziweiplainreading="">{natal.value.resources}</p>
                </Show>
                <Show when={natal.value.friction}>
                  <p data-s-ziweiplainreading="">{natal.value.friction}</p>
                </Show>
              </article>
            </Show>
            <h4 data-s-ziweiplainreading="" class="zr-sub">
              {"先天组合"}
            </h4>
            <Show when={!natal.value.patterns.length}>
              <p data-s-ziweiplainreading="">
                {
                  "命宫这一组没有凑齐目前收录的具名组合。上面四宫各自的长处和限制仍然成立。"
                }
              </p>
            </Show>
            <For each={natal.value.patterns}>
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
              <For each={natal.value.shifts}>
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
                emit("tab", "decadal");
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
            emit("board");
          }}
        >
          {"回到命盘 "}
          <ArrowUp scope={{ "data-s-ziweiplainreading": "" }} size={15} />
        </button>
      </section>
    </>
  );
}
