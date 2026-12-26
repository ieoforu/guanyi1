import { selectValue } from "../dom";
import { sx } from "./QimenWorkbench.stylex";
import { Group } from "../ui";
import {
  For,
  Show,
  createSignal,
  createEffect,
  createMemo,
  onSettled,
  createStore,
  snapshot,
  reconcile,
  untrack,
} from "solid-js";

import {
  ArrowUpRight,
  ArrowLeft,
  Download,
  Upload,
  Check,
  ChevronDown,
} from "../icons";
import {
  QIMEN_CAST_ENABLED,
  QIMEN_PAUSED_MESSAGE,
  assertQimenCastingEnabled,
} from "../availability.js";
import QimenEvidence from "./QimenEvidence.tsx";
import QimenModernStudy from "./QimenModernStudy.tsx";
import QimenQuestionReading from "./QimenQuestionReading.tsx";
import QimenLifeForm, { type StartCase } from "./QimenLifeForm.tsx";
import QimenLifeReview from "./QimenLifeReview.tsx";
import {
  hasQimenFeedback,
  needsQimenReview,
  isLifeReview,
  reviewDraft,
  reviewLabel,
  singleReview,
} from "./QimenReviewModel.ts";
import QimenLifeReport from "./QimenLifeReport.tsx";
import QimenPlainReport from "./QimenPlainReport.tsx";
import QimenQuestionFeedback, {
  type QuestionResults,
} from "./QimenQuestionFeedback.tsx";
import QimenPartnerQuestionCheck from "./QimenPartnerQuestionCheck.tsx";
import QimenIndependentReadings from "./QimenIndependentReadings.tsx";
import QimenRuleAssessmentReview from "./QimenRuleAssessmentReview.tsx";
import { prepareIndependentImport } from "../qimenIndependent.js";
import { MODERN_CASES } from "../data/qimenModernStudy.js";
import { QIMEN_NATAL_GANZHI } from "../qimenNatal.js";
import { parseQimenQuestions } from "../data/qimenProtocols.js";
import {
  qimenEventFingerprint,
  questionCriteriaChanged,
} from "../qimenQuestionCriteria.js";
import { validateQimenDeadline } from "../qimenDeadline.js";
import {
  sealQimenRecord,
  verifyQimenRecord,
  appendQimenFeedback,
} from "../qimenAudit.js";
import { qimenMarkdown } from "../qimenExport.js";
import {
  prepareQimenImport,
  buildResultMaskedPacket,
  reviewReadiness,
} from "../qimenValidation.js";
import { buildValidationInventory } from "../qimenValidationInventory.js";
import { scrollTo } from "../motion";
import {
  QIMEN_PROFILE as profile,
  QIMEN_SOURCES as sources,
  GRID,
  PALACES,
  castQimen,
  makeQimenReport,
  explainPalace,
} from "../qimen.js";
import "./QimenWorkbench.css";
interface WorkbenchProps {
  subject?: string;
  question?: string;
  onReview?: (entry: import("../practice").ReviewSeed) => void;
  startCase?: StartCase;
  startOffer?: boolean;
  recordId?: string;
  archive?: boolean;
  renderPerspectives?: (
    topicId: string,
    recordId: string,
    question: string,
    practice: NonNullable<import("../perspectives").Visit["practice"]>,
  ) => import("@solidjs/web").JSX.Element;
  onReady?: () => void;
  onHome?: () => void;
}
export default function QimenWorkbench(props: WorkbenchProps) {
  onSettled(() => {
    props.onReady?.();
    if (props.recordId) {
      const record = records().find((item) => item.id === props.recordId);
      if (record) void openRecord(record);
      else setNotice("当前浏览器没有这条记录。可导入之前导出的档案再查看。");
    }
    return () => {
      openRequest++;
    };
  });
  const [onlyAwaiting, setOnlyAwaiting] = createSignal(false);
  const [guided, setGuided] = createSignal(true),
    [resetVersion, setResetVersion] = createSignal(0),
    [tab, setTab] = createSignal(
      untrack(() => (props.archive || props.recordId ? "records" : "ask")),
    ),
    [selected, setSelected] = createSignal(5),
    [error, setError] = createSignal(""),
    [notice, setNotice] = createSignal(""),
    [currentId, setCurrentId] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false),
    [auditState, setAuditState] = createSignal(null);
  let importFile: HTMLInputElement,
    readingFile: HTMLInputElement,
    professional: HTMLDetailsElement,
    steps: HTMLElement;
  // Enter and a click can submit in the same batch, before busy() commits.
  let inFlight = false;
  function setPending(value: boolean) {
    inFlight = value;
    setBusy(value);
  }
  let openRequest = 0;
  function focusStep(request: number) {
    onSettled(() => {
      if (request !== openRequest) return;
      steps
        ?.querySelector<HTMLButtonElement>('[aria-current="step"]')
        ?.focus({ preventScroll: true });
      scrollTo(".qm-masthead", { offset: -90, immediate: true });
    });
  }
  function chooseTab(value: "ask" | "chart" | "review" | "rules" | "records") {
    setNotice("");
    if (value === "records") setOnlyAwaiting(false);
    const request = ++openRequest;
    setTab(value);
    focusStep(request);
  }
  createEffect(
    () => props.startCase,
    (entry) => {
      if (!entry) return;
      setGuided(true);
      chooseTab("ask");
    },
    { defer: true },
  );
  const storageKey = "guanyi.qimen.records.v1";
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "[]").filter(
        (x) => x?.report?.chart && x?.id,
      );
    } catch {
      return [];
    }
  };
  const [records, setRecords] = createSignal(load());
  const currentRecord = createMemo(
    () => records().find((r) => r.id === currentId()) || null,
  );
  const now = () => {
    const d = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
    return d.replace(" ", "T");
  };
  const report = createMemo(() => currentRecord()?.report);
  const chart = () => report()?.chart;
  const [form, setForm] = createStore({
    asker: "自己",
    subject: "",
    purpose: "研习记录",
    category: "回款",
    methodCase: "",
    natalGz: "",
    questions: "",
    questionCriteria: [] as {
      index: number;
      question: string;
      success: string;
    }[],
    situation: "",
    date: now(),
    deadline: "",
    success: "",
    progressChanged: false,
    progressNote: "",
  });
  const [timePrecision, setTimePrecision] = createSignal("minute");
  function changePrecision(value: string) {
    setTimePrecision(value);
    setForm((draft) => {
      if (value === "minute") draft.date = draft.date.slice(0, 16);
      else if (draft.date.length === 16) draft.date += ":00";
    });
  }
  function updateQuestions(text: string) {
    const questions = parseQimenQuestions(text);
    setForm((draft) => {
      draft.questions = text;
      const rows = draft.questionCriteria;
      const count = Math.min(questions.length, 8);
      for (let i = 0; i < count; i++) {
        const question = questions[i];
        if (!rows[i]) rows.push({ index: i + 1, question, success: "" });
        else if (rows[i].question !== question) {
          rows[i].question = question;
          rows[i].success = "";
        }
      }
      rows.length = count;
    });
  }
  const formQuestions = createMemo(() => parseQimenQuestions(form.questions));
  const methodCases = createMemo(() =>
    MODERN_CASES.filter((x) => x.category === form.category),
  );
  const formPrompts = createMemo(() => {
    if (form.methodCase === "debt-collection")
      return {
        questions: "这笔借款能否追回？\n能否全额追回这笔借款？\n何时实际到账？",
        situation: "例如：借款已到期，对方提出还款安排，目前尚未到账。",
        success: "例如：至少有部分借款实际收回；或全部借款到账。",
        hint: "部分回收和全额回收是不同目标，请填写实际要核对的标准。",
      };
    if (form.category === "求职")
      return {
        questions:
          "能否取得这份文职工作？\n何时取得这份工作？\n能否收到书面录用？",
        situation:
          "例如：正在应聘所问岗位，目前进行到第二轮沟通，尚无明确结果。",
        success: "例如：取得所问的这份文职工作。",
        hint: "取得工作、收到书面通知、实际入职请分别界定。",
      };
    if (form.category === "合作")
      return {
        questions:
          "合伙经营对我方有利吗？\n这次经营能否让我获利？\n能否签订合作合同？",
        situation: "例如：已明确双方投入和分工，尚未开始实际经营。",
        success: "例如：本次合作实际获得利润，收入超过成本。",
        hint: "签约、交付、收款与经营利润是不同目标。",
      };
    if (form.category === "回款")
      return {
        questions: "这笔货款能否到账？\n能否在本月内到账？\n能否全额到账？",
        situation: "例如：已验收，对方承诺月底付款，尚未到账。",
        success: "例如：截止日期前，全部货款实际到账。",
        hint: "请区分货款、借款等款项类型，并按真实目标说明部分或全额。",
      };
    return {
      questions: "要核实的具体事件能否发生？",
      situation: "记录目前已知的事实和进展，避免把已有结果当作预测。",
      success: "说明什么实际发生的结果才算达成。",
      hint: "按真实目标填写，并逐项保留原问题。",
    };
  });
  const [feedback, setFeedback] = createStore({
    result: "未到期",
    actual: "",
    actualDate: "",
    timing: "未核实",
    questionResults: null as QuestionResults | null,
  });
  const currentCell = createMemo(() => chart()?.cells[selected()]);
  const palaceReading = createMemo(() =>
    currentCell() ? explainPalace(currentCell()) : null,
  );
  function locatePalace(number: number) {
    if (!professional || !GRID.includes(number)) return;
    professional.open = true;
    setSelected(number);
    onSettled(() => {
      const target = professional?.querySelector<HTMLButtonElement>(
        ".qm-nine-grid button.chosen",
      );
      if (target) {
        target.focus({
          preventScroll: true,
        });
        scrollTo(".qm-chart-layout", {
          offset: -95,
          immediate: true,
        });
      }
    });
  }
  const stats = createMemo(() => ({
    total: records().length,
    feedback: records().filter((r) => !needsQimenReview(r)).length,
    awaiting: records().filter(needsQimenReview).length,
  }));
  const categoryPrompts = {
    回款: "实际到账、全额或部分、截止时间分别确认；付款意愿不等于到账。",
    求职: "面试、书面录用、背调与实际入职分别确认。",
    合作: "意向、签约、履约、验收与最终收益分别确认。",
    其他: "把结果、期限与成功条件写清楚，每行只放一个问题。",
  };
  function selectionName(kind) {
    const s = report().selection,
      identity = s[kind + "Identity"],
      label = kind === "day" ? "日干" : "时干";
    return identity
      ? label +
          " " +
          identity.real +
          (identity.real !== identity.position
            ? "（以" + identity.position + "定位）"
            : "")
      : label + "取用干 " + s[kind + "Stem"];
  }
  function save(next: ReturnType<typeof load>) {
    setRecords(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      return true;
    } catch {
      setNotice("浏览器未能保存，当前报告仍可导出。");
      return false;
    }
  }
  async function build(input) {
    if (!QIMEN_CAST_ENABLED) {
      setError(QIMEN_PAUSED_MESSAGE);
      return;
    }
    assertQimenCastingEnabled();
    if (inFlight) return;
    setPending(true);
    setError("");
    setNotice("");
    const request = ++openRequest;
    try {
      if (!globalThis.crypto?.subtle || !globalThis.crypto?.randomUUID)
        throw new Error(
          "请通过 HTTPS 或 localhost 打开观易，当前浏览器无法安全保存报告。",
        );
      if (!input.asker.trim()) throw new Error("请填写求测人。");
      if (!input.questions.trim())
        throw new Error("请至少写下一个要回答的问题。");
      if (input.questions.split(/\n/).filter((s) => s.trim()).length > 8)
        throw new Error("一次最多记录八个问题，请按同一事件拆分。");
      if (input.progressChanged && !input.progressNote.trim())
        throw new Error("请说明实质进展或需要更正的资料。");
      validateQimenDeadline(input.deadline, input.date.slice(0, 10));
      const fingerprint = qimenEventFingerprint(input),
        old = records().find(
          (r) => qimenEventFingerprint(r.report.caseInfo) === fingerprint,
        );
      if (old && !input.progressChanged) {
        const changed =
          (old.report.caseInfo.situation || "") !== (input.situation || "") ||
          Boolean(input.life) !== Boolean(old.report.life) ||
          input.life?.originalQuestion !==
            old.report.caseInfo.life?.originalQuestion ||
          input.life?.condition !== old.report.caseInfo.life?.condition ||
          (old.report.caseInfo.natalGz || "") !== (input.natalGz || "") ||
          (old.report.caseInfo.methodCase || "") !== (input.methodCase || "") ||
          questionCriteriaChanged(old.report.caseInfo, input);
        if (await openRecord(old))
          setNotice(
            changed
              ? "已打开该事项已有记录；本次资料有变化，未覆盖旧档。如需更正，请返回提问，勾选另存并说明变化。"
              : "已打开同一问题的已有记录，保留该记录的盘面、时间和规则。",
          );
        return;
      }
      const date =
        input.timePrecision === "minute"
          ? input.date.slice(0, 16)
          : input.date.length === 16
            ? input.date + ":00"
            : input.date;
      const nextChart = castQimen(date),
        nextReport = makeQimenReport(nextChart, {
          ...input,
          date,
          timePrecision: input.timePrecision,
        });
      const record = await sealQimenRecord({
        id: crypto.randomUUID(),
        fingerprint,
        parentId: old?.id || null,
        report: nextReport,
        feedback: {
          result: "未到期",
          actual: "",
          actualDate: "",
          timing: "未核实",
        },
      });
      save([record, ...records()]);
      if (input.life) setResetVersion((v) => v + 1);
      else if (
        form.progressChanged === nextReport.caseInfo.progressChanged &&
        form.progressNote === nextReport.caseInfo.progressNote
      ) {
        setForm((draft) => {
          draft.progressChanged = false;
          draft.progressNote = "";
        });
      }
      if (request === openRequest) await openRecord(record);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function openRecord(record) {
    const request = ++openRequest;
    try {
      const audit = await verifyQimenRecord(record);
      if (request !== openRequest) return false;
      setAuditState(audit);
      if (audit.status === "invalid") {
        setNotice(
          "档案校验未通过：" +
            audit.reason +
            " 可导出全部档案核查，不覆盖原记录。",
        );
        return false;
      }
      setCurrentId(record.id);
      setFeedback(reconcile(reviewDraft(record), "index"));
      setSelected(record.report.chart.chief.starTarget);
      setTab("chart");
      focusStep(request);
      return true;
    } catch (e) {
      if (request === openRequest) setNotice("无法打开此记录：" + e.message);
      return false;
    }
  }
  async function saveFeedback() {
    if (inFlight) return;
    setPending(true);
    const id = currentId(),
      request = openRequest,
      draft = snapshot(feedback);
    try {
      const record = records().find((r) => r.id === id);
      if (!record) return;
      // Appending a visit clones the archive. The sealed report is unchanged,
      // so keep the displayed chart, focus and expanded evidence panels intact.
      const visit = isLifeReview(record.report)
        ? singleReview(
            draft.questionResults.answers[0],
            record.report.caseInfo.deadline,
            now().slice(0, 10),
          )
        : draft;
      const archived = await appendQimenFeedback(record, visit);
      const audit = await verifyQimenRecord(archived);
      if (!records().some((r) => r.id === id)) return;
      const next = { ...archived, report: record.report };
      // Keep any edits made while the visit was being saved.
      if (currentId() === id && request === openRequest) setAuditState(audit);
      if (!save(records().map((r) => (r.id === id ? next : r)))) return;
      if (currentId() === id && request === openRequest)
        setNotice("回访已保存，原问题和解读已保留。后续变化可以继续追加。");
    } catch (e) {
      setNotice(e.message);
    } finally {
      setPending(false);
    }
  }
  function download(name, text, type) {
    const url = URL.createObjectURL(
      new Blob([text], {
        type,
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportReport() {
    if (!report()) return;
    const record = records().find((r) => r.id === currentId());
    download(
      "观易-奇门-" + report().chart.input.slice(0, 10) + ".md",
      qimenMarkdown(report(), record),
      "text/markdown;charset=utf-8",
    );
  }
  function exportArchive() {
    download(
      "观易-奇门原始档案.json",
      JSON.stringify(
        {
          schema: 3,
          exportedAt: new Date().toISOString(),
          runningProfile: profile.id,
          records: records(),
        },
        null,
        2,
      ),
      "application/json",
    );
  }
  async function importArchive(e) {
    if (inFlight) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setPending(true);
    try {
      if (file.size > 30_000_000) throw new Error("档案超过30MB，请分批导入。");
      const next = await prepareQimenImport(await file.text(), records());
      if (!save(next.records)) return;
      setNotice(
        `导入${next.added}条，跳过完全相同的${next.duplicates}条${next.legacy ? "；其中" + next.legacy + "条为旧版未封存记录" : ""}。原始版本与历史保留。`,
      );
    } catch (e) {
      setNotice(e.message);
    } finally {
      setPending(false);
      e.target.value = "";
    }
  }
  async function exportMasked() {
    if (inFlight) return;
    setPending(true);
    try {
      const packet = await buildResultMaskedPacket(records());
      download(
        "观易-无回访结果研读包.json",
        JSON.stringify(packet, null, 2),
        "application/json",
      );
      setNotice(
        `已导出${packet.cases.length}条研读资料，排除${packet.excludedTests}条界面测试；回访结果未附入。`,
      );
    } catch (e) {
      setNotice(e.message);
    } finally {
      setPending(false);
    }
  }
  async function exportValidationInventory() {
    if (inFlight) return;
    setPending(true);
    try {
      const packet = await buildValidationInventory(records());
      download(
        "观易-验证分组清单.json",
        JSON.stringify(packet, null, 2),
        "application/json",
      );
      const d = packet.dispositions,
        dates = packet.deadlineReview,
        dateIssues =
          dates.invalidDeadlineRecords +
          dates.invalidChartDateRecords +
          dates.beforeChartRecords,
        chronologyIssues = packet.registrationChronology.withIssuesRecords,
        sealIssues = packet.firstSealChronology.withIssuesRecords;
      setNotice(
        `已导出验证清单：前瞻用途声明${d.prospectiveDeclared}条、${packet.prospectiveQuestions}题；排除测试${d.tests}条，旧版或补封存${d.legacy}条，非前瞻${d.nonProspective}条，校验未通过${d.invalid}条。${dateIssues ? "其中期限需复核" + dateIssues + "条。" : ""}${chronologyIssues ? "前瞻时序需复核" + chronologyIssues + "条。" : ""}${sealIssues ? "首次封存时序需复核" + sealIssues + "条。" : ""}未计算准确率。`,
      );
    } catch (e) {
      setNotice(e.message);
    } finally {
      setPending(false);
    }
  }
  async function importReading(e) {
    if (inFlight) return;
    const file = e.target.files?.[0];
    if (!file) return;
    setPending(true);
    try {
      if (file.size > 10_000_000) throw new Error("独立解读文件超过10MB。");
      const next = await prepareIndependentImport(await file.text(), records());
      if (!save(next.records)) return;
      const id = currentId();
      const updated = next.records.find((record) => record.id === id);
      if (updated) {
        const audit = await verifyQimenRecord(updated);
        if (currentId() === id) setAuditState(audit);
      }
      setNotice(
        `独立解读已追加${next.added}条，跳过相同的${next.duplicates}条；原报告保留，不自动计准确率。`,
      );
    } catch (e) {
      setNotice(e.message);
    } finally {
      setPending(false);
      e.target.value = "";
    }
  }

  return (
    <>
      <div
        data-s-qimenworkbench=""
        data-page-shell=""
        class="qimen-workbench qm-workspace"
      >
        <header class={["qm-masthead", sx.masthead]}>
          <h1>
            <svg
              width="40"
              height="40"
              viewBox="0 0 48 48"
              fill="none"
              stroke="currentColor"
              stroke-width=".9"
              aria-hidden="true"
            >
              <circle cx="24" cy="24" r="21" stroke-opacity=".48" />
              <circle cx="24" cy="24" r="18.5" stroke-dasharray=".9 2" />
              <path d="M12 12h24v24H12zM20 12v24M28 12v24M12 20h24M12 28h24" />
              <path d="m24 3 21 21-21 21L3 24z" stroke-opacity=".5" />
              <path
                d="m24 21 3 3-3 3-3-3zM22 3l2-2 2 2-2 2zM22 45l2-2 2 2-2 2zM1 24l2-2 2 2-2 2zM43 24l2-2 2 2-2 2z"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            奇门遁甲
          </h1>
          <div class="qm-inline-actions">
            <button
              aria-pressed={tab() === "records" ? "true" : "false"}
              onClick={() => chooseTab("records")}
            >
              研习档案 <Show when={records().length}>{records().length}</Show>
            </button>
            <button
              aria-pressed={tab() === "rules" ? "true" : "false"}
              onClick={() => chooseTab("rules")}
            >
              规则与验证
            </button>
          </div>
        </header>
        <nav
          ref={(el) => {
            steps = el;
          }}
          aria-label="奇门工作区"
          class={["qm-tabs", sx.tabs]}
        >
          <button
            aria-current={tab() === "ask" ? "step" : undefined}
            onClick={() => chooseTab("ask")}
          >
            <span>01</span> 问事
          </button>
          <button
            disabled={!chart()}
            aria-current={tab() === "chart" ? "step" : undefined}
            onClick={() => chooseTab("chart")}
          >
            <span>02</span> 解读
          </button>
          <button
            aria-current={
              tab() === "review" || tab() === "records" ? "step" : undefined
            }
            onClick={() => chooseTab(chart() ? "review" : "records")}
          >
            <span>03</span> 回看
          </button>
        </nav>
        <Show when={!QIMEN_CAST_ENABLED}>
          <p data-s-qimenworkbench="" role="status" class="qm-notice">
            {QIMEN_PAUSED_MESSAGE}{" "}
            <button
              data-s-qimenworkbench=""
              class="origin-link"
              onClick={() => {
                chooseTab("records");
              }}
            >
              {"查看历史档案"}
            </button>
          </p>
        </Show>
        <Show when={notice() && tab() !== "review"}>
          <p data-s-qimenworkbench="" role="status" class="qm-notice">
            {notice()}
          </p>
        </Show>
        <Show when={tab() === "ask" && !QIMEN_CAST_ENABLED}>
          <section
            data-s-qimenworkbench=""
            aria-labelledby="qm-paused-title"
            class={["qm-casting-paused", sx.qmCastingPaused]}
          >
            <span data-s-qimenworkbench="" class="origin-eyebrow">
              {"奇门研习"}
            </span>
            <h2 data-s-qimenworkbench="" id="qm-paused-title">
              {"起卦暂时关闭。"}
            </h2>
            <p data-s-qimenworkbench="">
              {"已有档案、原始报告与规则资料仍可查阅。"}
            </p>
            <div data-s-qimenworkbench="">
              <button
                data-s-qimenworkbench=""
                class="origin-gold-button"
                onClick={() => {
                  chooseTab("records");
                }}
              >
                {"查看历史档案"}
              </button>
              <button
                data-s-qimenworkbench=""
                class="origin-link"
                onClick={() => {
                  chooseTab("rules");
                }}
              >
                {"查看规则与验证"}
              </button>
            </div>
          </section>
        </Show>
        <Show when={QIMEN_CAST_ENABLED}>
          <div
            data-s-qimenworkbench=""
            style={{ display: tab() === "ask" ? undefined : "none" }}
          >
            <div
              data-s-qimenworkbench=""
              role="group"
              aria-label="提问方式"
              class={["qm-modes", sx.qmModes]}
            >
              <span>{guided() ? "一次问一件事" : "自定义研习"}</span>
              <button
                type="button"
                disabled={busy()}
                onClick={() => {
                  setGuided((value) => !value);
                  setError("");
                  setNotice("");
                }}
              >
                {guided() ? "自定义研习 ↗" : "返回生活解读 ↗"}
              </button>
            </div>
            <div style={{ display: guided() ? "contents" : "none" }}>
              <QimenLifeForm
                subject={props.subject}
                question={props.question}
                startCase={
                  props.startCase ??
                  (props.startOffer
                    ? {
                        topicId: "job",
                        stepId: "offer",
                        evidence: "verbal",
                      }
                    : undefined)
                }
                resetVersion={resetVersion()}
                now={now}
                busy={busy()}
                error={error()}
                onError={setError}
                onEdit={() => {
                  setError("");
                }}
                onSubmit={build}
              />
            </div>
            <section
              data-s-qimenworkbench=""
              style={{ display: !guided() ? undefined : "none" }}
              class="qm-ask"
            >
              <div data-s-qimenworkbench="" class="qm-form-intro">
                <span data-s-qimenworkbench="" class="origin-eyebrow">
                  {"01 / 确认同一件事"}
                </span>
                <h2 data-s-qimenworkbench="">
                  {"你问的，"}
                  <br data-s-qimenworkbench="" />
                  {"就是要回答的。"}
                </h2>
                <p data-s-qimenworkbench="">
                  {"谁问、问谁、什么事、何时为限。"}
                  <br data-s-qimenworkbench="" />
                  {"每一个问题，都保留原来的意思。"}
                </p>
                <div data-s-qimenworkbench="" class="qm-honest-note">
                  <b data-s-qimenworkbench="">{"当前开放范围"}</b>
                  <p data-s-qimenworkbench="">
                    {
                      "可查看基础盘、刑支与三奇入墓等条件、固定版本原文和外部核对结果。原始报告封存，回访追加；限定求职及借贷追讨组合可给待验证倾向，具体日期与其余综合判断仍待核。"
                    }
                  </p>
                  <button
                    data-s-qimenworkbench=""
                    class="origin-link"
                    onClick={() => {
                      chooseTab("rules");
                    }}
                  >
                    {"查看已实现的规则 "}
                    <ArrowUpRight
                      scope={{ "data-s-qimenworkbench": "" }}
                      size={14}
                    />
                  </button>
                </div>
              </div>
              <form
                data-s-qimenworkbench=""
                class="qm-case-form"
                onSubmit={($event) => {
                  $event.preventDefault();
                  void build({
                    ...snapshot(form),
                    timePrecision: timePrecision(),
                  });
                }}
              >
                <div data-s-qimenworkbench="" class="qm-form-row">
                  <label data-s-qimenworkbench="">
                    {"求测人"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.asker}
                      maxlength="60"
                      required={true}
                      placeholder="本人或明确的求测角色"
                      onInput={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.asker = value;
                        });
                      }}
                    />
                  </label>
                  <label data-s-qimenworkbench="">
                    {"相关方"}
                    <span data-s-qimenworkbench="">{"选填"}</span>
                    <input
                      data-s-qimenworkbench=""
                      value={form.subject}
                      maxlength="100"
                      placeholder="对方公司、招聘方等角色"
                      onInput={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.subject = value;
                        });
                      }}
                    />
                  </label>
                </div>
                <label data-s-qimenworkbench="">
                  {"记录用途"}
                  <select
                    data-s-qimenworkbench=""
                    value={form.purpose}
                    onChange={($event) => {
                      const value = $event.currentTarget.value;
                      setForm((draft) => {
                        draft.purpose = value;
                      });
                    }}
                  >
                    <option data-s-qimenworkbench="">{"研习记录"}</option>
                    <option data-s-qimenworkbench="">{"前瞻观察"}</option>
                    <option data-s-qimenworkbench="">{"回顾研读"}</option>
                    <option data-s-qimenworkbench="">{"界面测试"}</option>
                  </select>
                  <span data-s-qimenworkbench="">
                    {"前瞻观察须在结果未知时记录；测试例不纳入后续验证。"}
                  </span>
                </label>
                <label data-s-qimenworkbench="">
                  {"所问事项"}
                  <select
                    data-s-qimenworkbench=""
                    value={form.category}
                    onChange={($event) => {
                      const value = $event.currentTarget.value;
                      setForm((draft) => {
                        draft.category = value;
                        draft.methodCase = "";
                        draft.natalGz = "";
                      });
                    }}
                  >
                    <option data-s-qimenworkbench="">{"回款"}</option>
                    <option data-s-qimenworkbench="">{"求职"}</option>
                    <option data-s-qimenworkbench="">{"合作"}</option>
                    <option data-s-qimenworkbench="">{"其他"}</option>
                  </select>
                </label>
                <p data-s-qimenworkbench="" class="qm-field-hint">
                  {categoryPrompts[form.category]}
                </p>
                <Show when={methodCases().length}>
                  <label data-s-qimenworkbench="">
                    {"具体事项类型"}
                    <select
                      data-s-qimenworkbench=""
                      ref={selectValue(() => form.methodCase)}
                      onChange={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.methodCase = value;
                          if (value !== "civil-job-self") draft.natalGz = "";
                        });
                      }}
                    >
                      <option data-s-qimenworkbench="" value="">
                        {"尚未明确，或属于其他类型"}
                      </option>
                      <For each={methodCases()}>
                        {(m) => (
                          <option data-s-qimenworkbench="" value={m.id}>
                            {m.label}
                          </option>
                        )}
                      </For>
                    </select>
                    <span data-s-qimenworkbench="">
                      {
                        "匹配时可查看教材取用与宫位关系；不同业务环节不自动套用。"
                      }
                    </span>
                  </label>
                </Show>
                <Show when={form.methodCase === "civil-job-self"}>
                  <label data-s-qimenworkbench="">
                    {"本人出生年干支"}
                    <span data-s-qimenworkbench="">{"选填"}</span>
                    <select
                      data-s-qimenworkbench=""
                      value={form.natalGz}
                      onChange={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.natalGz = value;
                        });
                      }}
                    >
                      <option data-s-qimenworkbench="" value="">
                        {"不确定或暂不提供"}
                      </option>
                      <For each={QIMEN_NATAL_GANZHI}>
                        {(gz) => (
                          <option data-s-qimenworkbench="" value={gz}>
                            {gz}
                          </option>
                        )}
                      </For>
                    </select>
                    <span data-s-qimenworkbench="">
                      {
                        "已知时填写，用于年命观察路径；与日干观察同一人。不确定可留空，不按生肖猜填。"
                      }
                    </span>
                  </label>
                </Show>
                <label data-s-qimenworkbench="">
                  {"逐项问题"}
                  <span data-s-qimenworkbench="">{"每行一个，最多八项"}</span>
                  <textarea
                    data-s-qimenworkbench=""
                    value={form.questions}
                    maxlength="1600"
                    rows="4"
                    required={true}
                    placeholder={formPrompts().questions}
                    onInput={($event) => {
                      updateQuestions($event.currentTarget.value);
                    }}
                  />
                </label>
                <Show when={form.methodCase === "joint-business"}>
                  <QimenPartnerQuestionCheck questions={formQuestions()} />
                </Show>
                <label data-s-qimenworkbench="">
                  {"当前进展与已知事实"}
                  <span data-s-qimenworkbench="">
                    {"选填；作为背景记录，不计入预测命中"}
                  </span>
                  <textarea
                    data-s-qimenworkbench=""
                    value={form.situation}
                    maxlength="1600"
                    rows="2"
                    placeholder={formPrompts().situation}
                    onInput={($event) => {
                      const value = $event.currentTarget.value;
                      setForm((draft) => {
                        draft.situation = value;
                      });
                    }}
                  />
                </label>
                <label data-s-qimenworkbench="">
                  {"起局时间精度"}
                  <select
                    data-s-qimenworkbench=""
                    value={timePrecision()}
                    onChange={($event) => {
                      changePrecision($event.currentTarget.value);
                    }}
                  >
                    <option data-s-qimenworkbench="" value="minute">
                      {"只确定到分钟"}
                    </option>
                    <option data-s-qimenworkbench="" value="second">
                      {"已核实到秒"}
                    </option>
                  </select>
                </label>
                <div data-s-qimenworkbench="" class="qm-form-row">
                  <label data-s-qimenworkbench="">
                    {"起局时间 · 北京时间"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.date}
                      type="datetime-local"
                      step={timePrecision() === "second" ? 1 : 60}
                      min="1901-01-01T00:00"
                      max="2099-12-31T23:59:59"
                      required={true}
                      onInput={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.date = value;
                        });
                      }}
                    />
                  </label>
                  <label data-s-qimenworkbench="">
                    {"判断截止日期"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.deadline}
                      type="date"
                      required={true}
                      onInput={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.deadline = value;
                        });
                      }}
                    />
                  </label>
                </div>
                <p data-s-qimenworkbench="" class="qm-method-scope">
                  {
                    "只知分钟时不必补猜秒数；若这一分钟内交节，会保留暂定盘并提示核实。"
                  }
                </p>
                <label data-s-qimenworkbench="">
                  {"怎样算成功？"}
                  <input
                    data-s-qimenworkbench=""
                    value={form.success}
                    maxlength="240"
                    required={true}
                    placeholder={formPrompts().success}
                    aria-describedby="qm-success-hint"
                    onInput={($event) => {
                      const value = $event.currentTarget.value;
                      setForm((draft) => {
                        draft.success = value;
                      });
                    }}
                  />
                </label>
                <p
                  data-s-qimenworkbench=""
                  id="qm-success-hint"
                  class="qm-field-hint"
                >
                  {formPrompts().hint}
                </p>
                <Show when={formQuestions().length > 1}>
                  <details data-s-qimenworkbench="" class="qm-criteria">
                    <summary data-s-qimenworkbench="">
                      {"逐题成功标准（可选）"}
                    </summary>
                    <p data-s-qimenworkbench="" class="qm-field-hint">
                      {
                        "留空沿用上面的共用标准。部分回收、全额回收等目标不同时，请分别填写。修改题目或顺序后，请重新核对对应标准。"
                      }
                    </p>
                    <For each={form.questionCriteria}>
                      {(row) => (
                        <label data-s-qimenworkbench="">
                          {"第"}
                          {row.index}
                          {"题成功标准"}
                          <span data-s-qimenworkbench="">{row.question}</span>
                          <input
                            data-s-qimenworkbench=""
                            value={row.success}
                            maxlength="240"
                            placeholder="留空沿用共用标准"
                            onInput={($event) => {
                              const value = $event.currentTarget.value;
                              setForm((draft) => {
                                draft.questionCriteria[row.index - 1].success =
                                  value;
                              });
                            }}
                          />
                        </label>
                      )}
                    </For>
                  </details>
                </Show>
                <label data-s-qimenworkbench="" class="qm-checkbox">
                  <input
                    data-s-qimenworkbench=""
                    checked={form.progressChanged}
                    type="checkbox"
                    onChange={($event) => {
                      const value = $event.currentTarget.checked;
                      setForm((draft) => {
                        draft.progressChanged = value;
                      });
                    }}
                  />
                  {"同一事项有实质进展或资料更正，需要另立记录"}
                </label>
                <Show when={form.progressChanged}>
                  <label data-s-qimenworkbench="">
                    {"新进展或更正说明"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.progressNote}
                      maxlength="500"
                      required={true}
                      placeholder="说明新事实或更正内容，原始记录仍保留。"
                      onInput={($event) => {
                        const value = $event.currentTarget.value;
                        setForm((draft) => {
                          draft.progressNote = value;
                        });
                      }}
                    />
                  </label>
                </Show>
                <details data-s-qimenworkbench="" class="qm-inline-rules">
                  <summary data-s-qimenworkbench="">
                    {profile.name}
                    {" · "}
                    {profile.zone}{" "}
                    <ChevronDown
                      scope={{ "data-s-qimenworkbench": "" }}
                      size={13}
                    />
                  </summary>
                  <p data-s-qimenworkbench="">
                    {profile.dayBoundary}
                    {"；交节按实际时刻；符头分元；"}
                    {profile.center}
                    {"。本版不混用飞盘、置闰或茅山定局。"}
                  </p>
                </details>
                <Show when={error()}>
                  <p data-s-qimenworkbench="" role="alert" class="qm-error">
                    {error()}
                  </p>
                </Show>
                <button
                  data-s-qimenworkbench=""
                  type="submit"
                  disabled={busy()}
                  class="origin-gold-button"
                >
                  {busy() ? "正在封存" : "确认问题，起局"}{" "}
                  <ArrowUpRight
                    scope={{ "data-s-qimenworkbench": "" }}
                    size={17}
                  />
                </button>
                <p data-s-qimenworkbench="" class="qm-field-hint">
                  {"在本机计算与保存；可导出原问题、完整盘面、版本和回访。"}
                </p>
              </form>
            </section>
          </div>
        </Show>
        <Show when={(tab() === "chart" || tab() === "review") && chart()}>
          <section
            data-s-qimenworkbench=""
            id="qimen-output"
            class="qm-output"
            style={{ display: tab() === "chart" ? undefined : "none" }}
          >
            <Show
              when={report().life}
              fallback={
                <QimenPlainReport report={report()} onExport={exportReport} />
              }
            >
              <QimenLifeReport
                onPractice={props.onReview}
                report={report()}
                onLocate={locatePalace}
                perspectives={
                  report().caseInfo.life?.topicId &&
                  props.renderPerspectives?.(
                    report().caseInfo.life.topicId,
                    currentId(),
                    report().caseInfo.life.originalQuestion ||
                      report().caseInfo.questions,
                    {
                      topicId: report().caseInfo.life.topicId,
                      stepId: report().caseInfo.life.stepId,
                      evidence: report().caseInfo.life.evidence,
                    },
                  )
                }
                onReview={() => chooseTab("review")}
                reviewLabel={
                  hasQimenFeedback(currentRecord())
                    ? "查看进展 · " + reviewLabel(currentRecord())
                    : "记录进展"
                }
                onExport={exportReport}
                onAgain={() => {
                  chooseTab("ask");
                }}
              />
            </Show>
            <details
              data-s-qimenworkbench=""
              ref={(el) => {
                professional = el;
              }}
              open={!report().questions.some((q) => q.plainAnswer)}
              class={["qm-professional-report", sx.qmProfessionalReport]}
            >
              <summary data-s-qimenworkbench="">
                {"查看排盘、规则与逐项专业依据"}
              </summary>
              <Show when={report().caseInfo.natalGz}>
                <p data-s-qimenworkbench="" class="qm-tiny">
                  {"本人出生年干支："}
                  {report().caseInfo.natalGz}
                  {" · 年命与日干观察同一求职者。"}
                </p>
              </Show>
              <QimenEvidence
                chart={chart()}
                report={report()}
                audit={auditState()}
                record={currentRecord()}
              />
              <Show when={chart().starFuyin || chart().doorFuyin}>
                <p data-s-qimenworkbench="" class="qm-state-line">
                  {[
                    chart().starFuyin ? "九星伏吟" : "",
                    chart().doorFuyin ? "八门伏吟" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  {" · 位置状态，不单独判断成败"}
                </p>
              </Show>
              <div data-s-qimenworkbench="" class="qm-result-heading">
                <div data-s-qimenworkbench="">
                  <span data-s-qimenworkbench="" class="origin-eyebrow">
                    {"02 / 可复核的盘面"}
                  </span>
                  <h2 data-s-qimenworkbench="">
                    {chart().dun}
                    {"遁"}
                    {chart().ju}
                    {"局 "}
                    <span data-s-qimenworkbench="">
                      {chart().term}
                      {" · "}
                      {chart().yuan}
                      {"元"}
                    </span>
                  </h2>
                  <p data-s-qimenworkbench="">
                    {chart().input.replace("T", " ")}
                    {" 北京时间 · "}
                    {chart().yearGz} {chart().monthGz} {chart().dayGz}{" "}
                    {chart().hourGz}
                  </p>
                </div>
                <button
                  data-s-qimenworkbench=""
                  class="origin-link"
                  onClick={exportReport}
                >
                  <Download scope={{ "data-s-qimenworkbench": "" }} size={15} />
                  {" 导出本局"}
                </button>
              </div>
              <div data-s-qimenworkbench="" class="qm-chart-layout">
                <div data-s-qimenworkbench="">
                  <div data-s-qimenworkbench="" class="qm-chart-caption">
                    <span data-s-qimenworkbench="">
                      {"上南 · 下北 · 左东 · 右西"}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"时旬空 "}
                      {chart().voids}
                    </span>
                  </div>
                  <div data-s-qimenworkbench="" class="qm-nine-grid">
                    <For each={GRID}>
                      {(n) => (
                        <button
                          data-s-qimenworkbench=""
                          aria-label={chart().cells[n].name + "宫"}
                          aria-pressed={selected() === n ? "true" : "false"}
                          class={{
                            chosen: selected() === n,
                            central: n === 5,
                            chief: chart().chief.starTarget === n,
                          }}
                          onClick={() => {
                            setSelected(n);
                          }}
                        >
                          <span data-s-qimenworkbench="" class="qm-cell-top">
                            <span data-s-qimenworkbench="">
                              {chart().cells[n].spirit || "中宫"}
                            </span>
                            <small data-s-qimenworkbench="">
                              {chart().cells[n].name}
                            </small>
                          </span>
                          <Show
                            when={n !== 5}
                            fallback={
                              <Group>
                                <strong data-s-qimenworkbench="">{"五"}</strong>
                                <span
                                  data-s-qimenworkbench=""
                                  class="qm-cell-door"
                                >
                                  {"地 "}
                                  {chart().earth[5]}
                                </span>
                                <small data-s-qimenworkbench="">
                                  {"天禽随芮 · 中五寄坤"}
                                </small>
                              </Group>
                            }
                          >
                            <Group>
                              <strong data-s-qimenworkbench="">
                                {chart().cells[n].star}
                                <Show when={chart().cells[n].companion}>
                                  <small data-s-qimenworkbench="">
                                    {"· 禽"}
                                  </small>
                                </Show>
                              </strong>
                              <span
                                data-s-qimenworkbench=""
                                class="qm-cell-door"
                              >
                                {chart().cells[n].door}
                                {"门"}
                              </span>
                              <span
                                data-s-qimenworkbench=""
                                class="qm-cell-stems"
                              >
                                <span data-s-qimenworkbench="">
                                  <i data-s-qimenworkbench="">{"天"}</i>
                                  {chart().cells[n].heaven}
                                  <Show when={chart().cells[n].heavenExtra}>
                                    <small data-s-qimenworkbench="">
                                      {chart().cells[n].heavenExtra}
                                      {"寄"}
                                    </small>
                                  </Show>
                                </span>
                                <span data-s-qimenworkbench="">
                                  <i data-s-qimenworkbench="">{"地"}</i>
                                  {chart().cells[n].earth}
                                  <Show when={chart().cells[n].earthExtra}>
                                    <small data-s-qimenworkbench="">
                                      {chart().cells[n].earthExtra}
                                      {"寄"}
                                    </small>
                                  </Show>
                                </span>
                              </span>
                              <span
                                data-s-qimenworkbench=""
                                class="qm-cell-flags"
                              >
                                {chart().cells[n].flags.join(" · ") || "—"}
                              </span>
                            </Group>
                          </Show>
                        </button>
                      )}
                    </For>
                  </div>
                  <div data-s-qimenworkbench="" class="qm-chief-strip">
                    <span data-s-qimenworkbench="">
                      {"值符 "}
                      {chart().chief.star}
                      {" → "}
                      {PALACES[chart().chief.starTarget].name}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"值使 "}
                      {chart().chief.door}
                      {"门 → "}
                      {PALACES[chart().chief.doorTarget].name}
                    </span>
                  </div>
                </div>
                <aside data-s-qimenworkbench="" class="qm-palace-reading">
                  <span data-s-qimenworkbench="" class="origin-eyebrow">
                    {"点击九宫，逐层查看"}
                  </span>
                  <h3 data-s-qimenworkbench="">
                    {currentCell().name}
                    {"宫"}
                    <span data-s-qimenworkbench="">
                      {currentCell().direction}
                      {" · "}
                      {currentCell().element}
                    </span>
                  </h3>
                  <h4 data-s-qimenworkbench="">{"盘面事实"}</h4>
                  <p data-s-qimenworkbench="">{palaceReading().facts}</p>
                  <h4 data-s-qimenworkbench="">{"星门结构"}</h4>
                  <p data-s-qimenworkbench="">{palaceReading().structure}</p>
                  <h4 data-s-qimenworkbench="">{"需要一并检查"}</h4>
                  <p data-s-qimenworkbench="">{palaceReading().caution}</p>
                  <p data-s-qimenworkbench="" class="qm-tiny">
                    {
                      "星门五行及本位解释属于传统符号阅读，不能据此确认现实事件。"
                    }
                  </p>
                </aside>
              </div>
              <details data-s-qimenworkbench="" class="qm-calculation">
                <summary data-s-qimenworkbench="">
                  {"起局过程与规则出处 "}
                  <ChevronDown
                    scope={{ "data-s-qimenworkbench": "" }}
                    size={15}
                  />
                </summary>
                <ol data-s-qimenworkbench="">
                  <For each={chart().steps}>
                    {(step, i) => (
                      <li data-s-qimenworkbench="">
                        <span data-s-qimenworkbench="">
                          {"0"}
                          {i() + 1}
                        </span>
                        <p data-s-qimenworkbench="">
                          {step.text}{" "}
                          <a
                            data-s-qimenworkbench=""
                            href={sources.find((s) => s.id === step.id)?.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {"["}
                            {step.id}
                            {"]"}
                          </a>
                        </p>
                      </li>
                    )}
                  </For>
                </ol>
                <p data-s-qimenworkbench="" class="qm-tiny">
                  {"规则版本 "}
                  {chart().profile}
                  {" · "}
                  {chart().calendarVersion}
                  {"；交节与日界需与同口径排盘交叉复核。"}
                </p>
              </details>
              <Show when={report()}>
                <div data-s-qimenworkbench="" class="qm-report">
                  <header data-s-qimenworkbench="">
                    <span data-s-qimenworkbench="" class="origin-eyebrow">
                      {"03 / 按原问题逐项回答"}
                    </span>
                    <h2 data-s-qimenworkbench="">{"所问不变，依据分明。"}</h2>
                  </header>
                  <div data-s-qimenworkbench="" class="qm-case-confirm">
                    <span data-s-qimenworkbench="">
                      {"求测人："}
                      {report().caseInfo.asker}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"相关方："}
                      {report().caseInfo.subject || "未提供"}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"期限："}
                      {report().caseInfo.deadline}
                    </span>
                    <p data-s-qimenworkbench="">
                      {"成功标准："}
                      {report().caseInfo.success}
                    </p>
                    <Show when={report().caseInfo.situation}>
                      <p data-s-qimenworkbench="">
                        {"已知事实："}
                        {report().caseInfo.situation}
                      </p>
                    </Show>
                  </div>
                  <For each={report().questions}>
                    {(item) => (
                      <article data-s-qimenworkbench="" class="qm-answer">
                        <span data-s-qimenworkbench="" class="origin-eyebrow">
                          {"问题 0"}
                          {item.index}
                        </span>
                        <h3 data-s-qimenworkbench="">{item.question}</h3>
                        <Show when={item.successCriterion}>
                          <p data-s-qimenworkbench="">
                            {"本题成功标准："}
                            {item.successCriterion}
                          </p>
                        </Show>
                        <b data-s-qimenworkbench="">{item.conclusion}</b>
                        <p data-s-qimenworkbench="">{item.answer}</p>
                        <p data-s-qimenworkbench="" class="qm-tiny">
                          {item.timing}
                        </p>
                        <Show when={item.reasoning}>
                          <QimenQuestionReading
                            reading={item.reasoning}
                            assessment={item.ruleAssessment}
                          />
                        </Show>
                      </article>
                    )}
                  </For>
                  <div data-s-qimenworkbench="" class="qm-report-columns">
                    <section data-s-qimenworkbench="">
                      <h3 data-s-qimenworkbench="">{"起局与取用"}</h3>
                      <p data-s-qimenworkbench="">
                        {selectionName("day")}
                        {"："}
                        {report()
                          .selection.dayPalaces.map(
                            (n) => PALACES[n].name + "宫",
                          )
                          .join("、")}
                        {"；"}
                        {selectionName("hour")}
                        {"："}
                        {report()
                          .selection.hourPalaces.map(
                            (n) => PALACES[n].name + "宫",
                          )
                          .join("、")}
                        {"。"}
                      </p>
                      <p data-s-qimenworkbench="">{report().selection.note}</p>
                    </section>
                    <section data-s-qimenworkbench="">
                      <h3 data-s-qimenworkbench="">{"结构与相反信息"}</h3>
                      <p data-s-qimenworkbench="">
                        {report().relation}
                        {"相生相克本身不等于成功或失败。"}
                      </p>
                      <p data-s-qimenworkbench="">
                        {report().contrary.length
                          ? report().contrary.join("；")
                          : "基础观察宫未触发本版已实现的位置标记；这不代表已覆盖全部条件。"}
                      </p>
                    </section>
                  </div>
                  <Show when={report().modernStudy}>
                    <QimenModernStudy study={report().modernStudy} />
                  </Show>
                  <QimenIndependentReadings record={currentRecord()} />
                  <QimenRuleAssessmentReview record={currentRecord()} />
                  <section data-s-qimenworkbench="" class="qm-action-note">
                    <h3 data-s-qimenworkbench="">{"应期、条件与行动参考"}</h3>
                    <p data-s-qimenworkbench="">
                      {categoryPrompts[report().caseInfo.category]}
                    </p>
                    <p data-s-qimenworkbench="">
                      {
                        "先以现实凭证核对以上成功标准。当前尚未核齐应期方法的采用条件，不硬报日期，也不将未回答的问题算作命中。"
                      }
                    </p>
                    <p data-s-qimenworkbench="" class="qm-tiny">
                      {report().boundary}
                    </p>
                  </section>
                </div>
              </Show>
            </details>
            <Show when={!report().life}>
              <button
                type="button"
                class="origin-link qm-review-link"
                onClick={() => chooseTab("review")}
              >
                记录进展 →
              </button>
            </Show>
          </section>
          <div style={{ display: tab() === "review" ? undefined : "none" }}>
            <Show
              when={isLifeReview(report())}
              fallback={
                <section data-s-qimenworkbench="" class="qm-feedback">
                  <div data-s-qimenworkbench="">
                    <span data-s-qimenworkbench="" class="origin-eyebrow">
                      {"03 / 结果发生后，再回看"}
                    </span>
                    <h3 data-s-qimenworkbench="">{"把真实结果留下来。"}</h3>
                    <p data-s-qimenworkbench="">
                      {"结果和时间分开记录。"}
                      {report().questions.some((q) => q.ruleAssessment?.issued)
                        ? "本报告含待验证的传统规则倾向，真实事前记录与结果仍需独立核实。"
                        : "本报告未形成已登记的事件预测。"}
                      {"独立解读另行封存核验，不自动计算准确率。"}
                    </p>
                  </div>
                  <div data-s-qimenworkbench="">
                    <div data-s-qimenworkbench="" class="qm-form-row">
                      <label data-s-qimenworkbench="">
                        {"事项实际结果"}
                        <select
                          data-s-qimenworkbench=""
                          value={feedback.result}
                          onChange={($event) => {
                            const value = $event.currentTarget.value;
                            setFeedback((draft) => {
                              draft.result = value;
                            });
                          }}
                        >
                          <option data-s-qimenworkbench="">{"未到期"}</option>
                          <option data-s-qimenworkbench="">
                            {"按期全部达成"}
                          </option>
                          <option data-s-qimenworkbench="">{"部分达成"}</option>
                          <option data-s-qimenworkbench="">{"未达成"}</option>
                          <option data-s-qimenworkbench="">{"无法核实"}</option>
                        </select>
                      </label>
                      <label data-s-qimenworkbench="">
                        {"时间结果"}
                        <select
                          data-s-qimenworkbench=""
                          value={feedback.timing}
                          onChange={($event) => {
                            const value = $event.currentTarget.value;
                            setFeedback((draft) => {
                              draft.timing = value;
                            });
                          }}
                        >
                          <option data-s-qimenworkbench="">{"未核实"}</option>
                          <option data-s-qimenworkbench="">{"期限内"}</option>
                          <option data-s-qimenworkbench="">{"超过期限"}</option>
                          <option data-s-qimenworkbench="">{"尚未发生"}</option>
                        </select>
                      </label>
                    </div>
                    <label data-s-qimenworkbench="">
                      {"实际发生日期"}
                      <input
                        data-s-qimenworkbench=""
                        value={feedback.actualDate}
                        type="date"
                        onInput={($event) => {
                          const value = $event.currentTarget.value;
                          setFeedback((draft) => {
                            draft.actualDate = value;
                          });
                        }}
                      />
                    </label>
                    <label data-s-qimenworkbench="">
                      {"实际结果与凭证摘要"}
                      <textarea
                        data-s-qimenworkbench=""
                        value={feedback.actual}
                        maxlength="2000"
                        rows="3"
                        placeholder="记录实际到账、书面通知等；背景中已知的信息不计命中。"
                        onInput={($event) => {
                          const value = $event.currentTarget.value;
                          setFeedback((draft) => {
                            draft.actual = value;
                          });
                        }}
                      />
                    </label>
                    <QimenQuestionFeedback
                      results={feedback.questionResults}
                      onChange={(index, update) =>
                        setFeedback((draft) => {
                          const answer = draft.questionResults?.answers[index];
                          if (answer) update(answer);
                        })
                      }
                      questions={report().questions}
                    />
                    <button
                      data-s-qimenworkbench=""
                      disabled={busy()}
                      class="origin-link"
                      onClick={saveFeedback}
                    >
                      <Check
                        scope={{ "data-s-qimenworkbench": "" }}
                        size={16}
                      />
                      {" 保存回访"}
                    </button>
                    <p role="status">{notice()}</p>
                    <button
                      type="button"
                      class="origin-link"
                      onClick={() => chooseTab("chart")}
                    >
                      返回解读
                    </button>
                  </div>
                </section>
              }
            >
              <QimenLifeReview
                record={currentRecord()}
                answer={feedback.questionResults.answers[0]}
                busy={busy()}
                now={now}
                status={notice()}
                onRead={() => chooseTab("chart")}
                onArchive={() => chooseTab("records")}
                onSave={saveFeedback}
                onChange={(update) => {
                  setNotice("");
                  setFeedback((draft) =>
                    update(draft.questionResults.answers[0]),
                  );
                }}
              />
            </Show>
          </div>
        </Show>
        <Show when={tab() === "rules"}>
          <QimenEvidence mode="rules" />
        </Show>
        <Show when={tab() === "records"}>
          <section data-s-qimenworkbench="" class="qm-records">
            <h2>研习档案</h2>
            <p>保存在当前浏览器。打开记录可回看原局、解读和后续进展。</p>
            <details class="qm-tools">
              <summary>导入、导出与核验工具</summary>
              <div data-s-qimenworkbench="" class="qm-archive-actions">
                <button
                  data-s-qimenworkbench=""
                  class="origin-link"
                  onClick={exportArchive}
                >
                  <Download scope={{ "data-s-qimenworkbench": "" }} size={15} />
                  {" 导出全部档案"}
                </button>
                <button
                  data-s-qimenworkbench=""
                  disabled={busy()}
                  class="origin-link"
                  onClick={() => {
                    importFile.click();
                  }}
                >
                  <Upload scope={{ "data-s-qimenworkbench": "" }} size={15} />
                  {" 导入并核验"}
                </button>
                <button
                  data-s-qimenworkbench=""
                  disabled={busy() || !records().length}
                  class="origin-link"
                  onClick={exportMasked}
                >
                  <Download scope={{ "data-s-qimenworkbench": "" }} size={15} />
                  {" 导出无结果研读包"}
                </button>
                <input
                  data-s-qimenworkbench=""
                  ref={(el) => {
                    importFile = el;
                  }}
                  type="file"
                  accept=".json,application/json"
                  hidden={true}
                  onChange={importArchive}
                />
                <button
                  data-s-qimenworkbench=""
                  disabled={busy() || !records().length}
                  class="origin-link"
                  onClick={() => {
                    readingFile.click();
                  }}
                >
                  <Upload scope={{ "data-s-qimenworkbench": "" }} size={15} />
                  {" 导入独立解读"}
                </button>
                <input
                  data-s-qimenworkbench=""
                  ref={(el) => {
                    readingFile = el;
                  }}
                  type="file"
                  accept=".json,application/json"
                  hidden={true}
                  onChange={importReading}
                />
              </div>
              <details
                data-s-qimenworkbench=""
                class={["qm-validation-tools", sx.qmValidationTools]}
              >
                <summary data-s-qimenworkbench="">{"验证准备清单"}</summary>
                <p data-s-qimenworkbench="">
                  {
                    "按保存的方法、版本、目标和逐题标准分组，列出未判断与资料缺项。清单排除测试记录，只供核验准备。预测准确率未验证。"
                  }
                </p>
                <button
                  data-s-qimenworkbench=""
                  disabled={busy() || !records().length}
                  class="origin-link"
                  onClick={exportValidationInventory}
                >
                  <Download scope={{ "data-s-qimenworkbench": "" }} size={15} />
                  {" 导出验证分组清单"}
                </button>
              </details>
              <p data-s-qimenworkbench="" class="qm-tiny">
                {
                  "导入前逐条核验摘要与追加历史，同编号冲突不覆盖。研读包隐藏回访结果；是否为真实前瞻记录，仍需独立核验。"
                }
              </p>
            </details>
            <div data-s-qimenworkbench="" class="qm-record-stats">
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{String(stats().total)}</b>
                {"原始记录"}
              </span>
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{String(stats().awaiting)}</b>
                {"待回访"}
              </span>
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{String(stats().feedback)}</b>
                {"已有结果"}
              </span>
            </div>
            <Show when={records().length}>
              <label class="qm-checkbox qm-filter">
                <input
                  type="checkbox"
                  checked={onlyAwaiting()}
                  onChange={(e) => setOnlyAwaiting(e.currentTarget.checked)}
                />
                只看待回访
              </label>
            </Show>
            <Show when={onlyAwaiting() && !stats().awaiting}>
              <p>当前没有待回访的记录。</p>
            </Show>
            <Show when={!records().length}>
              <p data-s-qimenworkbench="" class="qm-empty">
                {QIMEN_CAST_ENABLED
                  ? "先确认一个问题，完成第一份起局记录。"
                  : "当前浏览器没有历史档案。可导入已导出的档案查看。"}
              </p>
            </Show>
            <For
              each={
                onlyAwaiting() ? records().filter(needsQimenReview) : records()
              }
            >
              {(r) => (
                <button
                  data-s-qimenworkbench=""
                  class="qm-record"
                  onClick={() => {
                    openRecord(r);
                  }}
                >
                  <span data-s-qimenworkbench="">
                    {reviewLabel(r)} ·{" "}
                    {r.report.caseInfo.deadline
                      ? r.report.caseInfo.deadline + " 回看"
                      : "未设回看日期"}
                    {" · "}
                    {reviewReadiness(r).purpose}
                  </span>
                  <h3 data-s-qimenworkbench="">
                    {r.report.life ? r.report.caseInfo.subject + " · " : ""}
                    {r.report.questions[0]?.question}
                  </h3>
                  <small data-s-qimenworkbench="">
                    {r.report.chart.input.replace("T", " ")} 起局 ·{" "}
                    {r.report.reportVersion || "旧版未记录报告版本"}
                    {" · "}
                    {r.report.profile}
                    {" · "}
                    {r.report.chart.dun}
                    {"遁"}
                    {r.report.chart.ju}
                    {"局"}
                  </small>
                  <small data-s-qimenworkbench="">
                    {"求测人："}
                    {r.report.caseInfo.asker}
                    {r.parentId ? " · 有前序记录" : ""}
                  </small>
                  <small data-s-qimenworkbench="" class="qm-record-readiness">
                    {reviewReadiness(r).state}
                  </small>
                  <ArrowUpRight
                    scope={{ "data-s-qimenworkbench": "" }}
                    size={16}
                  />
                </button>
              )}
            </For>
          </section>
        </Show>
        <button
          data-s-qimenworkbench=""
          class="origin-link qm-return"
          onClick={() => {
            props.onHome?.();
          }}
        >
          <ArrowLeft scope={{ "data-s-qimenworkbench": "" }} size={15} />
          {" 返回观易"}
        </button>
      </div>
    </>
  );
}
