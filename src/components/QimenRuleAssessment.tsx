import type { RuleAssessment } from "./qimenReportTypes";
import { sx } from "./QimenRuleAssessment.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { debtLocationLines } from "../qimenDebtLocationScope.js";
import "./QimenRuleAssessment.css";

export default function QimenRuleAssessment(props: {
  assessment?: RuleAssessment;
}) {
  return (
    <>
      <Show when={props.assessment}>
        <details
          data-s-qimenruleassessment=""
          class={["qm-rule-assessment", sx.qmRuleAssessment]}
        >
          <summary data-s-qimenruleassessment="">
            {props.assessment.issued
              ? "本条待验证倾向的适用条件"
              : "为什么暂不给事件倾向"}
          </summary>
          <Show when={props.assessment.forecast}>
            <Group>
              <h4 data-s-qimenruleassessment="">
                {props.assessment.forecast.direction}
                {" · 尚未验证"}
              </h4>
              <Show when={props.assessment.forecast.eventDefinition}>
                <p data-s-qimenruleassessment="">
                  {"本条核对目标："}
                  {props.assessment.forecast.eventDefinition}
                </p>
              </Show>
              <p data-s-qimenruleassessment="">
                {props.assessment.forecast.registeredAsPrediction
                  ? "按前瞻观察声明保存为待验证预测；真实事前时间及结果未知仍须独立核实。"
                  : "本条为研习或测试中的规则倾向，不计作真实前瞻预测。"}
              </p>
              <For each={props.assessment.forecast.assumptions}>
                {(s) => <p data-s-qimenruleassessment="">{s}</p>}
              </For>
              <For each={props.assessment.forecast.sourceRefs}>
                {(s) => (
                  <small data-s-qimenruleassessment="">
                    {s.sourceId}
                    {" · "}
                    {s.id}
                    {" · 正文"}
                    {s.printedPages.join("、")}
                    {"页 / PDF"}
                    {s.pdfPages.join("、")}
                    {"页"}
                  </small>
                )}
              </For>
            </Group>
          </Show>
          <Show when={props.assessment.forecast?.interpretationNote}>
            <p data-s-qimenruleassessment="">
              {props.assessment.forecast.interpretationNote}
            </p>
          </Show>
          <For each={props.assessment.gates}>
            {(g) => <p data-s-qimenruleassessment="">{g.reason}</p>}
          </For>
          <Show when={props.assessment.locationScope}>
            <section data-s-qimenruleassessment="">
              <For each={debtLocationLines(props.assessment.locationScope)}>
                {(line, i) => <p data-s-qimenruleassessment="">{line}</p>}
              </For>
            </section>
          </Show>
          <p data-s-qimenruleassessment="">{props.assessment.boundary}</p>
          <small data-s-qimenruleassessment="">
            {props.assessment.version}
          </small>
        </details>
      </Show>
    </>
  );
}
