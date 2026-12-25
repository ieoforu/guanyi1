import { hexagrams } from "./engine.js";
import { readHistory, birthSummary } from "./ziweiHistory.js";
import {
  hasQimenFeedback,
  reviewLabel,
  needsQimenReview,
} from "./components/QimenReviewModel.ts";
import type { QuestionResults } from "./components/QimenQuestionFeedback";

export type ReadingTimes = Record<string, number>;
export type ReadingKind = "saved" | "learned" | "notes";
export type Category = "qimen" | "ziwei" | "library";
export type JournalEntry = {
  category: Category;
  title: string;
  label: string;
  detail: string;
  date: number;
  recordId?: string;
  historySaved?: number;
  hex?: number;
  kind?: ReadingKind;
  deadline?: string;
  pending?: boolean;
};
interface Feedback {
  actual?: string;
  updatedAt?: string;
  result?: string;
  questionResults?: QuestionResults;
}
type Archive = {
  id: string;
  feedback?: Feedback;
  events?: Array<{
    at: string;
    type: string;
    payload?: { feedback?: Feedback };
  }>;
  report: {
    createdAt?: string;
    chart?: { input?: string };
    caseInfo?: { subject?: string; deadline?: string };
    questions?: Array<{ question?: string }>;
  };
};
function text(s: unknown) {
  return typeof s === "string" ? s.trim() : "";
}
function time(s: unknown) {
  const ms = Date.parse(text(s));
  return Number.isFinite(ms) ? ms : 0;
}
function summary(feedback: Feedback) {
  return (
    text(feedback?.actual) ||
    text(feedback?.questionResults?.answers?.[0]?.evidence)
  );
}
export function readJournal(storage: Pick<Storage, "getItem">) {
  const visits: JournalEntry[] = [];
  const issues: string[] = [];
  const questions: JournalEntry[] = [];
  const charts: JournalEntry[] = [];
  try {
    const records: Archive[] = JSON.parse(
      storage.getItem("guanyi.qimen.records.v1") || "[]",
    );
    if (!Array.isArray(records)) throw new Error();
    for (const row of records) {
      try {
        if (!row?.report?.chart || !text(row.id)) throw new Error();
        const info = row.report.caseInfo;
        const title =
          text(info?.subject) ||
          text(row.report.questions?.[0]?.question) ||
          "奇门问事";
        const at = time(row.report.createdAt);
        const event: JournalEntry = {
          category: "qimen",
          title,
          label: "问事",
          detail: text(row.report.questions?.[0]?.question),
          date: at,
          recordId: row.id,
        };
        const deadline = text(info?.deadline);
        const hasFeedback = hasQimenFeedback(row);
        const label = reviewLabel(row);
        questions.push({
          ...event,
          label,
          pending: needsQimenReview(row),
          deadline,
          detail: summary(row.feedback) || event.detail,
        });
        visits.push(event);
        // The report is never rebuilt or saved here. The original workbench
        // verifies the selected record before displaying its full contents.
        const feedbacks = (Array.isArray(row.events) ? row.events : []).filter(
          (e) => e?.type === "feedback" && e.payload?.feedback,
        );
        for (const visit of feedbacks) {
          const feedback = visit.payload.feedback;
          visits.push({
            ...event,
            label: "回看 · " + reviewLabel({ feedback }),
            detail: summary(feedback),
            date: time(visit.at),
          });
        }
        if (!feedbacks.length && hasFeedback)
          visits.push({
            ...event,
            label: "回看 · " + label,
            detail: summary(row.feedback),
            date: time(row.feedback?.updatedAt),
          });
      } catch {
        if (!issues.includes("奇门")) issues.push("奇门");
      }
    }
  } catch {
    issues.push("奇门");
  }
  try {
    for (const row of readHistory(storage)) {
      charts.push({
        category: "ziwei",
        label: "命盘",
        title: row.label || "我的命盘",
        detail: birthSummary(row),
        historySaved: row.saved,
        date: row.saved,
      });
    }
  } catch {
    issues.push("紫微");
  }
  questions.sort(
    (a, b) =>
      Number(b.pending) - Number(a.pending) ||
      (a.pending && b.pending
        ? (a.deadline || "~").localeCompare(b.deadline || "~")
        : 0) ||
      b.date - a.date,
  );
  return { questions, visits, charts, issues };
}

export function studyEntries(input: {
  times: ReadingTimes;
  notes: Record<number, string>;
  learned: number[];
  saved: number[];
}) {
  const entries: JournalEntry[] = [];
  for (const h of hexagrams) {
    const id = h.number;
    function include(kind: ReadingKind, label: string, detail: string) {
      const saved = input.times[kind + "." + id];
      entries.push({
        category: "library",
        title: h.fullName,
        date: Number.isFinite(saved) ? saved : 0,
        label,
        kind,
        hex: id,
        detail,
      });
    }
    if (input.saved.includes(id)) include("saved", "收藏", h.guide.theme);
    if (input.learned.includes(id)) include("learned", "已研习", h.guide.theme);
    if (text(input.notes[id])) include("notes", "札记", input.notes[id].trim());
  }
  return entries.sort((a, b) => b.date - a.date);
}
