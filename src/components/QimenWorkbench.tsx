import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  onMount,
  afterRender,
  onCleanup,
  classes,
  makeEmitter,
  nodeRef,
  bindNode,
} from "../state";
import { sx } from "./QimenWorkbench.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  ArrowUpRight,
  ArrowLeft,
  Download,
  Upload,
  Check,
  ChevronDown,
} from "../icons";
import InkText from "./InkText.tsx";
import {
  QIMEN_CAST_ENABLED,
  QIMEN_PAUSED_MESSAGE,
  assertQimenCastingEnabled,
} from "../availability.js";
import QimenEvidence from "./QimenEvidence.tsx";
import QimenModernStudy from "./QimenModernStudy.tsx";
import QimenQuestionReading from "./QimenQuestionReading.tsx";
import QimenLifeForm from "./QimenLifeForm.tsx";
import QimenLifeReport from "./QimenLifeReport.tsx";
import QimenPlainReport from "./QimenPlainReport.tsx";
import QimenQuestionFeedback from "./QimenQuestionFeedback.tsx";
import QimenPartnerQuestionCheck from "./QimenPartnerQuestionCheck.tsx";
import { feedbackDraft } from "../qimenQuestionResults.js";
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
} from "../qimenAudit";
import { qimenMarkdown } from "../qimenExport";
import {
  prepareQimenImport,
  buildResultMaskedPacket,
  reviewReadiness,
} from "../qimenValidation";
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
} from "../qimen";
import "./QimenWorkbench.css";
export default function QimenWorkbench(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  onMount(() => emit("ready"));
  const guided = cell(true),
    lifeForm = cell(null);
  const tab = cell("ask"),
    selected = cell(5),
    chart = cell(null),
    report = cell(null),
    error = cell(""),
    notice = cell(""),
    currentId = cell(null);
  const busy = cell(false),
    auditState = cell(null),
    importFile = cell(null),
    readingFile = cell(null);
  let openRequest = 0;
  function chooseTab(value) {
    const request = ++openRequest;
    tab.value = value;
    afterRender(() => {
      if (request === openRequest)
        scrollTo(".qm-tabs", {
          offset: -90,
          immediate: true,
        });
    });
  }
  onCleanup(() => {
    openRequest++;
  });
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
  const records = mutableCell(load());
  const currentRecord = derived(
    () => records.value.find((r) => r.id === currentId.value) || null,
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
  const form = mutableCell({
    asker: "自己",
    subject: "",
    purpose: "研习记录",
    category: "回款",
    methodCase: "",
    natalGz: "",
    questions: "",
    questionCriteria: [],
    situation: "",
    date: now(),
    deadline: "",
    success: "",
    progressChanged: false,
    progressNote: "",
  });
  const timePrecision = cell("minute");
  observe(timePrecision, (value) => {
    form.value.date =
      value === "minute"
        ? form.value.date.slice(0, 16)
        : form.value.date.length === 16
          ? form.value.date + ":00"
          : form.value.date;
  });
  const formQuestions = derived(() =>
    parseQimenQuestions(form.value.questions),
  );
  observe(formQuestions, (questions) => {
    form.value.questionCriteria = questions.slice(0, 8).map((question, i) => ({
      index: i + 1,
      question,
      success:
        form.value.questionCriteria.find(
          (r) => r.index === i + 1 && r.question === question,
        )?.success || "",
    }));
  });
  const methodCases = derived(() =>
    MODERN_CASES.filter((x) => x.category === form.value.category),
  );
  const formPrompts = derived(() => {
    if (form.value.methodCase === "debt-collection")
      return {
        questions: "这笔借款能否追回？\n能否全额追回这笔借款？\n何时实际到账？",
        situation: "例如：借款已到期，对方提出还款安排，目前尚未到账。",
        success: "例如：至少有部分借款实际收回；或全部借款到账。",
        hint: "部分回收和全额回收是不同目标，请填写实际要核对的标准。",
      };
    if (form.value.category === "求职")
      return {
        questions:
          "能否取得这份文职工作？\n何时取得这份工作？\n能否收到书面录用？",
        situation:
          "例如：正在应聘所问岗位，目前进行到第二轮沟通，尚无明确结果。",
        success: "例如：取得所问的这份文职工作。",
        hint: "取得工作、收到书面通知、实际入职请分别界定。",
      };
    if (form.value.category === "合作")
      return {
        questions:
          "合伙经营对我方有利吗？\n这次经营能否让我获利？\n能否签订合作合同？",
        situation: "例如：已明确双方投入和分工，尚未开始实际经营。",
        success: "例如：本次合作实际获得利润，收入超过成本。",
        hint: "签约、交付、收款与经营利润是不同目标。",
      };
    if (form.value.category === "回款")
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
  observe(
    () => form.value.category,
    () => {
      form.value.methodCase = "";
    },
  );
  observe(
    () => form.value.methodCase,
    (value) => {
      if (value !== "civil-job-self") form.value.natalGz = "";
    },
  );
  const feedback = mutableCell({
    result: "未到期",
    actual: "",
    actualDate: "",
    timing: "未核实",
  });
  const currentCell = derived(() => chart.value?.cells[selected.value]);
  const palaceReading = derived(() =>
    currentCell.value ? explainPalace(currentCell.value) : null,
  );
  const professional = cell(null);
  async function locatePalace(number) {
    if (!professional.value || !GRID.includes(number)) return;
    professional.value.open = true;
    selected.value = number;
    await afterRender();
    const target = professional.value?.querySelector(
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
  }
  const stats = derived(() => ({
    total: records.value.length,
    feedback: records.value.filter((r) => r.feedback?.actual).length,
    awaiting: records.value.filter((r) => !r.feedback?.actual).length,
  }));
  const categoryPrompts = {
    回款: "实际到账、全额或部分、截止时间分别确认；付款意愿不等于到账。",
    求职: "面试、书面录用、背调与实际入职分别确认。",
    合作: "意向、签约、履约、验收与最终收益分别确认。",
    其他: "把结果、期限与成功条件写清楚，每行只放一个问题。",
  };
  function selectionName(kind) {
    const s = report.value.selection,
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
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records.value));
      return true;
    } catch {
      notice.value = "浏览器未能保存，当前报告仍可导出。";
      return false;
    }
  }
  async function build(input) {
    if (!QIMEN_CAST_ENABLED) {
      error.value = QIMEN_PAUSED_MESSAGE;
      return;
    }
    assertQimenCastingEnabled();
    if (busy.value) return;
    busy.value = true;
    error.value = "";
    notice.value = "";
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
        old = records.value.find(
          (r) => qimenEventFingerprint(r.report.caseInfo) === fingerprint,
        );
      if (old && !input.progressChanged) {
        const changed =
          (old.report.caseInfo.situation || "") !== (input.situation || "") ||
          Boolean(input.life) !== Boolean(old.report.life) ||
          (old.report.caseInfo.natalGz || "") !== (input.natalGz || "") ||
          (old.report.caseInfo.methodCase || "") !== (input.methodCase || "") ||
          questionCriteriaChanged(old.report.caseInfo, input);
        if (await openRecord(old))
          notice.value = changed
            ? "已打开该事项已有记录；本次资料有变化，未覆盖旧档。如需更正，请返回提问，勾选另存并说明变化。"
            : "已打开同一问题的已有记录，保留该记录的盘面、时间和规则。";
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
      records.value.unshift(record);
      save();
      if (input.life) lifeForm.value?.resetProgress();
      else if (
        form.value.progressChanged === nextReport.caseInfo.progressChanged &&
        form.value.progressNote === nextReport.caseInfo.progressNote
      ) {
        form.value.progressChanged = false;
        form.value.progressNote = "";
      }
      if (request === openRequest) await openRecord(record);
    } catch (e) {
      error.value = e.message;
    } finally {
      busy.value = false;
    }
  }
  async function openRecord(record) {
    const request = ++openRequest;
    try {
      const audit = await verifyQimenRecord(record);
      if (request !== openRequest) return false;
      auditState.value = audit;
      if (audit.status === "invalid") {
        notice.value =
          "档案校验未通过：" +
          audit.reason +
          " 可导出全部档案核查，不覆盖原记录。";
        return false;
      }
      report.value = record.report;
      chart.value = record.report.chart;
      currentId.value = record.id;
      feedback.value = feedbackDraft(record);
      selected.value = chart.value.chief.starTarget;
      tab.value = "chart";
      await afterRender();
      if (request !== openRequest) return false;
      scrollTo("#qimen-output", {
        offset: -90,
        immediate: true,
      });
      return true;
    } catch (e) {
      if (request === openRequest)
        notice.value = "无法打开此记录：" + e.message;
      return false;
    }
  }
  async function saveFeedback() {
    if (busy.value) return;
    busy.value = true;
    const id = currentId.value,
      request = openRequest,
      draft = JSON.parse(JSON.stringify(feedback.value));
    try {
      const record = records.value.find((r) => r.id === id);
      if (!record) return;
      const next = await appendQimenFeedback(record, draft);
      const index = records.value.findIndex((r) => r.id === id);
      if (index < 0) return;
      records.value[index] = next;
      const audit = await verifyQimenRecord(next);
      if (currentId.value === id && request === openRequest) {
        if (JSON.stringify(feedback.value) === JSON.stringify(draft))
          feedback.value = feedbackDraft(next);
        auditState.value = audit;
      }
      if (!save()) return;
      notice.value =
        "回访已追加到历史；原问题和报告未改写。保存后继续编辑的内容仍为未提交草稿。";
    } catch (e) {
      notice.value = e.message;
    } finally {
      busy.value = false;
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
    if (!report.value) return;
    const record = records.value.find((r) => r.id === currentId.value);
    download(
      "观易-奇门-" + report.value.chart.input.slice(0, 10) + ".md",
      qimenMarkdown(report.value, record),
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
          records: records.value,
        },
        null,
        2,
      ),
      "application/json",
    );
  }
  async function importArchive(e) {
    if (busy.value) return;
    const file = e.target.files?.[0];
    if (!file) return;
    busy.value = true;
    try {
      if (file.size > 30_000_000) throw new Error("档案超过30MB，请分批导入。");
      const next = await prepareQimenImport(await file.text(), records.value);
      records.value = next.records;
      if (!save()) return;
      notice.value = `导入${next.added}条，跳过完全相同的${next.duplicates}条${next.legacy ? "；其中" + next.legacy + "条为旧版未封存记录" : ""}。原始版本与历史保留。`;
    } catch (e) {
      notice.value = e.message;
    } finally {
      busy.value = false;
      e.target.value = "";
    }
  }
  async function exportMasked() {
    if (busy.value) return;
    busy.value = true;
    try {
      const packet = await buildResultMaskedPacket(records.value);
      download(
        "观易-无回访结果研读包.json",
        JSON.stringify(packet, null, 2),
        "application/json",
      );
      notice.value = `已导出${packet.cases.length}条研读资料，排除${packet.excludedTests}条界面测试；回访结果未附入。`;
    } catch (e) {
      notice.value = e.message;
    } finally {
      busy.value = false;
    }
  }
  async function exportValidationInventory() {
    if (busy.value) return;
    busy.value = true;
    try {
      const packet = await buildValidationInventory(records.value);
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
      notice.value = `已导出验证清单：前瞻用途声明${d.prospectiveDeclared}条、${packet.prospectiveQuestions}题；排除测试${d.tests}条，旧版或补封存${d.legacy}条，非前瞻${d.nonProspective}条，校验未通过${d.invalid}条。${dateIssues ? "其中期限需复核" + dateIssues + "条。" : ""}${chronologyIssues ? "前瞻时序需复核" + chronologyIssues + "条。" : ""}${sealIssues ? "首次封存时序需复核" + sealIssues + "条。" : ""}未计算准确率。`;
    } catch (e) {
      notice.value = e.message;
    } finally {
      busy.value = false;
    }
  }
  async function importReading(e) {
    if (busy.value) return;
    const file = e.target.files?.[0];
    if (!file) return;
    busy.value = true;
    try {
      if (file.size > 10_000_000) throw new Error("独立解读文件超过10MB。");
      const next = await prepareIndependentImport(
        await file.text(),
        records.value,
      );
      records.value = next.records;
      if (!save()) return;
      const id = currentId.value;
      if (currentRecord.value) {
        const audit = await verifyQimenRecord(currentRecord.value);
        if (currentId.value === id) auditState.value = audit;
      }
      notice.value = `独立解读已追加${next.added}条，跳过相同的${next.duplicates}条；原报告保留，不自动计准确率。`;
    } catch (e) {
      notice.value = e.message;
    } finally {
      busy.value = false;
      e.target.value = "";
    }
  }

  return (
    <>
      <div data-s-qimenworkbench="" data-page-shell="" class="qimen-workbench">
        <header data-s-qimenworkbench="" class="qm-heading">
          <span data-s-qimenworkbench="" class="origin-eyebrow">
            {"TIME / SPACE / EVIDENCE"}
          </span>
          <h1 data-s-qimenworkbench="">
            {"奇门遁甲"}
            <span data-s-qimenworkbench="">{"。"}</span>
          </h1>
          <p data-s-qimenworkbench="">
            <InkText text="先定其问，后观其局。" />
          </p>
          <span data-s-qimenworkbench="" class="qm-profile-pill">
            {profile.name} <i data-s-qimenworkbench="" />
            {" 生活解读"}
          </span>
        </header>
        <nav data-s-qimenworkbench="" aria-label="奇门工作区" class="qm-tabs">
          <button
            data-s-qimenworkbench=""
            class={classes({
              active: tab.value === "ask",
            })}
            onClick={() => {
              chooseTab("ask");
            }}
          >
            {"一 · 定其问"}
          </button>
          <button
            data-s-qimenworkbench=""
            disabled={!chart.value}
            class={classes({
              active: tab.value === "chart",
            })}
            onClick={() => {
              chooseTab("chart");
            }}
          >
            {"二 · 观其局"}
          </button>
          <button
            data-s-qimenworkbench=""
            class={classes({
              active: tab.value === "rules",
            })}
            onClick={() => {
              chooseTab("rules");
            }}
          >
            {"规则与验证"}
          </button>
          <button
            data-s-qimenworkbench=""
            class={classes({
              active: tab.value === "records",
            })}
            onClick={() => {
              chooseTab("records");
            }}
          >
            {"研习档案 "}
            <span data-s-qimenworkbench="">{records.value.length}</span>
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
        <Show when={notice.value}>
          <p data-s-qimenworkbench="" role="status" class="qm-notice">
            {notice.value}
          </p>
        </Show>
        <Show when={tab.value === "ask" && !QIMEN_CAST_ENABLED}>
          <section
            data-s-qimenworkbench=""
            aria-labelledby="qm-paused-title"
            class={"qm-casting-paused " + sx.qmCastingPaused}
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
            style={{ display: tab.value === "ask" ? undefined : "none" }}
          >
            <div
              data-s-qimenworkbench=""
              role="group"
              aria-label="提问方式"
              class={"qm-modes " + sx.qmModes}
            >
              <button
                data-s-qimenworkbench=""
                type="button"
                disabled={busy.value}
                aria-pressed={guided.value ? "true" : "false"}
                onClick={() => {
                  guided.value = true;
                  error.value = notice.value = "";
                }}
              >
                {"生活解读"}
              </button>
              <button
                data-s-qimenworkbench=""
                type="button"
                disabled={busy.value}
                aria-pressed={!guided.value ? "true" : "false"}
                onClick={() => {
                  guided.value = false;
                  error.value = notice.value = "";
                }}
              >
                {"自定义研习"}
              </button>
            </div>
            <div style={{ display: guided.value ? "contents" : "none" }}>
              <QimenLifeForm
                expose={(node) => bindNode(lifeForm, node)}
                now={now}
                busy={busy.value}
                error={error.value}
                onEdit={() => {
                  error.value = "";
                }}
                onSubmit={build}
              />
            </div>
            <section
              data-s-qimenworkbench=""
              style={{ display: !guided.value ? undefined : "none" }}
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
                  {
                    build({
                      ...form.value,
                      timePrecision: timePrecision.value,
                    });
                  }
                }}
              >
                <div data-s-qimenworkbench="" class="qm-form-row">
                  <label data-s-qimenworkbench="">
                    {"求测人"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.value.asker}
                      maxlength="60"
                      required={true}
                      placeholder="本人或明确的求测角色"
                      onInput={($event) => {
                        form.value.asker = $event.currentTarget.value;
                      }}
                    />
                  </label>
                  <label data-s-qimenworkbench="">
                    {"相关方"}
                    <span data-s-qimenworkbench="">{"选填"}</span>
                    <input
                      data-s-qimenworkbench=""
                      value={form.value.subject}
                      maxlength="100"
                      placeholder="对方公司、招聘方等角色"
                      onInput={($event) => {
                        form.value.subject = $event.currentTarget.value;
                      }}
                    />
                  </label>
                </div>
                <label data-s-qimenworkbench="">
                  {"记录用途"}
                  <select
                    data-s-qimenworkbench=""
                    ref={selectValue(() => form.value.purpose)}
                    onChange={($event) => {
                      form.value.purpose = $event.currentTarget.value;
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
                    ref={selectValue(() => form.value.category)}
                    onChange={($event) => {
                      form.value.category = $event.currentTarget.value;
                    }}
                  >
                    <option data-s-qimenworkbench="">{"回款"}</option>
                    <option data-s-qimenworkbench="">{"求职"}</option>
                    <option data-s-qimenworkbench="">{"合作"}</option>
                    <option data-s-qimenworkbench="">{"其他"}</option>
                  </select>
                </label>
                <p data-s-qimenworkbench="" class="qm-field-hint">
                  {categoryPrompts[form.value.category]}
                </p>
                <Show when={methodCases.value.length}>
                  <label data-s-qimenworkbench="">
                    {"具体事项类型"}
                    <select
                      data-s-qimenworkbench=""
                      ref={selectValue(() => form.value.methodCase)}
                      onChange={($event) => {
                        form.value.methodCase = $event.currentTarget.value;
                      }}
                    >
                      <option data-s-qimenworkbench="" value="">
                        {"尚未明确，或属于其他类型"}
                      </option>
                      <For each={methodCases.value}>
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
                <Show when={form.value.methodCase === "civil-job-self"}>
                  <label data-s-qimenworkbench="">
                    {"本人出生年干支"}
                    <span data-s-qimenworkbench="">{"选填"}</span>
                    <select
                      data-s-qimenworkbench=""
                      ref={selectValue(() => form.value.natalGz)}
                      onChange={($event) => {
                        form.value.natalGz = $event.currentTarget.value;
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
                    value={form.value.questions}
                    maxlength="1600"
                    rows="4"
                    required={true}
                    placeholder={formPrompts.value.questions}
                    onInput={($event) => {
                      form.value.questions = $event.currentTarget.value;
                    }}
                  />
                </label>
                <Show when={form.value.methodCase === "joint-business"}>
                  <QimenPartnerQuestionCheck questions={formQuestions.value} />
                </Show>
                <label data-s-qimenworkbench="">
                  {"当前进展与已知事实"}
                  <span data-s-qimenworkbench="">
                    {"选填；作为背景记录，不计入预测命中"}
                  </span>
                  <textarea
                    data-s-qimenworkbench=""
                    value={form.value.situation}
                    maxlength="1600"
                    rows="2"
                    placeholder={formPrompts.value.situation}
                    onInput={($event) => {
                      form.value.situation = $event.currentTarget.value;
                    }}
                  />
                </label>
                <label data-s-qimenworkbench="">
                  {"起局时间精度"}
                  <select
                    data-s-qimenworkbench=""
                    ref={selectValue(() => timePrecision.value)}
                    onChange={($event) => {
                      timePrecision.value = $event.currentTarget.value;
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
                      value={form.value.date}
                      type="datetime-local"
                      step={timePrecision.value === "second" ? 1 : 60}
                      min="1901-01-01T00:00"
                      max="2099-12-31T23:59:59"
                      required={true}
                      onInput={($event) => {
                        form.value.date = $event.currentTarget.value;
                      }}
                    />
                  </label>
                  <label data-s-qimenworkbench="">
                    {"判断截止日期"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.value.deadline}
                      type="date"
                      required={true}
                      onInput={($event) => {
                        form.value.deadline = $event.currentTarget.value;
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
                    value={form.value.success}
                    maxlength="240"
                    required={true}
                    placeholder={formPrompts.value.success}
                    aria-describedby="qm-success-hint"
                    onInput={($event) => {
                      form.value.success = $event.currentTarget.value;
                    }}
                  />
                </label>
                <p
                  data-s-qimenworkbench=""
                  id="qm-success-hint"
                  class="qm-field-hint"
                >
                  {formPrompts.value.hint}
                </p>
                <Show when={formQuestions.value.length > 1}>
                  <details data-s-qimenworkbench="" class="qm-criteria">
                    <summary data-s-qimenworkbench="">
                      {"逐题成功标准（可选）"}
                    </summary>
                    <p data-s-qimenworkbench="" class="qm-field-hint">
                      {
                        "留空沿用上面的共用标准。部分回收、全额回收等目标不同时，请分别填写。修改题目或顺序后，请重新核对对应标准。"
                      }
                    </p>
                    <For each={form.value.questionCriteria}>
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
                              row.success = $event.currentTarget.value;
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
                    checked={form.value.progressChanged}
                    type="checkbox"
                    onChange={($event) => {
                      form.value.progressChanged = $event.currentTarget.checked;
                    }}
                  />
                  {"同一事项有实质进展或资料更正，需要另立记录"}
                </label>
                <Show when={form.value.progressChanged}>
                  <label data-s-qimenworkbench="">
                    {"新进展或更正说明"}
                    <input
                      data-s-qimenworkbench=""
                      value={form.value.progressNote}
                      maxlength="500"
                      required={true}
                      placeholder="说明新事实或更正内容，原始记录仍保留。"
                      onInput={($event) => {
                        form.value.progressNote = $event.currentTarget.value;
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
                <Show when={error.value}>
                  <p data-s-qimenworkbench="" role="alert" class="qm-error">
                    {error.value}
                  </p>
                </Show>
                <button
                  data-s-qimenworkbench=""
                  type="submit"
                  disabled={busy.value}
                  class="origin-gold-button"
                >
                  {busy.value ? "正在封存" : "确认问题，起局"}{" "}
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
        <Show when={tab.value === "chart" && chart.value}>
          <section data-s-qimenworkbench="" id="qimen-output" class="qm-output">
            <Show
              when={report.value.life}
              fallback={
                <QimenPlainReport
                  report={report.value}
                  onExport={exportReport}
                />
              }
            >
              <QimenLifeReport
                report={report.value}
                onLocate={locatePalace}
                onExport={exportReport}
                onAgain={() => {
                  chooseTab("ask");
                }}
              />
            </Show>
            <details
              data-s-qimenworkbench=""
              ref={nodeRef(professional)}
              open={!report.value.questions.some((q) => q.plainAnswer)}
              class={"qm-professional-report " + sx.qmProfessionalReport}
            >
              <summary data-s-qimenworkbench="">
                {"查看排盘、规则与逐项专业依据"}
              </summary>
              <Show when={report.value.caseInfo.natalGz}>
                <p data-s-qimenworkbench="" class="qm-tiny">
                  {"本人出生年干支："}
                  {report.value.caseInfo.natalGz}
                  {" · 年命与日干观察同一求职者。"}
                </p>
              </Show>
              <QimenEvidence
                chart={chart.value}
                report={report.value}
                audit={auditState.value}
                record={currentRecord.value}
              />
              <Show when={chart.value.starFuyin || chart.value.doorFuyin}>
                <p data-s-qimenworkbench="" class="qm-state-line">
                  {[
                    chart.value.starFuyin ? "九星伏吟" : "",
                    chart.value.doorFuyin ? "八门伏吟" : "",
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
                    {chart.value.dun}
                    {"遁"}
                    {chart.value.ju}
                    {"局 "}
                    <span data-s-qimenworkbench="">
                      {chart.value.term}
                      {" · "}
                      {chart.value.yuan}
                      {"元"}
                    </span>
                  </h2>
                  <p data-s-qimenworkbench="">
                    {chart.value.input.replace("T", " ")}
                    {" 北京时间 · "}
                    {chart.value.yearGz} {chart.value.monthGz}{" "}
                    {chart.value.dayGz} {chart.value.hourGz}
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
                      {chart.value.voids}
                    </span>
                  </div>
                  <div data-s-qimenworkbench="" class="qm-nine-grid">
                    <For each={GRID}>
                      {(n) => (
                        <button
                          data-s-qimenworkbench=""
                          aria-label={chart.value.cells[n].name + "宫"}
                          aria-pressed={selected.value === n ? "true" : "false"}
                          class={classes({
                            chosen: selected.value === n,
                            central: n === 5,
                            chief: chart.value.chief.starTarget === n,
                          })}
                          onClick={() => {
                            selected.value = n;
                          }}
                        >
                          <span data-s-qimenworkbench="" class="qm-cell-top">
                            <span data-s-qimenworkbench="">
                              {chart.value.cells[n].spirit || "中宫"}
                            </span>
                            <small data-s-qimenworkbench="">
                              {chart.value.cells[n].name}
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
                                  {chart.value.earth[5]}
                                </span>
                                <small data-s-qimenworkbench="">
                                  {"天禽随芮 · 中五寄坤"}
                                </small>
                              </Group>
                            }
                          >
                            <Group>
                              <strong data-s-qimenworkbench="">
                                {chart.value.cells[n].star}
                                <Show when={chart.value.cells[n].companion}>
                                  <small data-s-qimenworkbench="">
                                    {"· 禽"}
                                  </small>
                                </Show>
                              </strong>
                              <span
                                data-s-qimenworkbench=""
                                class="qm-cell-door"
                              >
                                {chart.value.cells[n].door}
                                {"门"}
                              </span>
                              <span
                                data-s-qimenworkbench=""
                                class="qm-cell-stems"
                              >
                                <span data-s-qimenworkbench="">
                                  <i data-s-qimenworkbench="">{"天"}</i>
                                  {chart.value.cells[n].heaven}
                                  <Show when={chart.value.cells[n].heavenExtra}>
                                    <small data-s-qimenworkbench="">
                                      {chart.value.cells[n].heavenExtra}
                                      {"寄"}
                                    </small>
                                  </Show>
                                </span>
                                <span data-s-qimenworkbench="">
                                  <i data-s-qimenworkbench="">{"地"}</i>
                                  {chart.value.cells[n].earth}
                                  <Show when={chart.value.cells[n].earthExtra}>
                                    <small data-s-qimenworkbench="">
                                      {chart.value.cells[n].earthExtra}
                                      {"寄"}
                                    </small>
                                  </Show>
                                </span>
                              </span>
                              <span
                                data-s-qimenworkbench=""
                                class="qm-cell-flags"
                              >
                                {chart.value.cells[n].flags.join(" · ") || "—"}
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
                      {chart.value.chief.star}
                      {" → "}
                      {PALACES[chart.value.chief.starTarget].name}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"值使 "}
                      {chart.value.chief.door}
                      {"门 → "}
                      {PALACES[chart.value.chief.doorTarget].name}
                    </span>
                  </div>
                </div>
                <aside data-s-qimenworkbench="" class="qm-palace-reading">
                  <span data-s-qimenworkbench="" class="origin-eyebrow">
                    {"点击九宫，逐层查看"}
                  </span>
                  <h3 data-s-qimenworkbench="">
                    {currentCell.value.name}
                    {"宫"}
                    <span data-s-qimenworkbench="">
                      {currentCell.value.direction}
                      {" · "}
                      {currentCell.value.element}
                    </span>
                  </h3>
                  <h4 data-s-qimenworkbench="">{"盘面事实"}</h4>
                  <p data-s-qimenworkbench="">{palaceReading.value.facts}</p>
                  <h4 data-s-qimenworkbench="">{"星门结构"}</h4>
                  <p data-s-qimenworkbench="">
                    {palaceReading.value.structure}
                  </p>
                  <h4 data-s-qimenworkbench="">{"需要一并检查"}</h4>
                  <p data-s-qimenworkbench="">{palaceReading.value.caution}</p>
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
                  <For each={chart.value.steps}>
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
                  {chart.value.profile}
                  {" · "}
                  {chart.value.calendarVersion}
                  {"；交节与日界需与同口径排盘交叉复核。"}
                </p>
              </details>
              <Show when={report.value}>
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
                      {report.value.caseInfo.asker}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"相关方："}
                      {report.value.caseInfo.subject || "未提供"}
                    </span>
                    <span data-s-qimenworkbench="">
                      {"期限："}
                      {report.value.caseInfo.deadline}
                    </span>
                    <p data-s-qimenworkbench="">
                      {"成功标准："}
                      {report.value.caseInfo.success}
                    </p>
                    <Show when={report.value.caseInfo.situation}>
                      <p data-s-qimenworkbench="">
                        {"已知事实："}
                        {report.value.caseInfo.situation}
                      </p>
                    </Show>
                  </div>
                  <For each={report.value.questions}>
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
                        {report.value.selection.dayPalaces
                          .map((n) => PALACES[n].name + "宫")
                          .join("、")}
                        {"；"}
                        {selectionName("hour")}
                        {"："}
                        {report.value.selection.hourPalaces
                          .map((n) => PALACES[n].name + "宫")
                          .join("、")}
                        {"。"}
                      </p>
                      <p data-s-qimenworkbench="">
                        {report.value.selection.note}
                      </p>
                    </section>
                    <section data-s-qimenworkbench="">
                      <h3 data-s-qimenworkbench="">{"结构与相反信息"}</h3>
                      <p data-s-qimenworkbench="">
                        {report.value.relation}
                        {"相生相克本身不等于成功或失败。"}
                      </p>
                      <p data-s-qimenworkbench="">
                        {report.value.contrary.length
                          ? report.value.contrary.join("；")
                          : "基础观察宫未触发本版已实现的位置标记；这不代表已覆盖全部条件。"}
                      </p>
                    </section>
                  </div>
                  <Show when={report.value.modernStudy}>
                    <QimenModernStudy study={report.value.modernStudy} />
                  </Show>
                  <QimenIndependentReadings record={currentRecord.value} />
                  <QimenRuleAssessmentReview record={currentRecord.value} />
                  <section data-s-qimenworkbench="" class="qm-action-note">
                    <h3 data-s-qimenworkbench="">{"应期、条件与行动参考"}</h3>
                    <p data-s-qimenworkbench="">
                      {categoryPrompts[report.value.caseInfo.category]}
                    </p>
                    <p data-s-qimenworkbench="">
                      {
                        "先以现实凭证核对以上成功标准。当前尚未核齐应期方法的采用条件，不硬报日期，也不将未回答的问题算作命中。"
                      }
                    </p>
                    <p data-s-qimenworkbench="" class="qm-tiny">
                      {report.value.boundary}
                    </p>
                  </section>
                </div>
              </Show>
            </details>
            <section data-s-qimenworkbench="" class="qm-feedback">
              <div data-s-qimenworkbench="">
                <span data-s-qimenworkbench="" class="origin-eyebrow">
                  {"04 / 结果发生后，再回看"}
                </span>
                <h3 data-s-qimenworkbench="">{"把真实结果留下来。"}</h3>
                <p data-s-qimenworkbench="">
                  {"结果和时间分开记录。"}
                  {report.value.questions.some((q) => q.ruleAssessment?.issued)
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
                      ref={selectValue(() => feedback.value.result)}
                      onChange={($event) => {
                        feedback.value.result = $event.currentTarget.value;
                      }}
                    >
                      <option data-s-qimenworkbench="">{"未到期"}</option>
                      <option data-s-qimenworkbench="">{"按期全部达成"}</option>
                      <option data-s-qimenworkbench="">{"部分达成"}</option>
                      <option data-s-qimenworkbench="">{"未达成"}</option>
                      <option data-s-qimenworkbench="">{"无法核实"}</option>
                    </select>
                  </label>
                  <label data-s-qimenworkbench="">
                    {"时间结果"}
                    <select
                      data-s-qimenworkbench=""
                      ref={selectValue(() => feedback.value.timing)}
                      onChange={($event) => {
                        feedback.value.timing = $event.currentTarget.value;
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
                    value={feedback.value.actualDate}
                    type="date"
                    onInput={($event) => {
                      feedback.value.actualDate = $event.currentTarget.value;
                    }}
                  />
                </label>
                <label data-s-qimenworkbench="">
                  {"实际结果与凭证摘要"}
                  <textarea
                    data-s-qimenworkbench=""
                    value={feedback.value.actual}
                    maxlength="2000"
                    rows="3"
                    placeholder="记录实际到账、书面通知等；背景中已知的信息不计命中。"
                    onInput={($event) => {
                      feedback.value.actual = $event.currentTarget.value;
                    }}
                  />
                </label>
                <QimenQuestionFeedback
                  results={feedback.value.questionResults}
                  questions={report.value.questions}
                />
                <button
                  data-s-qimenworkbench=""
                  disabled={busy.value}
                  class="origin-link"
                  onClick={saveFeedback}
                >
                  <Check scope={{ "data-s-qimenworkbench": "" }} size={16} />
                  {" 保存回访"}
                </button>
              </div>
            </section>
          </section>
        </Show>
        <Show when={tab.value === "rules"}>
          <QimenEvidence mode="rules" />
        </Show>
        <Show when={tab.value === "records"}>
          <section data-s-qimenworkbench="" class="qm-records">
            <div data-s-qimenworkbench="" class="qm-result-heading">
              <div data-s-qimenworkbench="">
                <span data-s-qimenworkbench="" class="origin-eyebrow">
                  {"原问题 / 原始盘面 / 版本 / 后续反馈"}
                </span>
                <h2 data-s-qimenworkbench="">{"研习档案。"}</h2>
              </div>
            </div>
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
                disabled={busy.value}
                class="origin-link"
                onClick={() => {
                  importFile.value.click();
                }}
              >
                <Upload scope={{ "data-s-qimenworkbench": "" }} size={15} />
                {" 导入并核验"}
              </button>
              <button
                data-s-qimenworkbench=""
                disabled={busy.value || !records.value.length}
                class="origin-link"
                onClick={exportMasked}
              >
                <Download scope={{ "data-s-qimenworkbench": "" }} size={15} />
                {" 导出无结果研读包"}
              </button>
              <input
                data-s-qimenworkbench=""
                ref={nodeRef(importFile)}
                type="file"
                accept=".json,application/json"
                hidden={true}
                onChange={importArchive}
              />
              <button
                data-s-qimenworkbench=""
                disabled={busy.value || !records.value.length}
                class="origin-link"
                onClick={() => {
                  readingFile.value.click();
                }}
              >
                <Upload scope={{ "data-s-qimenworkbench": "" }} size={15} />
                {" 导入独立解读"}
              </button>
              <input
                data-s-qimenworkbench=""
                ref={nodeRef(readingFile)}
                type="file"
                accept=".json,application/json"
                hidden={true}
                onChange={importReading}
              />
            </div>
            <details
              data-s-qimenworkbench=""
              class={"qm-validation-tools " + sx.qmValidationTools}
            >
              <summary data-s-qimenworkbench="">{"验证准备清单"}</summary>
              <p data-s-qimenworkbench="">
                {
                  "按保存的方法、版本、目标和逐题标准分组，列出未判断与资料缺项；测试记录排除。清单只供核验准备，不计算命中率。"
                }
              </p>
              <button
                data-s-qimenworkbench=""
                disabled={busy.value || !records.value.length}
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
            <div data-s-qimenworkbench="" class="qm-record-stats">
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{stats.value.total}</b>
                {"原始记录"}
              </span>
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{stats.value.awaiting}</b>
                {"待回访"}
              </span>
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{stats.value.feedback}</b>
                {"已记录实际结果"}
              </span>
              <span data-s-qimenworkbench="">
                <b data-s-qimenworkbench="">{"—"}</b>
                {"预测准确率 · 未验证"}
              </span>
            </div>
            <Show when={!records.value.length}>
              <p data-s-qimenworkbench="" class="qm-empty">
                {QIMEN_CAST_ENABLED
                  ? "先确认一个问题，完成第一份起局记录。"
                  : "当前浏览器没有历史档案。可导入已导出的档案查看。"}
              </p>
            </Show>
            <For each={records.value}>
              {(r) => (
                <button
                  data-s-qimenworkbench=""
                  class="qm-record"
                  onClick={() => {
                    openRecord(r);
                  }}
                >
                  <span data-s-qimenworkbench="">
                    {r.report.chart.input.replace("T", " ")}
                    {" · "}
                    {reviewReadiness(r).purpose}
                  </span>
                  <h3 data-s-qimenworkbench="">
                    {r.report.life ? r.report.caseInfo.subject + " · " : ""}
                    {r.report.questions[0]?.question}
                  </h3>
                  <small data-s-qimenworkbench="">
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
                    {" · "}
                    {r.feedback?.result || "待回访"}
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
            emit("home");
          }}
        >
          <ArrowLeft scope={{ "data-s-qimenworkbench": "" }} size={15} />
          {" 返回观易"}
        </button>
      </div>
    </>
  );
}
