import { selectValue, makeEmitter } from "../state";
import { sx } from "./ZiweiQuestionParts.stylex";
import { For, Show } from "solid-js";

import "./ZiweiQuestionParts.css";
export default function ZiweiQuestionParts(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const label = (role) =>
    ({
      question: "待回答内容",
      occurred: "已发生背景",
      planned: "已安排背景",
      excluded: "本次不问",
    })[role] || "用途待明确";

  return (
    <>
      <Show when={props.parts?.length}>
        <details
          data-s-ziweiquestionparts=""
          aria-label="核对背景与待回答内容"
          class={"zqp " + sx.zqp}
        >
          <summary data-s-ziweiquestionparts="">{"核对每句话的用途"}</summary>
          <p data-s-ziweiquestionparts="">
            {
              "如句子用途识别不符，可逐句标注。标注只在本页使用，未经独立核实，不计作命盘预测所得；已安排不等于已发生，本次不问的内容不作为背景或待回答结果。"
            }
          </p>
          <For each={props.parts}>
            {(part, i) => (
              <article data-s-ziweiquestionparts="">
                <h5 data-s-ziweiquestionparts="">
                  {"第"}
                  {i() + 1}
                  {"句 · "}
                  {label(part.role)}
                  <Show when={part.manual}>
                    <span data-s-ziweiquestionparts="">{"（本人标注）"}</span>
                  </Show>
                </h5>
                <p
                  data-s-ziweiquestionparts=""
                  class={"zqp-quote " + sx.zqpQuote}
                >
                  {part.text}
                </p>
                <p data-s-ziweiquestionparts="">{part.reason}</p>
                <Show
                  when={
                    part.eventIds.length || part.automaticRole === "excluded"
                  }
                  fallback={
                    <p data-s-ziweiquestionparts="">
                      {
                        "本句未单独识别事件，保留原文字；可在上方问题中补充具体内容。"
                      }
                    </p>
                  }
                >
                  <label data-s-ziweiquestionparts="">
                    {"第"}
                    {i() + 1}
                    {"句的用途"}
                    <select
                      data-s-ziweiquestionparts=""
                      ref={selectValue(() =>
                        part.manual ? part.role : "auto",
                      )}
                      onChange={($event) => {
                        emit("set-role", {
                          question: props.question,
                          id: part.id,
                          text: part.text,
                          role: $event.target.value,
                        });
                      }}
                    >
                      <option data-s-ziweiquestionparts="" value="auto">
                        {"按原文自动识别"}
                      </option>
                      <option data-s-ziweiquestionparts="" value="question">
                        {"作为待回答内容"}
                      </option>
                      <option
                        data-s-ziweiquestionparts=""
                        value="occurred"
                        disabled={!part.eventIds.length}
                      >
                        {"作为已发生背景（本人标注）"}
                      </option>
                      <option
                        data-s-ziweiquestionparts=""
                        value="planned"
                        disabled={!part.eventIds.length}
                      >
                        {"作为已安排背景（本人标注）"}
                      </option>
                      <option data-s-ziweiquestionparts="" value="excluded">
                        {"作为本次不问的内容（本人标注）"}
                      </option>
                    </select>
                  </label>
                </Show>
                <Show when={part.warning}>
                  <p data-s-ziweiquestionparts="">{part.warning}</p>
                </Show>
              </article>
            )}
          </For>
        </details>
      </Show>
    </>
  );
}
