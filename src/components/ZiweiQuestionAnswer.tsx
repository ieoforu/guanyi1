import { sx } from "./ZiweiQuestionAnswer.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived, makeEmitter } from "../state";
import ZiweiCriterionScope from "./ZiweiCriterionScope.tsx";
import ZiweiQuestionParts from "./ZiweiQuestionParts.tsx";
import ZiweiQuestionEventTimes from "./ZiweiQuestionEventTimes.tsx";
import ZiweiQuestionWindowNavigation from "./ZiweiQuestionWindowNavigation.tsx";
import { interpretZiweiQuestion } from "../ziweiQuestion.js";
import { reviewZiweiQuestionContext } from "../ziweiQuestionContext.js";
import "./ZiweiQuestionAnswer.css";
export default function ZiweiQuestionAnswer(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const result = derived(
    () => props.interpretation || interpretZiweiQuestion(props),
  );
  const context = derived(() =>
    reviewZiweiQuestionContext({
      result: result.value,
      topicId: props.topicId,
      date: props.date,
      birthDate: props.birthDate,
    }),
  );
  const definitionStatus = (s) =>
    ({
      corresponding: "文字内容对应",
      "stage-mismatch": "阶段不对应",
      "result-mismatch": "完成条件不对应",
      "additional-condition-unclassified": "附加条件待明确",
      "result-unspecified": "完成程度待明确",
      "partial-stage": "部分阶段尚未定义",
      "stage-unspecified": "标准阶段待明确",
      "missing-definition": "尚未对应此事件",
      excluded: "该结果被标准排除",
      unclassified: "文字含义待核实",
    })[s] || "待核实";

  return (
    <>
      <Show
        when={
          props.question?.trim() ||
          props.criterion?.trim() ||
          props.realContext?.trim()
        }
      >
        <section
          data-s-ziweiquestionanswer=""
          aria-live="polite"
          aria-label="本次问题解析"
          class="zq-answer"
        >
          <div data-s-ziweiquestionanswer="" class={"zq-head " + sx.zqHead}>
            <h4 data-s-ziweiquestionanswer="">{"先回答你问的这一件事"}</h4>
            <span data-s-ziweiquestionanswer="">{result.value.taskLabel}</span>
          </div>
          <p data-s-ziweiquestionanswer="" class="zq-answer-text">
            {result.value.answer}
          </p>
          <Show
            when={
              result.value.knownEvents.length &&
              !result.value.isExplanationReview
            }
          >
            <section
              data-s-ziweiquestionanswer=""
              aria-label="用户说明的背景"
              class="zq-context"
            >
              <h5 data-s-ziweiquestionanswer="">{"你说明的背景"}</h5>
              <For each={result.value.knownEvents}>
                {(e) => (
                  <p data-s-ziweiquestionanswer="">
                    {e.status === "reported-planned"
                      ? "已安排（用户说明）"
                      : "已发生（用户说明）"}
                    <Show when={e.annotation === "user-selected"}>
                      <span data-s-ziweiquestionanswer="">
                        {" · 本人标注，未核实"}
                      </span>
                    </Show>
                    {" · "}
                    {e.label}
                    {"："}
                    {e.text}
                  </p>
                )}
              </For>
              <p data-s-ziweiquestionanswer="" class="zq-note">
                {result.value.backgroundBoundary}
              </p>
              <Show when={result.value.inquiryText}>
                <p data-s-ziweiquestionanswer="">
                  {"待回答内容："}
                  {result.value.inquiryText}
                </p>
              </Show>
            </section>
          </Show>
          <Show
            when={
              result.value.excludedParts?.length &&
              !result.value.isExplanationReview
            }
          >
            <section
              data-s-ziweiquestionanswer=""
              aria-label="本次不问的内容"
              class="zq-context"
            >
              <h5 data-s-ziweiquestionanswer="">{"本次不问的内容"}</h5>
              <For each={result.value.excludedParts}>
                {(part) => (
                  <p data-s-ziweiquestionanswer="">
                    {part.text}
                    <Show when={part.manual}>
                      <span data-s-ziweiquestionanswer="">{" · 本人标注"}</span>
                    </Show>
                  </p>
                )}
              </For>
              <p data-s-ziweiquestionanswer="" class="zq-note">
                {
                  "这些句子未进入本次事件及期限核对，原文保留；可在逐句用途中重新标注。"
                }
              </p>
            </section>
          </Show>
          <Show when={!result.value.isExplanationReview}>
            <ZiweiQuestionParts
              parts={result.value.backgroundParts}
              question={result.value.text}
              onSetRole={($event) => {
                emit("set-background-role", $event);
              }}
            />
          </Show>
          <Show when={!result.value.isExplanationReview}>
            <Group>
              <p data-s-ziweiquestionanswer="" class="zq-time">
                {"时间识别："}
                {result.value.timeframe}
                {"。"}
                <Show when={result.value.time.hasRelative}>
                  <Group>
                    {result.value.time.sources.some((s) => s.relativeMonths)
                      ? "相对年月"
                      : "相对年份"}
                    {"按参考日期 "}
                    {result.value.time.referenceDate || "未提供"}
                    {" 解释。"}
                  </Group>
                </Show>
              </p>
              <details data-s-ziweiquestionanswer="" class="zq-time-sources">
                <summary data-s-ziweiquestionanswer="">
                  {"时间信息来自哪里"}
                </summary>
                <For
                  each={result.value.time.sources.filter(
                    (s) => s.years.length || s.months.length || s.dates.length,
                  )}
                >
                  {(s) => (
                    <p data-s-ziweiquestionanswer="">
                      {s.label}
                      {"："}
                      {s.years.map((y) => y + "年").join("、")}
                      <Show when={s.months.length}>
                        <Group>
                          {" · "}
                          {s.months.map((m) => m + "月").join("、")}
                        </Group>
                      </Show>
                      <Show when={s.dates.length}>
                        <Group>
                          {" · "}
                          {s.dates
                            .map(
                              (d) =>
                                d.text +
                                (d.calendar === "solar"
                                  ? "（公历）"
                                  : "（农历待核）"),
                            )
                            .join("、")}
                        </Group>
                      </Show>
                    </p>
                  )}
                </For>
                <For each={result.value.time.sources}>
                  {(s) => (
                    <Group>
                      <For each={s.relativeMonths || []}>
                        {(m, i) => (
                          <p data-s-ziweiquestionanswer="">
                            {s.label}
                            {"：“"}
                            {m.term}
                            {"”按参考日 "}
                            {m.referenceDate}
                            {" 换算为"}
                            {m.resolvedAs}
                            {"（公历月份："}
                            {m.from}
                            {" 至 "}
                            {m.to}
                            {"）。原文另写的具体日数与截止边界仍分别核对。"}
                          </p>
                        )}
                      </For>
                    </Group>
                  )}
                </For>
                <p data-s-ziweiquestionanswer="">
                  {result.value.time.boundary}
                </p>
              </details>
            </Group>
          </Show>
          <ZiweiQuestionEventTimes
            rows={context.value.eventContexts}
            date={props.date}
            onSelectDate={($event) => {
              emit("select-date", $event);
            }}
          />
          <ZiweiQuestionEventTimes
            rows={context.value.studyStageContexts}
            date={props.date}
            stageMode={true}
            onSelectDate={($event) => {
              emit("select-date", $event);
            }}
          />
          <ZiweiQuestionEventTimes
            rows={context.value.moveStageContexts}
            date={props.date}
            stageMode={true}
            stageSubject="迁移"
            onSelectDate={($event) => {
              emit("select-date", $event);
            }}
          />
          <ZiweiQuestionEventTimes
            rows={context.value.homeStageContexts}
            date={props.date}
            stageMode={true}
            stageSubject="房产"
            onSelectDate={($event) => {
              emit("select-date", $event);
            }}
          />
          <For each={context.value.productStageGroups}>
            {(group) => (
              <ZiweiQuestionEventTimes
                rows={group.rows}
                date={props.date}
                stageMode={true}
                stageSubject={group.subject}
                onSelectDate={($event) => {
                  emit("select-date", $event);
                }}
              />
            )}
          </For>
          <Show
            when={
              result.value.needsEventDefinition &&
              !context.value.eventContexts.length &&
              !context.value.stageContexts.length &&
              result.value.requestedEvents.length === 1
            }
          >
            <ZiweiQuestionWindowNavigation
              navigation={context.value.navigation}
              label={result.value.requestedEvents[0].label}
              onSelectDate={($event) => {
                emit("select-date", $event);
              }}
            />
          </Show>
          <div
            data-s-ziweiquestionanswer=""
            aria-label="问题与当前盘面核对"
            class="zq-context"
          >
            <h5 data-s-ziweiquestionanswer="">{"正在看哪一份盘面"}</h5>
            <p data-s-ziweiquestionanswer="">
              {"当前主题："}
              {props.topicName}
              {"。"}
              {context.value.caption}
            </p>
            <Show when={context.value.window.sources?.length}>
              <details data-s-ziweiquestionanswer="">
                <summary data-s-ziweiquestionanswer="">
                  {"核对所写期限的公历范围"}
                </summary>
                <For each={context.value.window.sources}>
                  {(s) => (
                    <Group>
                      <p data-s-ziweiquestionanswer="">
                        {s.label}
                        {"："}
                      </p>
                      <ul data-s-ziweiquestionanswer="">
                        <For each={s.windows}>
                          {(w, i) => (
                            <li data-s-ziweiquestionanswer="">
                              {w.from || "起点未给出"}
                              {" 至 "}
                              {w.to || "终点未给出"}
                              <Show when={w.uncertainBoundary}>
                                <Group>
                                  {"；"}
                                  {w.uncertainBoundary}
                                  {" 是否包含当日待明确"}
                                </Group>
                              </Show>
                              <Show when={w.dateWordingNote}>
                                <small
                                  data-s-ziweiquestionanswer=""
                                  class={
                                    "zq-window-wording " + sx.zqWindowWording
                                  }
                                >
                                  {w.dateWordingNote}
                                </small>
                              </Show>
                            </li>
                          )}
                        </For>
                      </ul>
                    </Group>
                  )}
                </For>
                <p data-s-ziweiquestionanswer="">
                  {context.value.window.boundary}
                </p>
              </details>
            </Show>
            <Show when={context.value.unmatched.length}>
              <Group>
                <p data-s-ziweiquestionanswer="">
                  {"识别到的"}
                  {context.value.unmatched.map((e) => e.label).join("、")}
                  {"另有对应主题，可分别展开。"}
                </p>
                <div
                  data-s-ziweiquestionanswer=""
                  class={"zq-navigation " + sx.zqNavigation}
                >
                  <For each={context.value.suggestedTopics}>
                    {(t) => (
                      <button
                        data-s-ziweiquestionanswer=""
                        type="button"
                        onClick={() => {
                          emit("select-topic", t.id);
                        }}
                      >
                        {"查看"}
                        {t.name}
                      </button>
                    )}
                  </For>
                </div>
              </Group>
            </Show>
            <Show
              when={
                context.value.targets.length &&
                !context.value.stageContexts.length
              }
            >
              <div
                data-s-ziweiquestionanswer=""
                class={"zq-navigation " + sx.zqNavigation}
              >
                <For each={context.value.targets}>
                  {(t) => (
                    <div data-s-ziweiquestionanswer="">
                      <button
                        data-s-ziweiquestionanswer=""
                        type="button"
                        disabled={t.disabled || t.date === props.date}
                        onClick={() => {
                          emit("select-date", {
                            date: t.date,
                            scope:
                              t.kind === "date"
                                ? "daily"
                                : t.kind === "month"
                                  ? "monthly"
                                  : "yearly",
                          });
                        }}
                      >
                        {t.label}
                      </button>
                      <Show when={t.reason}>
                        <small data-s-ziweiquestionanswer="">{t.reason}</small>
                      </Show>
                    </div>
                  )}
                </For>
              </div>
            </Show>
            <Show
              when={
                context.value.targets.length &&
                !context.value.stageContexts.length
              }
            >
              <p data-s-ziweiquestionanswer="" class="zq-note">
                {
                  "年份入口沿用当前月日，闰日必要时改为2月28日；月份入口打开该月首日。这里只打开一日盘面，不代表完整观察期已浏览，也不把入口日期当作事件发生日。"
                }
              </p>
            </Show>
            <Show when={context.value.wideRange}>
              <p data-s-ziweiquestionanswer="" class="zq-note">
                {
                  "年份跨度较大，先列文字中的年份端点；可在上方运限日期逐年核对。"
                }
              </p>
            </Show>
          </div>
          <Show when={result.value.criterion && result.value.criterionActive}>
            <p data-s-ziweiquestionanswer="" class="zq-definition">
              {"你定义的发生标准："}
              {result.value.criterion}
            </p>
          </Show>
          <Show when={result.value.criterion && !result.value.criterionActive}>
            <p data-s-ziweiquestionanswer="" class="zq-note">
              {"当前任务不使用这份事件标准；仍可在上方编辑或清空。"}
            </p>
          </Show>
          <Show
            when={
              result.value.definitionReview.rows.length &&
              result.value.needsEventDefinition &&
              result.value.criterion
            }
          >
            <section
              data-s-ziweiquestionanswer=""
              aria-label="问题与发生标准核对"
              class="zq-context"
            >
              <h5 data-s-ziweiquestionanswer="">{"问题与发生标准核对"}</h5>
              <For each={result.value.definitionReview.rows}>
                {(r) => (
                  <div data-s-ziweiquestionanswer="">
                    <p data-s-ziweiquestionanswer="">
                      {r.label}
                      {"："}
                      {definitionStatus(r.status)}
                      <Show
                        when={
                          r.questionStages.length || r.criterionStages.length
                        }
                      >
                        <small data-s-ziweiquestionanswer="" class="zq-note">
                          <br data-s-ziweiquestionanswer="" />
                          {"所问阶段："}
                          {r.questionStages.join("、") || "未细分"}
                          {"；标准阶段："}
                          {r.criterionStages.join("、") || "未细分"}
                          {"。"}
                        </small>
                      </Show>
                      <Show when={r.reason}>
                        <small data-s-ziweiquestionanswer="" class="zq-note">
                          <br data-s-ziweiquestionanswer="" />
                          {r.reason}
                        </small>
                      </Show>
                    </p>
                    <ZiweiCriterionScope scope={r.criterionScope} />
                  </div>
                )}
              </For>
              <p data-s-ziweiquestionanswer="" class="zq-note">
                {result.value.definitionReview.boundary}
              </p>
            </section>
          </Show>
          <Show
            when={
              result.value.requestedEvents.length &&
              result.value.needsEventDefinition
            }
          >
            <div
              data-s-ziweiquestionanswer=""
              class={"zq-events " + sx.zqEvents}
            >
              <For each={result.value.requestedEvents}>
                {(e) => (
                  <article data-s-ziweiquestionanswer="">
                    <h5 data-s-ziweiquestionanswer="">{e.label}</h5>
                    <p data-s-ziweiquestionanswer="">{e.required}</p>
                    <small data-s-ziweiquestionanswer="">{e.separate}</small>
                  </article>
                )}
              </For>
            </div>
          </Show>
          <Show when={result.value.missing.length}>
            <ul data-s-ziweiquestionanswer="">
              <For each={result.value.missing}>
                {(m) => <li data-s-ziweiquestionanswer="">{m}</li>}
              </For>
            </ul>
          </Show>
          <Show when={result.value.asksExact}>
            <p data-s-ziweiquestionanswer="" class="zq-note">
              {
                "下方月段可用于核对不同时间层次的盘面，不会被当成已经确定的事件日期。"
              }
            </p>
          </Show>
          <Show when={result.value.years.some((y) => y < 1950 || y > 2099)}>
            <p data-s-ziweiquestionanswer="" class="zq-note">
              {"问题中的部分年份超出当前1950—2099年的排盘范围。"}
            </p>
          </Show>
        </section>
      </Show>
    </>
  );
}
