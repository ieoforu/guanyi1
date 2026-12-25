import { sx } from "./ZiweiQuestionWindowNavigation.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { makeEmitter } from "../state";

import "./ZiweiQuestionWindowNavigation.css";
export default function ZiweiQuestionWindowNavigation(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <Show when={props.navigation}>
        <details
          data-s-ziweiquestionwindownavigation=""
          class={"zq-window-nav " + sx.zqWindowNav}
        >
          <summary data-s-ziweiquestionwindownavigation="">
            {"在此事件期限内前后浏览"}
          </summary>
          <Show
            when={props.navigation.status === "ready"}
            fallback={
              <p data-s-ziweiquestionwindownavigation="">
                {props.navigation.reason}
              </p>
            }
          >
            <Group>
              <For each={props.navigation.ranges}>
                {(w, i) => (
                  <p data-s-ziweiquestionwindownavigation="">
                    {"范围"}
                    {i() + 1}
                    {"可浏览交集："}
                    {w.from}
                    {" 至 "}
                    {w.to}
                    <Show when={w.limitedStart || w.limitedEnd}>
                      <Group>
                        {
                          "；已按出生日期及1950—2099排盘范围限制，不补写原期限。"
                        }
                      </Group>
                    </Show>
                  </p>
                )}
              </For>
              <div
                data-s-ziweiquestionwindownavigation=""
                class={"zq-window-actions " + sx.zqWindowActions}
              >
                <For each={props.navigation.actions}>
                  {(t) => (
                    <div data-s-ziweiquestionwindownavigation="">
                      <button
                        data-s-ziweiquestionwindownavigation=""
                        type="button"
                        disabled={t.disabled}
                        onClick={() => {
                          emit("select-date", {
                            date: t.date,
                            scope: t.id.includes("month") ? "monthly" : "daily",
                          });
                        }}
                      >
                        {props.label}
                        {" · "}
                        {t.label}
                        {t.date ? " · " + t.date : ""}
                      </button>
                      <Show
                        when={t.reason}
                        fallback={
                          <Show when={t.clamped}>
                            <small data-s-ziweiquestionwindownavigation="">
                              {"该月没有同一日，打开月末。"}
                            </small>
                          </Show>
                        }
                      >
                        <small data-s-ziweiquestionwindownavigation="">
                          {t.reason}
                        </small>
                      </Show>
                    </div>
                  )}
                </For>
              </div>
              <p data-s-ziweiquestionwindownavigation="">
                {props.navigation.boundary}
              </p>
            </Group>
          </Show>
        </details>
      </Show>
    </>
  );
}
