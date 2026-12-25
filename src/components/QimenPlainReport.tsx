import type { buildPlainQimenAnswer } from "../qimenPlainAnswer.js";
import type { reviewQimenInputTime } from "../qimenInputTimeReview.js";
import { sx } from "./QimenPlainReport.stylex";
import { For, Show } from "solid-js";

import QimenJobPlainReview from "./QimenJobPlainReview.tsx";
import "./QimenPlainReport.css";

interface PlainReportProps {
  report: {
    inputTimeReview?: ReturnType<typeof reviewQimenInputTime>;
    questions: {
      index: number;
      question: string;
      successCriterion?: string;
      criterionSource?: string;
      plainAnswer?: ReturnType<typeof buildPlainQimenAnswer>;
    }[];
  };
  onExport?: () => void;
}
export default function QimenPlainReport(props: PlainReportProps) {
  return (
    <>
      <Show when={props.report.questions.some((q) => q.plainAnswer)}>
        <section
          data-s-qimenplainreport=""
          aria-label="逐项白话解读"
          class={["qm-plain-report", sx.qmPlainReport]}
        >
          <header data-s-qimenplainreport="">
            <span data-s-qimenplainreport="" class="origin-eyebrow">
              {"先回答你问的事"}
            </span>
            <h2 data-s-qimenplainreport="">{"逐项解读。"}</h2>
            <button
              data-s-qimenplainreport=""
              type="button"
              class="origin-link"
              onClick={() => {
                props.onExport?.();
              }}
            >
              {"导出报告 ↗"}
            </button>
          </header>
          <p
            data-s-qimenplainreport=""
            class={["qm-plain-status", sx.qmPlainStatus]}
          >
            {"当前为校准中的版本，预测准确率尚未验证。"}
          </p>
          <Show when={props.report.inputTimeReview?.issues.length}>
            <aside
              data-s-qimenplainreport=""
              aria-label="起局精度待核"
              class={["qm-plain-actions", sx.qmPlainActions]}
            >
              <p data-s-qimenplainreport="">
                {props.report.inputTimeReview.summary}
              </p>
              <p data-s-qimenplainreport="">
                {"本页暂按"}
                {props.report.inputTimeReview.nominalInput.replace("T", " ")}
                {"计算；不能视为唯一确定盘。"}
              </p>
              <For each={props.report.inputTimeReview.events}>
                {(e) => (
                  <p data-s-qimenplainreport="">
                    {e.name}
                    {"交节："}
                    {e.at}
                  </p>
                )}
              </For>
            </aside>
          </Show>
          <For each={props.report.questions.filter((q) => q.plainAnswer)}>
            {(q) => (
              <article
                data-s-qimenplainreport=""
                class={["qm-plain-answer", sx.qmPlainAnswer]}
              >
                <span data-s-qimenplainreport="" class="origin-eyebrow">
                  {"问题 "}
                  {q.index}
                </span>
                <h3 data-s-qimenplainreport="">{q.question}</h3>
                <Show when={q.successCriterion}>
                  <p data-s-qimenplainreport="" class="qm-criterion">
                    {"本题成功标准："}
                    {q.successCriterion}
                    <small data-s-qimenplainreport="">
                      {"（"}
                      {q.criterionSource === "question"
                        ? "单独填写"
                        : "沿用共用标准"}
                      {"）"}
                    </small>
                  </p>
                </Show>
                <p data-s-qimenplainreport="" class="qm-plain-conclusion">
                  {q.plainAnswer.answer}
                </p>
                <p data-s-qimenplainreport="">{q.plainAnswer.explanation}</p>
                <Show when={q.plainAnswer.observations.length}>
                  <div data-s-qimenplainreport="">
                    <h4 data-s-qimenplainreport="">{"为什么这样说"}</h4>
                    <Show when={q.plainAnswer.evidenceGuide}>
                      <p data-s-qimenplainreport="">
                        {q.plainAnswer.evidenceGuide}
                      </p>
                    </Show>
                    <For each={q.plainAnswer.observations}>
                      {(o) => (
                        <section data-s-qimenplainreport="">
                          <h5 data-s-qimenplainreport="">{o.title}</h5>
                          <p data-s-qimenplainreport="">{o.text}</p>
                        </section>
                      )}
                    </For>
                  </div>
                </Show>
                <QimenJobPlainReview review={q.plainAnswer.jobReview} />
                <div data-s-qimenplainreport="">
                  <h4 data-s-qimenplainreport="">{"还不能确定的地方"}</h4>
                  <For each={q.plainAnswer.missing}>
                    {(text) => <p data-s-qimenplainreport="">{text}</p>}
                  </For>
                </div>
                <Show when={q.plainAnswer.timing}>
                  <p data-s-qimenplainreport="">{q.plainAnswer.timing}</p>
                </Show>
                <div
                  data-s-qimenplainreport=""
                  class={["qm-plain-actions", sx.qmPlainActions]}
                >
                  <h4 data-s-qimenplainreport="">{"现在可以做什么"}</h4>
                  <ul data-s-qimenplainreport="">
                    <For each={q.plainAnswer.nextSteps}>
                      {(text) => <li data-s-qimenplainreport="">{text}</li>}
                    </For>
                  </ul>
                  <small data-s-qimenplainreport="">
                    {q.plainAnswer.actionBoundary}
                  </small>
                </div>
              </article>
            )}
          </For>
        </section>
      </Show>
    </>
  );
}
