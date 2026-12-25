import type { SavedRecord } from "./qimenReportTypes";
import { sx } from "./QimenIndependentReadings.stylex";
import { For, Show } from "solid-js";
import QimenReadingComparison from "./QimenReadingComparison.tsx";
import "./QimenIndependentReadings.css";

export default function QimenIndependentReadings(props: {
  record: SavedRecord;
}) {
  return (
    <>
      <Show when={props.record?.readings?.length}>
        <details
          data-s-qimenindependentreadings=""
          class={["qm-independent", sx.qmIndependent]}
        >
          <summary data-s-qimenindependentreadings="">
            {"已封存的独立解读 · "}
            {props.record.readings.length}
            {"条"}
          </summary>
          <p data-s-qimenindependentreadings="">
            {
              "以下是解读人提交的判断，原报告未改写。本地摘要不证明真实提交时间、结果未知或人员独立性，不能自行构成命中率。"
            }
          </p>
          <For each={props.record.readings}>
            {(r) => (
              <article data-s-qimenindependentreadings="">
                <h4 data-s-qimenindependentreadings="">
                  {r.reader}
                  {" · "}
                  {r.id}
                </h4>
                <p data-s-qimenindependentreadings="">
                  {"方法："}
                  {r.method}
                  <br data-s-qimenindependentreadings="" />
                  {"自报撰写时间："}
                  {r.writtenAt}
                  <br data-s-qimenindependentreadings="" />
                  {"本地导入时间："}
                  {r.importedAt}
                </p>
                <p data-s-qimenindependentreadings="">
                  {r.resultUnknown
                    ? "声明撰写时结果未知"
                    : "声明已知结果，不作为未知结果验证"}
                  {" · "}
                  {r.afterFeedback ? "导入前已有回访" : "导入时尚无回访"}
                  {" · "}
                  {props.record.report.caseInfo.purpose}
                </p>
                <For each={r.answers}>
                  {(a) => (
                    <section data-s-qimenindependentreadings="">
                      <h4 data-s-qimenindependentreadings="">
                        {a.index}
                        {". "}
                        {a.question}
                      </h4>
                      <Show
                        when={
                          props.record.report.questions[a.index - 1]
                            ?.successCriterion
                        }
                      >
                        <p data-s-qimenindependentreadings="">
                          {"本题成功标准："}
                          {
                            props.record.report.questions[a.index - 1]
                              .successCriterion
                          }
                        </p>
                      </Show>
                      <p data-s-qimenindependentreadings="">
                        {"独立判断："}
                        {a.outcome}
                        {"。"}
                        {a.reason}
                      </p>
                      <p data-s-qimenindependentreadings="">
                        {"依据："}
                        {a.sources.join("、") || "未引用，不作明确判断"}
                      </p>
                      <p data-s-qimenindependentreadings="">
                        {"应期："}
                        {a.timing.status}
                        {a.timing.status === "给出窗口"
                          ? " · " + a.timing.from + "至" + a.timing.to
                          : ""}
                        {"。"}
                        {a.timing.reason}
                      </p>
                      <p data-s-qimenindependentreadings="">
                        {"现实信息基线："}
                        {a.baseline.outcome}
                        {"。"}
                        {a.baseline.reason}
                      </p>
                      <p data-s-qimenindependentreadings="">
                        {"行动改变："}
                        {a.actionChange.status}
                        {"。"}
                        {a.actionChange.note}
                      </p>
                    </section>
                  )}
                </For>
              </article>
            )}
          </For>
          <QimenReadingComparison record={props.record} />
        </details>
      </Show>
    </>
  );
}
