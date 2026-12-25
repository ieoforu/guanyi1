import type { QuestionResults } from "./QimenQuestionFeedback";
import { feedbackDraft } from "../qimenQuestionResults.js";

type Answer = QuestionResults["answers"][number];
interface StoredFeedback {
  actual?: string;
  result?: string;
  actualDate?: string;
  timing?: string;
  questionResults?: QuestionResults;
}

export function hasQimenFeedback(record: { feedback?: StoredFeedback }) {
  const feedback = record.feedback;
  const answers = feedback?.questionResults?.answers;
  if (typeof feedback?.actual === "string" && feedback.actual.trim())
    return true;
  return (
    Array.isArray(answers) &&
    answers.some(
      (answer) =>
        answer?.outcome !== "未记录" &&
        typeof answer?.evidence === "string" &&
        answer.evidence.trim(),
    )
  );
}

interface ReviewReport {
  life?: unknown;
  questions: { index: number; question: string }[];
}
export function isLifeReview(report: ReviewReport) {
  return Boolean(report.life) && report.questions.length === 1;
}

// Only adapt the editable copy. Older summaries might not distinguish a late
// success from an outright failure, so don't invent an outcome or event date.
export function reviewDraft(record: {
  feedback?: StoredFeedback;
  report: ReviewReport;
}) {
  const draft = feedbackDraft(record);
  const answers: Answer[] = draft.questionResults.answers;
  if (
    isLifeReview(record.report) &&
    answers.length === 1 &&
    answers[0].outcome === "未记录"
  ) {
    answers[0].evidence = draft.actual || "";
  }
  return draft;
}

export function singleReview(answer: Answer, deadline: string, today: string) {
  if (!answer || answer.outcome === "未记录")
    throw new Error("请选择这件事的实际进展。");
  const { outcome, evidence } = answer;
  const actual = evidence.trim();
  if (!actual) throw new Error("请写下你核实到的事实。");
  const happened = outcome === "达成" || outcome === "部分达成";
  const occurredOn = happened ? answer.occurredOn : "";
  const observedOn = answer.observedOn || today;
  if (happened && !occurredOn) throw new Error("请填写实际发生日期。");
  const timing = happened
    ? occurredOn <= deadline
      ? "期限内"
      : "超过期限"
    : outcome === "尚未发生"
      ? "尚未发生"
      : "未核实";
  // The older summary refers to meeting the original deadline. Preserve a
  // later success in full in the question and its separate timing field.
  const result =
    outcome === "达成"
      ? timing === "期限内"
        ? "按期全部达成"
        : "未达成"
      : outcome === "尚未发生"
        ? observedOn <= deadline
          ? "未到期"
          : "未达成"
        : outcome === "不达成"
          ? "未达成"
          : outcome;
  return {
    result,
    actual,
    actualDate: occurredOn,
    timing,
    questionResults: {
      schema: "GY-QM-QUESTION-RESULTS-1",
      answers: [
        { ...answer, observedOn, occurredOn, timing, evidence: actual },
      ],
    },
  };
}

export function reviewLabel(record: { feedback?: StoredFeedback }) {
  if (!hasQimenFeedback(record)) return "待回访";
  const feedback = record.feedback;
  const answers = feedback.questionResults?.answers;
  const answer = answers?.length === 1 && answers[0];
  if (answer && answer.outcome !== "未记录") {
    if (answer.timing === "超过期限") return "逾期" + answer.outcome;
    return answer.outcome;
  }
  return feedback.result || "已回访";
}

// A visit may record that an answer is still pending. Keep that case on both
// follow-up lists until a later visit actually settles the open question.
export function needsQimenReview(record: { feedback?: StoredFeedback }) {
  return (
    !hasQimenFeedback(record) ||
    !!record.feedback?.questionResults?.answers?.some(
      (answer) => answer.outcome === "尚未发生",
    )
  );
}
