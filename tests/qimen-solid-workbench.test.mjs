import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { setTimeout as wait } from "node:timers/promises";
import { mountDOM, nextTick } from "./solid-harness.mjs";

// The headless workbench has no scroll layout. Leave its form, chart engine,
// Web Crypto persistence and real Solid children intact.
const scroll = registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier === "../motion" &&
      context.parentURL?.endsWith("/QimenWorkbench.tsx")
    )
      return {
        shortCircuit: true,
        url: "data:text/javascript,export function scrollTo(){}",
      };
    return next(specifier, context);
  },
});
const { default: Workbench } =
  await import("../src/components/QimenWorkbench.tsx");
scroll.deregister();

const storage = "guanyi.qimen.records.v1";
const records = () => JSON.parse(localStorage.getItem(storage) || "[]");
async function fill(element, value, event = "input") {
  element.value = value;
  element.dispatchEvent(new window.Event(event, { bubbles: true }));
  await nextTick();
}
async function until(predicate, hint) {
  const deadline = performance.now() + 5000;
  while (performance.now() < deadline) {
    await wait(10);
    await nextTick();
    if (predicate()) return;
  }
  assert.fail(hint);
}

test("奇门逐题表单保留未改动的标准，重复提交只封存一次，回访保留盘面和输入节点", async (t) => {
  localStorage.removeItem(storage);
  const { root, unmount } = mountDOM(() => Workbench({}));
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.removeItem(storage);
  });
  root.querySelector(".qm-modes button:last-child").click();
  await nextTick();
  const form = root.querySelectorAll(".qm-case-form")[1];
  const questions = form.querySelector("textarea");
  await fill(questions, "这笔货款能否到账？\n能否全额到账？");
  const criteria = () => form.querySelectorAll(".qm-criteria input");
  const first = criteria()[0];
  await fill(first, "收到第一期");
  await fill(criteria()[1], "收到全款");
  await fill(questions, "这笔货款能否到账？\n能否在月底到账？");
  assert.ok(first === criteria()[0]);
  assert.equal(first.value, "收到第一期");
  assert.equal(criteria()[1].value, "");
  await fill(form.querySelector("input[type=date]"), "2099-01-01");
  await fill(
    form.querySelector("input[aria-describedby=qm-success-hint]"),
    "收到尾款",
  );
  for (let i = 0; i < 2; i++)
    form.dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );
  await until(
    () => root.querySelector(".qm-question-feedback article"),
    "未显示回访",
  );
  assert.equal(records().length, 1);
  const step = root.querySelector(".qm-professional-report ol li");
  assert.ok(step);
  const answer = root.querySelector(".qm-question-feedback article");
  const choice = answer.querySelector("select");
  await fill(choice, "达成", "change");
  const date = records()[0].report.chart.input.slice(0, 10);
  await fill(answer.querySelectorAll("input[type=date]")[1], date);
  await fill(choice, "尚未发生", "change");
  assert.equal(answer.querySelectorAll("input[type=date]").length, 1);
  assert.equal(answer.querySelectorAll("select")[1].value, "尚未发生");
  await fill(answer.querySelector("input[type=date]"), date);
  await fill(answer.querySelector("textarea"), "尚未收到书面通知");
  await fill(root.querySelector(".qm-feedback textarea"), "正在对账");
  root.querySelector(".qm-feedback button").click();
  await until(() => records()[0]?.events?.length === 2, "回访未保存");
  const saved = records()[0].feedback.questionResults.answers;
  assert.equal(saved[0].occurredOn, "");
  assert.equal(saved[0].outcome, "尚未发生");
  assert.equal(saved[1].outcome, "未记录");
  assert.ok(root.querySelector(".qm-question-feedback article") === answer);
  assert.ok(root.querySelector(".qm-professional-report ol li") === step);
});

test("首页实例仅预填场景，单题进展只填一次，重开档案保留原局和进展", async (t) => {
  localStorage.removeItem(storage);
  const mount = (props) => {
    const view = mountDOM(() => Workbench(props));
    document.body.append(view.root);
    t.after(() => {
      view.unmount();
      view.root.remove();
    });
    return view.root;
  };
  t.after(() => localStorage.removeItem(storage));
  const root = mount({
    startOffer: true,
    renderPerspectives: (topicId, recordId) => [topicId, recordId].join("/"),
  });
  const form = root.querySelector(".life form");
  assert.equal(form.querySelector("select").value, "offer");
  assert.equal(form.querySelectorAll("select")[1].value, "verbal");
  assert.equal(form.querySelector("input[required]").value, "");
  assert.equal(form.querySelector("input[type=date]").value, "");
  assert.equal(records().length, 0);
  await fill(form.querySelector("input[required]"), "城南 · 产品岗");
  form.querySelector(".days button").click();
  await nextTick();
  form.dispatchEvent(
    new window.Event("submit", { bubbles: true, cancelable: true }),
  );
  await until(
    () => root.querySelector(".life-report .qm-primary"),
    "未进入生活解读",
  );
  const first = records()[0];
  const report = root.querySelector(".life-report");
  assert.ok(report.textContent.includes("job/" + first.id));
  assert.equal(
    report.querySelector("h2").textContent,
    first.report.life.actions[0].text,
  );
  assert.equal(root.querySelector(".qm-question-feedback"), null);
  assert.equal(root.querySelector(".qm-feedback"), null);
  report.querySelector(".qm-primary").click();
  await nextTick();
  const review = root.querySelector(".qm-review");
  assert.ok(review.querySelector("h2").textContent.includes("书面通知"));
  review.querySelector("input[value=达成]").click();
  await nextTick();
  assert.equal(review.querySelectorAll("input[type=date]").length, 2);
  await fill(
    review.querySelector("input[type=date]"),
    first.report.chart.input.slice(0, 10),
  );
  await fill(review.querySelector("textarea"), "收到写明待遇和岗位的邮件。");
  review.dispatchEvent(
    new window.Event("submit", { bubbles: true, cancelable: true }),
  );
  await until(() => records()[0].events.length === 2, "单题回访未保存");
  const saved = records()[0];
  const feedback = saved.feedback;
  const answer = feedback.questionResults.answers[0];
  assert.deepEqual(saved.report, first.report);
  assert.equal(feedback.actual, answer.evidence);
  assert.equal(feedback.actualDate, answer.occurredOn);
  assert.equal(feedback.result, "按期全部达成");
  assert.equal(answer.outcome, "达成");
  assert.equal(answer.timing, "期限内");
  const reopened = mount({ recordId: first.id });
  await until(() => reopened.querySelector(".life-report"), "无法直接打开记录");
  reopened.querySelector(".qm-tabs button:last-child").click();
  await nextTick();
  assert.equal(
    reopened.querySelector(".qm-review textarea").value,
    feedback.actual,
  );
  assert.ok(reopened.querySelector(".qm-review input[value=达成]").checked);
  const archive = mount({ archive: true });
  assert.ok(archive.querySelector(".qm-record").textContent.includes("达成"));
  assert.equal(
    archive.querySelectorAll(".qm-record-stats b")[1].textContent,
    "0",
  );
});

test("奇门案例保留原问，换题清空已选条件，复盘与跨模块入口只带当前问题", async (t) => {
  localStorage.removeItem(storage);
  let seed, context;
  const { root, unmount } = mountDOM(() =>
    Workbench({
      question: "我应不应该继续等这笔押金？",
      startCase: { topicId: "rent", stepId: "deposit", evidence: "pending" },
      onReview: (item) => {
        seed = item;
      },
      renderPerspectives: (topic, id, question) => {
        context = { topic, id, question };
        return question;
      },
    }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.removeItem(storage);
  });
  const form = root.querySelector(".life form");
  const condition = () => form.querySelector("select[name=condition]");
  const original = () => form.querySelector("textarea[name=originalQuestion]");
  assert.equal(original().value, "我应不应该继续等这笔押金？");
  await fill(condition(), "yes", "change");
  await fill(form.querySelector("select"), "lease", "change");
  assert.equal(original().value, "");
  assert.equal(condition().value, "unknown");
  assert.ok(!condition().textContent.includes("已经过期"));
  await fill(form.querySelector("select"), "deposit", "change");
  await fill(condition(), "yes", "change");
  const question = "退租两周了，还能拿回全额押金吗？";
  await fill(original(), question);
  await fill(form.querySelector("input[required]"), "隐私代称");
  await fill(form.querySelector("textarea:not([name])"), "私人备注");
  form.querySelector("input[type=checkbox]").click();
  await nextTick();
  await fill(
    form.querySelector("input[type=datetime-local]"),
    "2026-05-02T16:20",
  );
  form.querySelector(".days button").click();
  await nextTick();
  form.dispatchEvent(
    new window.Event("submit", { bubbles: true, cancelable: true }),
  );
  await until(
    () => root.querySelector(".life-report .qm-primary"),
    "未进入解读",
  );
  const report = root.querySelector(".life-report");
  const first = records()[0];
  assert.deepEqual(context, { topic: "rent", id: first.id, question });
  assert.equal(first.report.caseInfo.life.condition, "yes");
  assert.equal(first.report.caseInfo.life.originalQuestion, question);
  assert.match(report.querySelector("h2").textContent, /书面索取/);
  assert.match(
    report.querySelector("aside[aria-label=本局与现实核对]").textContent,
    /艮八宫.*杜门.*门迫/,
  );
  assert.ok(report.textContent.includes("尚未到期"));
  const lesson = report.querySelector(".qm-symbols details");
  assert.ok(lesson.textContent.includes(first.report.chart.steps[0].text));
  const source = first.report.sourcesSnapshot.find(
    (s) => s.id === first.report.chart.steps[0].id,
  );
  assert.ok(lesson.textContent.includes(source.title));
  report.querySelector(".qm-checkpoint .origin-link").click();
  await nextTick();
  assert.equal(seed.question, question);
  assert.equal(seed.due, first.report.caseInfo.deadline);
  assert.equal(seed.action, first.report.life.actions[0].text);
  assert.ok(seed.basis.includes(first.report.life.decision.revisit));
  assert.doesNotMatch(JSON.stringify(seed), /私人备注|隐私代称/);
  assert.equal(records()[0].events.length, 1);
  report.querySelector(".qm-primary").click();
  await nextTick();
  const review = root.querySelector(".qm-review");
  assert.ok(review.textContent.includes(question));
  assert.ok(review.textContent.includes(first.report.life.decision.revisit));
});

test("案例簿逐项进入奇门，不把课堂假设或结局作为事实，封存后只回传当前节点", async (t) => {
  const { lessons } = await import("../src/data/practiceCases.ts");
  const { lifeTopics } = await import("../src/data/qimenLife.js");
  const { lifeChoices } = await import("../src/data/qimenLifeChoices.js");
  const milestones = {
    mentor: "mentor",
    offer: "offer",
    rent: "deposit",
    pilot: "pilot",
    share: "share",
    acting: "acting",
    balance: "balance",
    talk: "talk",
    exam: "prepare",
    arrival: "arrival",
  };
  localStorage.removeItem(storage);
  t.after(() => localStorage.removeItem(storage));
  for (const [id, expectedStep] of Object.entries(milestones)) {
    const lesson = lessons.find((item) => item.id === id);
    assert.equal(lesson.practice.stepId, expectedStep, id);
    const { topicId, stepId, evidence } = lesson.practice;
    const step = lifeTopics
      .find((topic) => topic.id === topicId)
      .steps.find((item) => item.id === stepId);
    assert.ok(step, id);
    let output;
    const { root, unmount } = mountDOM(() =>
      Workbench({
        startCase: lesson.practice,
        question: lesson.question,
        renderPerspectives: (...args) => {
          output = args;
          return args[2];
        },
      }),
    );
    document.body.append(root);
    try {
      const form = root.querySelector(".life form");
      assert.equal(root.querySelector(".goal h3").textContent, step.question);
      assert.equal(
        form.querySelector("textarea[name=originalQuestion]").value,
        lesson.question,
      );
      const selects = form.querySelectorAll("select");
      assert.equal(selects[0].value, stepId);
      assert.equal(selects[1].value, evidence);
      assert.equal(selects[2].value, "unknown");
      assert.ok(
        selects[2].parentElement.textContent.includes(
          lifeChoices[stepId].question,
        ),
      );
      assert.equal(form.querySelector("input[required]").value, "");
      assert.equal(form.querySelector("input[type=date]").value, "");
      await fill(form.querySelector("input[required]"), "同一代称");
      form.querySelector(".days button").click();
      await nextTick();
      form.dispatchEvent(
        new window.Event("submit", { bubbles: true, cancelable: true }),
      );
      await until(
        () => output?.[1] && root.querySelector(".life-report .qm-primary"),
        id + " 未进入报告",
      );
      const record = records().find((r) => r.id === output[1]);
      assert.deepEqual(output, [
        topicId,
        record.id,
        lesson.question,
        lesson.practice,
      ]);
      assert.equal(record.report.caseInfo.success, step.success);
      assert.equal(record.report.life.decision.answer, "尚未确认");
      assert.ok(!JSON.stringify(record).includes(lesson.after));
      assert.equal(record.events.length, 1);
    } finally {
      unmount();
      root.remove();
    }
  }
  assert.equal(records().length, Object.keys(milestones).length);
});

test("同属合作，从分账改问试单，再打开旧档，原问题、关键条件及跨模块参数不串档", async (t) => {
  const { lessons } = await import("../src/data/practiceCases.ts");
  const share = lessons.find((item) => item.id === "share"),
    pilot = lessons.find((item) => item.id === "pilot");
  localStorage.removeItem(storage);
  t.after(() => localStorage.removeItem(storage));
  const mount = (lesson, recordId) => {
    let output;
    const { root, unmount } = mountDOM(() =>
      Workbench({
        startCase: lesson.practice,
        question: lesson.question,
        recordId,
        renderPerspectives: (...args) => {
          output = args;
          return args[2];
        },
      }),
    );
    document.body.append(root);
    t.after(() => {
      unmount();
      root.remove();
    });
    return { root, output: () => output };
  };
  const view = mount(share);
  const form = view.root.querySelector(".life form");
  const submit = () =>
    form.dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );
  await fill(form.querySelector("select[name=condition]"), "yes", "change");
  await fill(form.querySelector("input[required]"), "同一项目");
  form.querySelector(".days button").click();
  await nextTick();
  submit();
  await until(() => view.output()?.[1], "没有分账档案");
  const first = records()[0];
  assert.deepEqual(view.output(), [
    "business",
    first.id,
    share.question,
    share.practice,
  ]);
  view.root.querySelector(".life-report footer button").click();
  await nextTick();
  await fill(form.querySelector("select"), "pilot", "change");
  assert.equal(form.querySelector("select[name=condition]").value, "unknown");
  assert.equal(form.querySelector("textarea[name=originalQuestion]").value, "");
  await fill(form.querySelector("select[name=condition]"), "no", "change");
  submit();
  await until(() => view.output()?.[3]?.stepId === "pilot", "没有切换到试单");
  const second = records().find((r) => r.id !== first.id);
  assert.ok(second);
  assert.equal(records().length, 2);
  assert.equal(second.report.caseInfo.subject, first.report.caseInfo.subject);
  assert.equal(second.report.caseInfo.life.condition, "no");
  assert.equal(second.report.caseInfo.life.originalQuestion, undefined);
  assert.deepEqual(view.output(), [
    "business",
    second.id,
    second.report.caseInfo.questions,
    { ...pilot.practice, evidence: "unknown" },
  ]);
  assert.ok(
    !view.root
      .querySelector(".life-report")
      .textContent.includes(share.question),
  );
  const reopened = mount(pilot, first.id);
  await until(
    () => reopened.output()?.[1] === first.id,
    "带着新案例未能打开旧档",
  );
  assert.deepEqual(reopened.output(), [
    "business",
    first.id,
    share.question,
    share.practice,
  ]);
  assert.deepEqual(
    records().find((r) => r.id === first.id),
    first,
  );
});

test("只传主题和改写后的原问，须由用户匹配场景并明确带入，切换后不复用", async (t) => {
  localStorage.removeItem(storage);
  const question = "主管没说代班到什么时候，我该怎样确认？";
  const { root, unmount } = mountDOM(() =>
    Workbench({ subject: "work", question }),
  );
  document.body.append(root);
  t.after(() => {
    unmount();
    root.remove();
    localStorage.removeItem(storage);
  });
  const original = () =>
    root.querySelector("textarea[name=originalQuestion]").value;
  const bring = () => root.querySelector(".life .goal button");
  assert.match(root.querySelector(".qm-pick-heading").textContent, /职场/);
  assert.equal(original(), "");
  root.querySelector('.topics button[aria-label="求职"]').click();
  await nextTick();
  assert.equal(bring(), null);
  root.querySelector('.topics button[aria-label="职场"]').click();
  await nextTick();
  await fill(root.querySelector(".life form select"), "acting", "change");
  assert.equal(original(), "");
  assert.ok(root.querySelector(".goal").textContent.includes(question));
  bring().click();
  await nextTick();
  assert.equal(original(), question);
  await fill(root.querySelector(".life form select"), "mentor", "change");
  assert.equal(original(), "");
  root.querySelector('.topics button[aria-label="项目合作"]').click();
  await nextTick();
  assert.equal(bring(), null);
  assert.ok(!root.querySelector(".goal").textContent.includes(question));
  assert.equal(records().length, 0);
});
