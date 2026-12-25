import { sx } from "./ZiweiQuestionEventTimes.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import { makeEmitter } from "../state";
import ZiweiQuestionWindowNavigation from "./ZiweiQuestionWindowNavigation.tsx";
import ZiweiCriterionScope from "./ZiweiCriterionScope.tsx";
import "./ZiweiQuestionEventTimes.css";
export default function ZiweiQuestionEventTimes(incoming: any = {}) {
  const props = merge({ stageMode: false, stageSubject: "学业" }, incoming);
  const emit = makeEmitter(props);

  return (
    <>
      <Show when={props.rows?.length}>
        <section
          data-s-ziweiquestioneventtimes=""
          aria-label={
            props.stageMode
              ? props.stageSubject + "各阶段的独立期限"
              : "各事件的独立期限"
          }
          class={"zq-event-times " + sx.zqEventTimes}
        >
          <h5 data-s-ziweiquestioneventtimes="">
            {props.stageMode
              ? props.stageSubject + "每个阶段，分别核对期限"
              : "每件事，分别核对期限"}
          </h5>
          <For each={props.rows}>
            {(r) => (
              <article
                data-s-ziweiquestioneventtimes=""
                aria-label={r.label + "的期限"}
              >
                <h6 data-s-ziweiquestioneventtimes="">{r.label}</h6>
                <p data-s-ziweiquestioneventtimes="">
                  {r.status === "held" ? "本项条件仍待核。" : ""}
                  {r.context.caption}
                </p>
                <Show
                  when={
                    props.stageMode &&
                    r.timeBindingStatus === "bound" &&
                    r.definition?.status !== "corresponding"
                  }
                >
                  <p data-s-ziweiquestioneventtimes="">
                    {"所列日期本身可核对，完成标准仍需明确。"}
                  </p>
                </Show>
                <Show when={r.reasons.length}>
                  <ul data-s-ziweiquestioneventtimes="">
                    <For each={r.reasons}>
                      {(s) => <li data-s-ziweiquestioneventtimes="">{s}</li>}
                    </For>
                  </ul>
                </Show>
                <ZiweiCriterionScope scope={r.definition?.criterionScope} />
                <div
                  data-s-ziweiquestioneventtimes=""
                  class={"zq-time-actions " + sx.zqTimeActions}
                >
                  <For each={r.context.targets}>
                    {(t) => (
                      <button
                        data-s-ziweiquestioneventtimes=""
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
                        {r.label}
                        {" · "}
                        {t.label}
                      </button>
                    )}
                  </For>
                </div>
                <ZiweiQuestionWindowNavigation
                  navigation={r.context.navigation}
                  label={r.label}
                  onSelectDate={($event) => {
                    emit("select-date", $event);
                  }}
                />
                <details data-s-ziweiquestioneventtimes="">
                  <summary data-s-ziweiquestioneventtimes="">
                    {"这项期限来自哪段文字"}
                  </summary>
                  <p data-s-ziweiquestioneventtimes="">
                    {"问题："}
                    {r.questionClauses.join("；") || "尚无明确对应分句"}
                  </p>
                  <p data-s-ziweiquestioneventtimes="">
                    {"发生标准："}
                    {r.criterionClauses.join("；") || "尚无明确对应分句"}
                  </p>
                  <For each={r.context.window.sources || []}>
                    {(s) => (
                      <Group>
                        <p data-s-ziweiquestioneventtimes="">{s.label}</p>
                        <ul data-s-ziweiquestioneventtimes="">
                          <For each={s.windows}>
                            {(w, i) => (
                              <li data-s-ziweiquestioneventtimes="">
                                {w.from || "起点未给出"}
                                {" 至 "}
                                {w.to || "终点未给出"}
                                <Show when={w.uncertainBoundary}>
                                  <Group>{"；边界日是否包含待明确"}</Group>
                                </Show>
                                <Show when={w.dateWordingNote}>
                                  <small
                                    data-s-ziweiquestioneventtimes=""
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
                  <p data-s-ziweiquestioneventtimes="">{r.boundary}</p>
                </details>
              </article>
            )}
          </For>
          <p data-s-ziweiquestioneventtimes="">
            {
              "月份入口只打开月初一日，各项的结果与实际发生时间仍分别保留未决；不以另一事件或阶段的期限补齐本项。"
            }
          </p>
        </section>
      </Show>
    </>
  );
}
