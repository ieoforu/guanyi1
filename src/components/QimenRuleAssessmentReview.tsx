import { sx } from "./QimenRuleAssessmentReview.stylex";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewRuleAssessments } from "../qimenRuleAssessmentReview.js";
import { COMPARISON_LABELS } from "../qimenReadingComparison.js";
import "./QimenRuleAssessmentReview.css";
export default function QimenRuleAssessmentReview(incoming: any = {}) {
  const props = incoming;
  const review = derived(() =>
    props.record ? reviewRuleAssessments(props.record) : null,
  );

  return (
    <>
      <Show when={review.value?.answers.length}>
        <details
          data-s-qimenruleassessmentreview=""
          class={"qm-rule-review " + sx.qmRuleReview}
        >
          <summary data-s-qimenruleassessmentreview="">
            {"原报告倾向与逐题实际结果核对"}
          </summary>
          <For each={review.value.answers}>
            {(a) => (
              <section data-s-qimenruleassessmentreview="">
                <h4 data-s-qimenruleassessmentreview="">
                  {a.index}
                  {". "}
                  {a.question}
                </h4>
                <Show
                  when={
                    props.record.report.questions[a.index - 1]?.successCriterion
                  }
                >
                  <p data-s-qimenruleassessmentreview="">
                    {"本题成功标准："}
                    {
                      props.record.report.questions[a.index - 1]
                        .successCriterion
                    }
                  </p>
                </Show>
                <p data-s-qimenruleassessmentreview="">
                  {"原报告待验证判断："}
                  {a.prediction}
                  {"；实际记录："}
                  {a.actual}
                  {"。"}
                  <br data-s-qimenruleassessmentreview="" />
                  {COMPARISON_LABELS[a.comparison]}
                </p>
                <Show when={a.occurredOn}>
                  <p data-s-qimenruleassessmentreview="">
                    {"记录的发生日期："}
                    {a.occurredOn}
                    {"；原报告没有预测应期。"}
                  </p>
                </Show>
                <Show when={a.evidence}>
                  <p data-s-qimenruleassessmentreview="">
                    {"凭证说明："}
                    {a.evidence}
                  </p>
                </Show>
                <For each={a.gates}>
                  {(g) => <p data-s-qimenruleassessmentreview="">{g}</p>}
                </For>
              </section>
            )}
          </For>
          <p data-s-qimenruleassessmentreview="">{review.value.boundary}</p>
          <small data-s-qimenruleassessmentreview="">
            {review.value.version}
          </small>
        </details>
      </Show>
    </>
  );
}
