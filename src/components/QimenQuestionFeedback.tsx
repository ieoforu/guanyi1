import { selectValue } from "../state";
import { sx } from "./QimenQuestionFeedback.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import {
  QUESTION_RESULT_OUTCOMES,
  changeQuestionOutcome,
} from "../qimenQuestionResults.js";
import "./QimenQuestionFeedback.css";
export default function QimenQuestionFeedback(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <Show when={props.results}>
        <details
          data-s-qimenquestionfeedback=""
          class={"qm-question-feedback " + sx.qmQuestionFeedback}
        >
          <summary data-s-qimenquestionfeedback="">
            {"逐题记录实际结果"}
          </summary>
          <p data-s-qimenquestionfeedback="">
            {
              "每个问题分别核实。下面记录的是你提供的实际结果，不会自动认定为预测命中；填写凭证说明也不等于已经完成独立核查。"
            }
          </p>
          <For each={props.results.answers}>
            {(a) => (
              <article data-s-qimenquestionfeedback="">
                <h4 data-s-qimenquestionfeedback="">
                  {a.index}
                  {". "}
                  {a.question}
                </h4>
                <Show when={props.questions?.[a.index - 1]?.successCriterion}>
                  <p data-s-qimenquestionfeedback="">
                    {"本题成功标准："}
                    {props.questions[a.index - 1].successCriterion}
                  </p>
                </Show>
                <label data-s-qimenquestionfeedback="">
                  {"本题实际结果"}
                  <select
                    data-s-qimenquestionfeedback=""
                    ref={selectValue(() => a.outcome)}
                    onChange={($event) => {
                      changeQuestionOutcome(a, $event.target.value);
                    }}
                  >
                    <For each={QUESTION_RESULT_OUTCOMES}>
                      {(o) => (
                        <option data-s-qimenquestionfeedback="">{o}</option>
                      )}
                    </For>
                  </select>
                </label>
                <Show when={a.outcome !== "未记录"}>
                  <Group>
                    <label data-s-qimenquestionfeedback="">
                      {"核实日期"}
                      <input
                        data-s-qimenquestionfeedback=""
                        value={a.observedOn}
                        type="date"
                        onInput={($event) => {
                          a.observedOn = $event.currentTarget.value;
                        }}
                      />
                    </label>
                    <Show when={["达成", "部分达成"].includes(a.outcome)}>
                      <label data-s-qimenquestionfeedback="">
                        {"实际发生日期"}
                        <input
                          data-s-qimenquestionfeedback=""
                          value={a.occurredOn}
                          type="date"
                          onInput={($event) => {
                            a.occurredOn = $event.currentTarget.value;
                          }}
                        />
                      </label>
                    </Show>
                    <label data-s-qimenquestionfeedback="">
                      {"本题时间结果"}
                      <select
                        data-s-qimenquestionfeedback=""
                        ref={selectValue(() => a.timing)}
                        onChange={($event) => {
                          a.timing = $event.currentTarget.value;
                        }}
                      >
                        <option data-s-qimenquestionfeedback="">
                          {"未核实"}
                        </option>
                        <Show
                          when={["达成", "部分达成"].includes(a.outcome)}
                          fallback={
                            <option data-s-qimenquestionfeedback="">
                              {"尚未发生"}
                            </option>
                          }
                        >
                          <Group>
                            <option data-s-qimenquestionfeedback="">
                              {"期限内"}
                            </option>
                            <option data-s-qimenquestionfeedback="">
                              {"超过期限"}
                            </option>
                          </Group>
                        </Show>
                      </select>
                    </label>
                    <label data-s-qimenquestionfeedback="">
                      {"本题凭证或核实说明"}
                      <textarea
                        data-s-qimenquestionfeedback=""
                        value={a.evidence}
                        maxlength="5000"
                        rows="3"
                        placeholder="例如：收到正式书面通知的日期及通知内容摘要；无法核实时说明原因。"
                        onInput={($event) => {
                          a.evidence = $event.currentTarget.value;
                        }}
                      />
                    </label>
                  </Group>
                </Show>
              </article>
            )}
          </For>
        </details>
      </Show>
    </>
  );
}
