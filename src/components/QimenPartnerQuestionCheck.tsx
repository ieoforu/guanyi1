import { sx } from "./QimenPartnerQuestionCheck.stylex";
import { For, Show } from "solid-js";
import { derived } from "../state";
import {
  analysePartnerQuestion,
  partnerTargetLabel,
} from "../qimenPartnerQuestion.js";
import { questionAspects } from "../data/qimenProtocols.js";
import "./QimenPartnerQuestionCheck.css";
export default function QimenPartnerQuestionCheck(incoming: any = {}) {
  const props = incoming;
  const rows = derived(() =>
    props.questions.slice(0, 8).map((question, i) => ({
      index: i + 1,
      question,
      scope: analysePartnerQuestion(question),
      time: questionAspects(question).includes("时间"),
    })),
  );

  return (
    <>
      <Show when={rows.value.length}>
        <details
          data-s-qimenpartnerquestioncheck=""
          class={"qm-partner-question-check " + sx.qmPartnerQuestionCheck}
        >
          <summary data-s-qimenpartnerquestioncheck="">
            {"核对提问对象与当前判断范围"}
            <Show when={rows.value.some((r) => r.scope.issues.length)}>
              <span data-s-qimenpartnerquestioncheck="">
                {" · 有"}
                {rows.value.filter((r) => r.scope.issues.length).length}
                {"题涉及未核环节"}
              </span>
            </Show>
          </summary>
          <p data-s-qimenpartnerquestioncheck="">
            {
              "以下按本题文字识别，不改写原题。若人物或目标识别不对，请先把原题写明确。当前合伙模块能核对部分利害与收益线索，尚不能完整判断最终盈利。"
            }
          </p>
          <For each={rows.value}>
            {(r) => (
              <section data-s-qimenpartnerquestioncheck="">
                <h4 data-s-qimenpartnerquestioncheck="">
                  {r.index}
                  {". "}
                  {r.question}
                </h4>
                <Show when={!r.time || r.scope.issues.length}>
                  <p data-s-qimenpartnerquestioncheck="">
                    {"所问对象或目标："}
                    {partnerTargetLabel(r.scope)}
                  </p>
                </Show>
                <Show when={r.time}>
                  <p data-s-qimenpartnerquestioncheck="">
                    {"具体时间的判断方法尚未核定。"}
                  </p>
                </Show>
                <For each={r.scope.issues}>
                  {(i) => <p data-s-qimenpartnerquestioncheck="">{i.plain}</p>}
                </For>
                <Show when={!r.scope.issues.length && !r.time}>
                  <p data-s-qimenpartnerquestioncheck="">
                    {
                      "可核对本题的部分传统线索；这不表示已能给出最终结果或已验证准确率。"
                    }
                  </p>
                </Show>
              </section>
            )}
          </For>
        </details>
      </Show>
    </>
  );
}
