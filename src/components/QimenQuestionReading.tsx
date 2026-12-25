import type { explainQimenQuestion } from "../qimenCaseReading.js";
import type {
  Timing,
  Compound,
  CaseReading,
  RuleAssessment,
} from "./qimenReportTypes";
import { sx } from "./QimenQuestionReading.stylex";
import { For, Show } from "solid-js";
import QimenTimingScale from "./QimenTimingScale.tsx";
import QimenCompoundStudy from "./QimenCompoundStudy.tsx";
import QimenJobSynthesis from "./QimenJobSynthesis.tsx";
import QimenRoleVoidTiming from "./QimenRoleVoidTiming.tsx";
import QimenDebtIntegration from "./QimenDebtIntegration.tsx";
import QimenPartnerSynthesis from "./QimenPartnerSynthesis.tsx";
import QimenInstrumentTiming from "./QimenInstrumentTiming.tsx";
import QimenStarDoorTiming from "./QimenStarDoorTiming.tsx";
import QimenRuleAssessment from "./QimenRuleAssessment.tsx";
import { partnerTargetLabel } from "../qimenPartnerQuestion.js";
import "./QimenQuestionReading.css";

interface QuestionReadingProps {
  reading: Pick<ReturnType<typeof explainQimenQuestion>, "questionScope"> &
    Pick<CaseReading, "synthesis" | "debt" | "partner"> & {
      compounds: Compound[];
      evidence: {
        title: string;
        polarity: string;
        facts: string[];
        meaning: string;
        source: { id: string; printedPage: number; pdfPage: number };
      }[];
      missing: string[];
      timing?: Partial<
        Pick<
          Timing,
          "scale" | "roleVoid" | "instrumentTiming" | "starDoorTiming"
        >
      > & { summary: string; scopeWarning?: string };
    };
  assessment?: RuleAssessment;
}
export default function QimenQuestionReading(props: QuestionReadingProps) {
  const names = {
    support: "教材支持条件",
    constraint: "教材制约条件",
    distribution: "双方利益关系",
    context: "尚需前提的位置关系",
    speed: "局部快慢信息",
  };

  return (
    <>
      <Show when={props.reading}>
        <details
          data-s-qimenquestionreading=""
          class={["qm-question-reading", sx.qmQuestionReading]}
        >
          <summary data-s-qimenquestionreading="">
            {"本题依据、相反信息与未齐条件"}
          </summary>
          <Show when={props.reading.questionScope}>
            <p data-s-qimenquestionreading="">
              {"本题所问对象或目标："}
              {partnerTargetLabel(props.reading.questionScope)}
              {"。识别依据是本题原文，不把其他人的收益改作我方收益。"}
            </p>
          </Show>
          <For each={props.reading.evidence}>
            {(e) => (
              <article data-s-qimenquestionreading="">
                <small data-s-qimenquestionreading="">
                  {names[e.polarity]}
                </small>
                <h4 data-s-qimenquestionreading="">{e.title}</h4>
                <p data-s-qimenquestionreading="">{e.facts.join("；")}</p>
                <p data-s-qimenquestionreading="">{e.meaning}</p>
                <small data-s-qimenquestionreading="">
                  {e.source.id}
                  {" · 正文"}
                  {e.source.printedPage}
                  {"页 / PDF"}
                  {e.source.pdfPage}
                  {"页"}
                </small>
              </article>
            )}
          </For>
          <Show when={props.reading.timing}>
            <div data-s-qimenquestionreading="" class="qm-question-timing">
              <h4 data-s-qimenquestionreading="">{"本题的应期条件"}</h4>
              <p data-s-qimenquestionreading="">
                {props.reading.timing.summary}
              </p>
              <Show when={props.reading.timing.scopeWarning}>
                <p data-s-qimenquestionreading="">
                  {props.reading.timing.scopeWarning}
                  {" 未将分类角色的方向当作本题已适用的单位依据。"}
                </p>
              </Show>
              <p data-s-qimenquestionreading="">
                {"尚未选定取法或应期单位，未生成日期。"}
              </p>
              <QimenTimingScale scale={props.reading.timing.scale} />
              <QimenRoleVoidTiming roleVoid={props.reading.timing.roleVoid} />
              <QimenInstrumentTiming
                instrumentTiming={props.reading.timing.instrumentTiming}
              />
              <QimenStarDoorTiming
                starDoor={props.reading.timing.starDoorTiming}
              />
            </div>
          </Show>
          <QimenCompoundStudy compounds={props.reading.compounds} />
          <QimenJobSynthesis synthesis={props.reading.synthesis} />
          <QimenDebtIntegration debt={props.reading.debt} />
          <QimenPartnerSynthesis partner={props.reading.partner} />
          <QimenRuleAssessment assessment={props.assessment} />
          <h4 data-s-qimenquestionreading="">
            {props.assessment?.issued
              ? "仍需核验的范围"
              : "为什么还不能形成结论"}
          </h4>
          <ul data-s-qimenquestionreading="">
            <For each={props.reading.missing}>
              {(x) => <li data-s-qimenquestionreading="">{x}</li>}
            </For>
          </ul>
        </details>
      </Show>
    </>
  );
}
