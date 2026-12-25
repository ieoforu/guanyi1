import test from "node:test";
import assert from "node:assert/strict";
import {
  isLifeReview,
  reviewDraft,
  reviewLabel,
  hasQimenFeedback,
  needsQimenReview,
  singleReview,
} from "../src/components/QimenReviewModel.ts";
import { validateQuestionResults } from "../src/qimenQuestionResults.js";

const question = { index: 1, question: "何时收到书面通知？" };
const report = {
  life: {},
  questions: [question],
  chart: { input: "2026-06-17T11:30" },
  caseInfo: { deadline: "2026-06-19" },
};
test("旧版回访只预填事实，不推断结果或修改原记录", () => {
  const record = { report, feedback: { actual: "旧版记录", result: "未达成" } };
  const answer = reviewDraft(record).questionResults.answers[0];
  assert.equal(answer.evidence, record.feedback.actual);
  assert.equal(answer.outcome, "未记录");
  assert.ok(hasQimenFeedback(record));
  assert.equal(reviewLabel(record), "未达成");
  assert.equal(record.feedback.questionResults, undefined);
  assert.ok(!hasQimenFeedback({ report }));
  assert.throws(
    () => singleReview(answer, report.caseInfo.deadline, "2026-06-20"),
    /实际进展/,
  );
});

test("单题不同结果与原回访校验兼容，晚到的通知保留实际日期与逾期状态", () => {
  for (const [outcome, date, timing, label] of [
    ["达成", "2026-06-19", "期限内", "达成"],
    ["达成", "2026-06-20", "超过期限", "逾期达成"],
    ["部分达成", "2026-06-19", "期限内", "部分达成"],
    ["尚未发生", "", "尚未发生", "尚未发生"],
    ["不达成", "", "未核实", "不达成"],
    ["无法核实", "", "未核实", "无法核实"],
  ]) {
    const draft = reviewDraft({ report });
    const evidence = "已联系招聘方核实。";
    const answer = {
      ...draft.questionResults.answers[0],
      outcome,
      occurredOn: date,
      evidence,
    };
    const saved = singleReview(answer, report.caseInfo.deadline, "2026-06-20");
    assert.equal(saved.timing, timing);
    assert.equal(needsQimenReview({ feedback: saved }), outcome === "尚未发生");
    assert.equal(saved.actualDate, date);
    assert.equal(saved.actual, evidence);
    assert.equal(saved.questionResults.answers[0].outcome, outcome);
    assert.equal(reviewLabel({ feedback: saved }), label);
    assert.ok(
      hasQimenFeedback({
        feedback: { questionResults: saved.questionResults },
      }),
    );
    assert.ok(
      validateQuestionResults(
        saved.questionResults,
        report,
        "2026-06-20T10:00:00Z",
      ),
    );
  }
});

test("自定义研习单题也保留独立的事项结果、时间、核实日与逐题说明", () => {
  const study = { ...report, life: undefined };
  const feedback = {
    actual: "对方至今仍在处理",
    actualDate: "2026-06-18",
    timing: "未核实",
    result: "无法核实",
  };
  assert.equal(isLifeReview(study), false);
  const draft = reviewDraft({ report: study, feedback });
  assert.equal(draft.questionResults.answers[0].evidence, "");
  assert.deepEqual(
    { ...draft, questionResults: undefined },
    { ...feedback, questionResults: undefined },
  );
  draft.questionResults.answers[0].evidence = "逐题核实的凭证";
  assert.deepEqual(reviewDraft({ report: study, feedback: draft }), draft);
});
