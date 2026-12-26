import {
  calendarConflict,
  lineageNote,
  chartAgreement,
} from "../ziweiReviewNotes.js";
import { selectValue } from "../dom";
import "./ziweiChartShell.css";
import "./ziweiMobile.css";
import { sx } from "./ZiweiReader.stylex";
import { Group, asyncPage } from "../ui";
import {
  For,
  Show,
  onSettled,
  createEffect,
  createSignal,
  createStore,
  createMemo,
  snapshot,
} from "solid-js";

import { History, Trash2, ChevronDown } from "../icons";
import ZiweiBirthFields, { type BirthForm } from "./ZiweiBirthFields.tsx";
import ZiweiTrineLines from "./ZiweiTrineLines.tsx";
import {
  BASIS_LABELS,
  buildProfessionalChart,
  buildProfessionalChartAsync,
  professionalFormInput,
  professionalPeriods,
  periodTransformations,
} from "../ziweiProfessionalChart.js";
import {
  reviewZiweiBoardLayer,
  describeZiweiBoardPalace,
} from "../ziweiBoardLayer.js";
import { ZIWEI_BRANCH_POSITIONS } from "../ziweiBase.js";
import {
  birthDefaults,
  birthRecord,
  birthSummary,
  readHistory,
  storeHistory,
  addHistory,
} from "../ziweiHistory.js";
import { PROFESSIONAL_TOPICS } from "../ziweiTopicCatalog.js";
import { firstZiweiQueryDate } from "../ziweiPeriodBasis.js";
import "./ZiweiReader.css";
const ZiweiTimeline = asyncPage(() => import("./ZiweiTimeline.tsx"));
const ZiweiPlainReading = asyncPage(() => import("./ZiweiPlainReading.tsx"));
const ZiweiInsights = asyncPage(() => import("./ZiweiInsights.tsx"));
const levels = { self: "认识自己", explore: "探索人生", study: "深入研习" };
type Level = keyof typeof levels;
type ChartPacket = ReturnType<typeof buildProfessionalChart>;
type Candidate = ChartPacket["candidates"][number];

function recordSpan(c: Candidate) {
  const { recordRangeStart: start, recordRangeEnd: end } = c;
  const until =
    start.slice(0, 10) === end.slice(0, 10)
      ? end.slice(11)
      : end.replace("T", " ");
  return start.replace("T", " ") + (start === end ? "" : " 至 " + until);
}

type ReaderProps = {
  topic?: string;
  historySaved?: number;
  question?: string;
  onQuestion?: (value: string) => void;
  onReview?: (entry: import("../practice").ReviewSeed) => void;
};

export default function ZiweiReader(props: ReaderProps = {}) {
  const incomingTopic = createMemo(() =>
    PROFESSIONAL_TOPICS.find((item) => item.id === props.topic),
  );
  const levelFor = (id?: string): Level => {
    return !id || id === "self"
      ? "self"
      : id === "review"
        ? "study"
        : "explore";
  };
  const initialLevel = () => levelFor(incomingTopic()?.id);
  const [level, setLevel] = createSignal<Level>(initialLevel);
  const [topicId, setTopicId] = createSignal(() =>
    initialLevel() === "explore" ? incomingTopic().id : "career",
  );
  const [returnTo, setReturnTo] = createSignal<Level | null>(null);
  const [savedAt, setSavedAt] = createSignal<number | null>(null);
  const [saving, setSaving] = createSignal(false);
  const [form, setForm] = createStore<BirthForm>(birthDefaults());
  const natalBranch = (c) =>
    c?.chart.palaces.find((p) => p.name === "命宫")?.branchIndex ?? null;
  const [label, setLabel] = createSignal(""),
    [remember, setRemember] = createSignal(false),
    [history, setHistory] = createSignal([]);
  let trigger: HTMLButtonElement | undefined;
  let historyPanel!: HTMLDetailsElement,
    board: HTMLDivElement,
    study: HTMLDivElement,
    fields: HTMLFormElement,
    reader: HTMLDivElement;
  const [packet, setPacket] = createSignal<ChartPacket | null>(null),
    [slot, setSlot] = createSignal(""),
    [isDemo, setIsDemo] = createSignal(false),
    [error, setError] = createSignal(""),
    [notice, setNotice] = createSignal(""),
    [storageNote, setStorageNote] = createSignal("");
  const [building, setBuilding] = createSignal(false),
    [tab, setTab] = createSignal("palace"),
    [natal, setNatal] = createSignal<number | null>(null);
  const candidate = createMemo(() =>
    packet()?.candidates.find((c) => c.id === slot()),
  );
  const chart = createMemo(() => candidate()?.chart);
  const [timelineOpen, setTimelineOpen] = createSignal(false);
  const agreement = createMemo(() => chartAgreement(packet()?.candidates));
  const [studyOrigin, setStudyOrigin] = createSignal<Level>(initialLevel);
  const contextTopic = () =>
    (level() === "study" ? (returnTo() ?? studyOrigin()) : level()) === "self"
      ? "self"
      : topicId();
  const [note, setNote] = createSignal<{ topic: string; text: string } | null>(
    null,
  );
  const originalQuestion = () =>
    contextTopic() === incomingTopic()?.id
      ? props.question
      : note()?.topic === contextTopic()
        ? note()?.text
        : "";
  function changeReadingQuestion(text: string) {
    if (contextTopic() === incomingTopic()?.id && props.onQuestion)
      props.onQuestion(text);
    else setNote({ topic: contextTopic(), text });
  }
  const saved = () => history().some((row) => row.saved === savedAt());
  const today = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const [date, setDate] = createSignal(today()),
    hour = 0;
  const first = createMemo(() =>
    candidate() ? firstZiweiQueryDate(candidate().options, hour) : "",
  );
  const scope = createMemo(() =>
    ["decadal", "yearly"].includes(tab()) ? tab() : "origin",
  );
  const query = createMemo(() => {
    if (!candidate() || scope() === "origin") return {};
    try {
      return {
        periods: professionalPeriods(candidate(), date(), hour),
      };
    } catch (e) {
      return {
        error: e.message,
      };
    }
  });
  const layer = createMemo(() =>
    reviewZiweiBoardLayer(scope(), query().periods),
  );
  const active = createMemo(() =>
    layer().status === "ready" ? query().periods[scope()] : null,
  );
  const branch = createMemo(() =>
    scope() === "origin"
      ? natal()
      : (chart()?.palaces.find((p) => p.index === active()?.index)
          ?.branchIndex ?? null),
  );
  const selected = createMemo(() =>
    chart()?.palaces.find((p) => p.branchIndex === branch()),
  );
  const related = createMemo(() =>
    selected() ? [4, 8, 6].map((n) => (branch() + n) % 12) : [],
  );
  const marks = createMemo(() =>
    active() ? periodTransformations(candidate(), active()) : [],
  );
  const identity = (p) => describeZiweiBoardPalace(p, layer());
  const marksFor = (s) =>
    marks().filter((m) => m.star === s.name && m.branch === s.branch);
  let token = 0;
  function cancel() {
    token++;
    setBuilding(false);
  }

  function reset() {
    cancel();
    trigger = undefined;
    setSaving(false);
    setSavedAt(null);
    setReturnTo(null);
    setPacket(null);
    setSlot("");
    setTimelineOpen(false);
    setNote(null);
    setNatal(null);
    setTab("palace");
    setNotice("");
    setError("");
    setIsDemo(false);
  }
  function changeBirth(patch: Partial<BirthForm>) {
    if (Object.entries(patch).every(([key, value]) => form[key] === value))
      return;
    reset();
    setForm((draft) => {
      Object.assign(draft, patch);
    });
  }
  function demo() {
    reset();
    const example = buildProfessionalChart({
      ...birthDefaults(),
      date: "1990-06-15",
      time: "12:00",
      gender: "男",
      province: 110000,
      city: 110101,
      longitude: 116.4074,
    });
    setIsDemo(true);
    setPacket(example);
    activate(example.candidates[0].id, false, example);
  }
  function clear() {
    reset();
    setForm(() => birthDefaults());
    setLabel("");
    setRemember(false);
    setNotice("当前资料已清空。");
    reveal(() => fields);
  }
  function refresh() {
    try {
      setHistory(readHistory(localStorage));
    } catch {
      setStorageNote("当前浏览器无法读取历史排盘。");
    }
  }
  onSettled(() => {
    refresh();
    window.addEventListener("storage", refresh);
    return () => {
      token++;
      window.removeEventListener("storage", refresh);
    };
  });
  // An example can be selected after the form or a chart is already open.
  createEffect(
    incomingTopic,
    (topic) => {
      if (!topic) return;
      setLevel(levelFor(topic.id));
      setStudyOrigin(levelFor(topic.id));
      setTopicId(topic.id);
      setReturnTo(null);
    },
    { defer: true },
  );
  // A saved timestamp is supplied only by an explicit pick in 我的观易.
  createEffect(
    () => props.historySaved,
    (saved) => {
      if (!saved) return;
      try {
        const row = readHistory(localStorage).find(
          (item) => item.saved === saved,
        );
        if (row) restore(row);
        else setStorageNote("这份排盘已移除，请重新填写出生资料。");
      } catch {
        setStorageNote("当前浏览器无法读取历史排盘。");
      }
    },
  );
  function remove(row) {
    if (!row && !window.confirm("清空这台设备上的全部紫微排盘历史？")) return;
    try {
      setHistory(
        storeHistory(
          localStorage,
          row
            ? readHistory(localStorage).filter(
                (r) => r.saved !== row.saved || r.slot !== row.slot,
              )
            : [],
        ),
      );
      setStorageNote("");
      setNotice(row ? "已删除本机记录。" : "已清空本机历史。");
    } catch {
      setStorageNote("删除失败，请检查浏览器的存储权限。");
    }
  }
  function activate(id: string, save = false, data = packet()) {
    const next = data?.candidates.find((c) => c.id === id);
    if (!next) return;
    setSlot(id);
    const earliest = firstZiweiQueryDate(next.options, hour);
    const now = today();
    setDate(now < earliest ? earliest : now);
    setTab("palace");
    setNatal(natalBranch(next));
    setSavedAt(null);
    setSaving(false);
    setReturnTo(null);
    setLevel(initialLevel());
    setStudyOrigin(initialLevel());
    setTopicId(initialLevel() === "explore" ? incomingTopic().id : "career");
    if (save && remember() && !isDemo()) saveChart(id);
  }

  function saveChart(id: string) {
    try {
      const row = birthRecord(snapshot(form), id, label());
      if (!row) throw Error("出生资料不完整");
      setHistory(addHistory(localStorage, row));
      setSavedAt(row.saved);
      setSaving(false);
      setStorageNote("");
      setNotice(
        "已存本机。可在「我的观易」重新打开，在本页「历史排盘」管理和删除。",
      );
    } catch {
      setStorageNote("浏览器未能保存记录，请检查存储权限。");
    }
  }
  function reveal(element: () => HTMLElement) {
    const requested = token;
    onSettled(() => {
      const target = element();
      if (requested === token && target?.isConnected)
        target.scrollIntoView({ block: "start" });
    });
  }
  async function create(record = null) {
    reset();
    const version = token;
    setBuilding(true);
    try {
      const input = professionalFormInput(record?.form ?? snapshot(form));
      const result = await buildProfessionalChartAsync(input, {
        shouldCancel: (): boolean => version !== token,
        yieldControl: () => new Promise((resolve) => setTimeout(resolve, 0)),
      });
      if (version !== token || result.status === "cancelled") return;
      if (result.status === "failed") throw result.error;
      setPacket(result.packet);
      const rows = result.packet.candidates;
      if (record && !rows.some((c) => c.id === record.slot)) {
        setError("原先选择的出生时段无法还原，请确认资料后再排盘。");
        setPacket(null);
        return;
      }
      if (record || rows.length === 1)
        activate(record?.slot || rows[0].id, !record, result.packet);
      if (record) setSavedAt(record.saved);
      reveal(() => board);
    } catch (e) {
      if (version === token) setError(e.message);
    } finally {
      if (version === token) setBuilding(false);
    }
  }
  function restore(row) {
    setForm(() => ({ ...birthDefaults(), ...row.form }));
    setLabel(row.label);
    setRemember(false);
    historyPanel.open = false;
    create(row);
  }
  function switchLevel(next: Level) {
    if (next === "study" && level() !== "study") setStudyOrigin(level());
    setReturnTo(null);
    trigger = undefined;
    setLevel(next);
    reveal(() => board);
  }

  function evidence(branchIndex: number, source: HTMLButtonElement) {
    trigger = source;
    setReturnTo(level());
    setLevel("study");
    setTab("palace");
    setNatal(branchIndex);
    showOnBoard();
  }

  function showOnBoard() {
    onSettled(() => {
      const cell = study?.querySelector<HTMLButtonElement>(
        ".zp-palace.is-selected",
      );
      if (cell?.isConnected) {
        cell.focus({ preventScroll: true });
        cell.scrollIntoView({ block: "center" });
      } else if (study?.isConnected) {
        study.scrollIntoView({ block: "start" });
      }
    });
  }

  function resumeReading() {
    setLevel(returnTo() ?? initialLevel());
    setReturnTo(null);
    onSettled(() => {
      if (!trigger?.isConnected) return;
      trigger.focus({ preventScroll: true });
      trigger.scrollIntoView({ block: "center" });
    });
  }
  function edit() {
    reset();
    reveal(() => fields);
  }

  function openPalace(p) {
    setTab("palace");
    setNatal(p.branchIndex);
    reveal(() => reader);
  }
  function changeTab(key) {
    if (key === "natal" || (key === "palace" && tab() !== "palace"))
      setNatal(natalBranch(candidate()));
    setTab(key);
    reveal(() => reader);
  }
  return (
    <>
      <section
        data-s-ziweireader=""
        id="zw-chart"
        aria-label="紫微排盘"
        class="zp"
      >
        <details
          data-s-ziweireader=""
          ref={(el) => {
            historyPanel = el;
          }}
          hidden={!history().length}
          class="zr-history"
        >
          <summary data-s-ziweireader="">
            <History scope={{ "data-s-ziweireader": "" }} size={17} />
            {"历史排盘 "}
            <small data-s-ziweireader="">
              {history().length}
              {" 份"}
            </small>
            <ChevronDown scope={{ "data-s-ziweireader": "" }} size={16} />
          </summary>
          <Show
            when={!history().length}
            fallback={
              <Group>
                <For each={history()}>
                  {(row) => (
                    <div data-s-ziweireader="">
                      <button
                        data-s-ziweireader=""
                        type="button"
                        onClick={() => {
                          restore(row);
                        }}
                      >
                        <strong data-s-ziweireader="">
                          {row.label || birthSummary(row)}
                        </strong>
                        <small data-s-ziweireader="">
                          {row.label ? birthSummary(row) + " · " : ""}
                          {new Date(row.saved).toLocaleDateString("zh-CN")}
                          {" 保存"}
                        </small>
                      </button>
                      <button
                        data-s-ziweireader=""
                        type="button"
                        aria-label={"删除" + (row.label || birthSummary(row))}
                        onClick={() => {
                          remove(row);
                        }}
                      >
                        <Trash2
                          scope={{ "data-s-ziweireader": "" }}
                          size={16}
                        />
                      </button>
                    </div>
                  )}
                </For>
                <button
                  data-s-ziweireader=""
                  type="button"
                  onClick={() => {
                    remove(null);
                  }}
                >
                  {"清空历史"}
                </button>
              </Group>
            }
          >
            <p data-s-ziweireader="">
              {"还没有记录。生成命盘后，可以在这里重新打开。"}
            </p>
          </Show>
        </details>
        <form
          data-s-ziweireader=""
          hidden={!!chart()}
          ref={(el) => {
            fields = el;
          }}
          autocomplete="off"
          class="zp-form"
          onSubmit={($event) => {
            $event.preventDefault();
            void create();
          }}
        >
          <ZiweiBirthFields model={form} onChange={changeBirth} />
          <div data-s-ziweireader="" class={["zr-save", sx.zrSave]}>
            <label data-s-ziweireader="">
              <input
                data-s-ziweireader=""
                type="checkbox"
                checked={remember()}
                onChange={($event) => {
                  setRemember($event.currentTarget.checked);
                }}
              />
              {"保存到本机历史"}
            </label>
            <Show when={remember()}>
              <input
                data-s-ziweireader=""
                value={label()}
                type="text"
                maxlength="24"
                aria-label="排盘备注"
                placeholder="备注（选填）"
                onInput={($event) => {
                  setLabel($event.currentTarget.value.trim());
                }}
              />
            </Show>
          </div>
          <p data-s-ziweireader="" class="zp-note">
            {remember()
              ? "仅保存在此浏览器，最多 30 份。可在本页「历史排盘」删除，共用设备请取消勾选。"
              : "本次不保存，排盘后也可以再选。"}
          </p>
          <div data-s-ziweireader="" class="zp-form-actions">
            <button
              data-s-ziweireader=""
              type="submit"
              disabled={building()}
              class="zp-primary"
            >
              {building() ? "正在排盘…" : "生成命盘"}
            </button>
            <Show when={building()}>
              <button
                data-s-ziweireader=""
                type="button"
                class="zp-text"
                onClick={cancel}
              >
                {"取消排盘"}
              </button>
            </Show>
            <button
              data-s-ziweireader=""
              type="button"
              class="zp-text"
              onClick={() => {
                demo();
                reveal(() => board);
              }}
            >
              {"查看示例"}
            </button>
            <button
              data-s-ziweireader=""
              type="button"
              class="zp-text"
              onClick={clear}
            >
              {"清空资料"}
            </button>
          </div>
        </form>
        <div
          data-s-ziweireader=""
          ref={(el) => {
            board = el;
          }}
          class="zr-board"
          tabindex="-1"
        >
          <Show when={error() || storageNote()}>
            <p data-s-ziweireader="" role="alert" class="zp-error">
              {error() || storageNote()}
            </p>
          </Show>
          <Show when={notice()}>
            <p data-s-ziweireader="" role="status" class="zp-note">
              {notice()}
            </p>
          </Show>
          <Show when={packet()}>
            <Show when={packet()?.status === "held"}>
              <p data-s-ziweireader="" role="alert" class="zp-message">
                {packet().reason}
              </p>
            </Show>
            <Show
              when={
                packet()?.invalidSamples ||
                packet()?.unavailableCandidates?.length
              }
            >
              <p data-s-ziweireader="" class="zp-note">
                {"部分时段无法排盘，请确认出生时间。"}
              </p>
            </Show>
            <Show when={packet()?.candidates.length > 1}>
              <label
                data-s-ziweireader=""
                class={["zr-candidates", sx.zrCandidates]}
              >
                {"这个时间有多种可能，请选择一份查看 "}
                <select
                  data-s-ziweireader=""
                  ref={selectValue(() => slot())}
                  onChange={($event) => {
                    activate($event.currentTarget.value, true);
                    reveal(() => board);
                  }}
                >
                  <option data-s-ziweireader="" disabled={true} value="">
                    {"选择出生时段"}
                  </option>
                  <For each={packet().candidates}>
                    {(c) => (
                      <option data-s-ziweireader="" value={c.id}>
                        {"UTC"}
                        {c.time.recordOffset}
                        {" · "}
                        {recordSpan(c)}
                        {" · "}
                        {c.time.hour}
                        {" · "}
                        {c.time.policyLabel}
                        {" · 命宫"}
                        {c.chart.life}
                      </option>
                    )}
                  </For>
                </select>
              </label>
            </Show>
            <Show when={agreement()}>
              {(a) => (
                <div class="zp-note" role="status">
                  <Show when={a().shared.length}>
                    候选中一致的项目有{a().shared.join("、")}。
                  </Show>
                  <Show
                    when={a().diff.length}
                    fallback={"这些项目相同，仍需核对时间和其他星位。"}
                  >
                    有差异的项目是{a().diff.join("、")}
                    。请逐份核对，解读只针对已选的一份。
                  </Show>
                </div>
              )}
            </Show>
            <Show when={chart()}>
              <Group>
                <div class={["zr-result-bar", sx.row]}>
                  <strong>
                    {isDemo() ? "示例命盘" : label() || "我的命盘"}
                  </strong>
                  <Show when={!isDemo()}>
                    <Show when={!saved()} fallback={<span>已存本机</span>}>
                      <button
                        type="button"
                        aria-expanded={saving() ? "true" : "false"}
                        onClick={() => setSaving((value) => !value)}
                      >
                        保存到本机
                      </button>
                    </Show>
                  </Show>
                  <button type="button" onClick={edit}>
                    {isDemo() ? "为自己排盘" : "修改资料"}
                  </button>
                  <Show when={!isDemo()}>
                    <button type="button" onClick={clear}>
                      清空资料
                    </button>
                  </Show>
                </div>
                <Show when={saving() && !isDemo() && !saved()}>
                  <div class="zr-consent">
                    <p>
                      出生资料仅存在此浏览器。可在「我的观易」重新打开，在本页「历史排盘」管理和删除。共用设备请勿保存。
                    </p>
                    <div class={sx.row}>
                      <input
                        type="text"
                        maxlength="24"
                        aria-label="保存备注"
                        placeholder="备注（选填）"
                        value={label()}
                        onInput={(e) => setLabel(e.currentTarget.value)}
                      />
                      <button type="button" onClick={() => saveChart(slot())}>
                        确认保存
                      </button>
                      <button type="button" onClick={() => setSaving(false)}>
                        取消
                      </button>
                    </div>
                  </div>
                </Show>
                <details class="zr-levels zr-calculation" data-s-ziweireader="">
                  <summary data-s-ziweireader="">
                    {"核对排盘 · "}
                    {BASIS_LABELS[candidate().time.calculationBasis]}{" "}
                    {candidate().time.calculationTime.slice(11, 16)}
                    {" · "}
                    {candidate().time.hour}
                  </summary>
                  <p data-s-ziweireader="">
                    {packet().input.recordBasis === "standard-beijing"
                      ? "已换算的北京时间 "
                      : "出生地钟表记录 "}
                    {recordSpan(candidate())}
                    {" UTC"}
                    {candidate().time.recordOffset}
                    {"。出生地时区 "}
                    {packet().civil.timeZone}
                    {"。"}
                    <Show
                      when={
                        candidate().time.daylightSaving &&
                        packet().input.recordBasis === "legal-clock"
                      }
                    >
                      {"当地当时实行夏令时。"}
                    </Show>
                  </p>
                  <p data-s-ziweireader="">
                    {candidate().recordRangeStart === candidate().recordRangeEnd
                      ? "按"
                      : "区间起点按"}
                    {BASIS_LABELS[candidate().time.calculationBasis]}
                    {"换算为 "}
                    {candidate().time.calculationTime.replace("T", " ")}
                    <Show
                      when={["true-solar", "mean-solar"].includes(
                        candidate().time.calculationBasis,
                      )}
                    >
                      {"（经度 "}
                      {candidate().time.solar?.longitude}
                      {"°，太阳时为估算）"}
                    </Show>
                    {"，"}
                    {candidate().time.policyLabel}
                    {"。"}
                    {candidate().options.fixLeap
                      ? "闰月十六起作下月"
                      : "闰月整月按同名月"}
                    {"，"}
                    {candidate().options.config.yearDivide === "exact"
                      ? "立春当日换年"
                      : "正月初一换年"}
                    {"。"}
                  </p>
                  <p data-s-ziweireader="">
                    {"命宫在"}
                    {chart().life}
                    {"，身宫在"}
                    {chart().body}
                    {"，"}
                    {chart().fiveElementsClass}
                    {"。命主"}
                    {chart().soul}
                    {"，身主"}
                    {chart().bodyStar}
                    {"。"}
                    {candidate().options.config.algorithm === "zhongzhou"
                      ? "中州安星按生年支取命主"
                      : "通行安星按命宫支取命主"}
                    {"，"}
                    {packet().input.transformationTable === "transcription"
                      ? "王氏转录四化表"
                      : "iztro 通行四化表"}
                    {"，"}
                    {chart().brightnessTable === "extended"
                      ? "观易补充亮度"
                      : "iztro 原表亮度"}
                    {"。"}
                  </p>
                  <p data-s-ziweireader="">
                    {candidate().options.config.horoscopeDivide === "exact"
                      ? "运限按立春当日、节气月"
                      : "运限按农历年、月"}
                    {"，"}
                    {candidate().options.config.ageDivide === "birthday"
                      ? "农历生日次日加岁"
                      : "正月初一加岁"}
                    {"。"}
                    <Show
                      when={
                        candidate().options.config.yearDivide === "exact" ||
                        candidate().options.config.horoscopeDivide === "exact"
                      }
                    >
                      {
                        "节气月按时辰代表时刻计算，晚子取原日 23:30。交节前后需复核。"
                      }
                    </Show>
                  </p>
                  <p data-s-ziweireader="">
                    {lineageNote(chart())}{" "}
                    <a
                      href="https://zh.wikisource.org/w/index.php?oldid=850734"
                      target="_blank"
                      rel="noreferrer"
                    >
                      核对卷二转录 ↗
                    </a>
                  </p>
                  <Show when={chart().chineseDate.startsWith("辛")}>
                    <p data-s-ziweireader="">
                      辛年对盘时请核对天魁、天钺。观易采用天魁在午、天钺在寅，部分排盘表取法相反。
                    </p>
                  </Show>
                </details>
                <Show
                  when={calendarConflict(
                    candidate().options.dateStr,
                    candidate().options,
                  )}
                >
                  <p class="zp-message">
                    这段日期的朔日接近午夜。当前历法与香港天文台的农历日期相差一天，可能影响排盘。请先
                    <a
                      href="https://www.hko.gov.hk/en/gts/time/conversion.htm"
                      target="_blank"
                      rel="noreferrer"
                    >
                      复核历表
                    </a>
                    。
                  </p>
                </Show>
                <details
                  data-s-ziweireader=""
                  class="zr-levels zr-life-time"
                  onToggle={(e) => setTimelineOpen(e.currentTarget.open)}
                >
                  <summary data-s-ziweireader="">
                    人生时间线 · {date()}　大限、流年与流月
                  </summary>
                  <Show when={timelineOpen() && candidate()} keyed>
                    {(c) => (
                      <ZiweiTimeline
                        candidate={c}
                        date={date()}
                        first={first()}
                        hour={hour}
                        topic={contextTopic()}
                        question={originalQuestion()}
                        multiple={!!agreement()}
                        onDate={setDate}
                        onReview={props.onReview}
                      />
                    )}
                  </Show>
                </details>
                <nav class={["zr-modes", sx.modes]} aria-label="解读层次">
                  <For each={Object.keys(levels) as Level[]}>
                    {(key) => (
                      <button
                        type="button"
                        aria-pressed={level() === key ? "true" : "false"}
                        onClick={() => switchLevel(key)}
                      >
                        {levels[key]}
                      </button>
                    )}
                  </For>
                </nav>
                <div hidden={level() === "study"}>
                  <Show when={level() !== "study" || !!returnTo()}>
                    <ZiweiInsights
                      chart={chart()}
                      mode={returnTo() ?? level()}
                      topicId={topicId()}
                      question={originalQuestion()}
                      selectedDate={date()}
                      candidate={candidate()}
                      onQuestion={changeReadingQuestion}
                      onReview={props.onReview}
                      onTopic={setTopicId}
                      onEvidence={evidence}
                      onExplore={() => switchLevel("explore")}
                    />
                  </Show>
                </div>
                <Show when={level() === "study"}>
                  <div
                    ref={(el) => {
                      study = el;
                    }}
                    class="zr-study"
                  >
                    <Show when={returnTo()}>
                      <div class="zr-evidence">
                        <button type="button" onClick={resumeReading}>
                          ← 返回{levels[returnTo()]}
                        </button>
                        <Show when={selected() && scope() === "origin"}>
                          <span role="status">
                            已点亮{selected()?.name}
                            {selected()?.name === "命宫" ? "" : "宫"}
                          </span>
                          <button
                            type="button"
                            onClick={() => openPalace(selected())}
                          >
                            细读本宫 ↓
                          </button>
                        </Show>
                      </div>
                    </Show>
                    <div data-s-ziweireader="" class="zp-board-label">
                      <span data-s-ziweireader="">
                        {active() ? layer().label : "本命"}
                        {"盘"}
                      </span>
                      <span data-s-ziweireader="">
                        {"点选宫位，查看本命解读"}
                      </span>
                    </div>
                    <div data-s-ziweireader="" class="zp-board-wrap">
                      <div
                        data-s-ziweireader=""
                        role="group"
                        aria-label="紫微十二宫命盘"
                        class="zp-board"
                      >
                        <For each={chart().palaces}>
                          {(p) => (
                            <div
                              data-s-ziweireader=""
                              style={{
                                "grid-row":
                                  ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],
                                "grid-column":
                                  ZIWEI_BRANCH_POSITIONS[p.branchIndex][1],
                              }}
                              class="zp-palace-slot"
                            >
                              <button
                                data-s-ziweireader=""
                                type="button"
                                data-branch-index={p.branchIndex}
                                aria-pressed={
                                  branch() === p.branchIndex ? "true" : "false"
                                }
                                aria-label={identity(p).accessibleName}
                                aria-describedby={
                                  "zr-support-" +
                                  p.branchIndex +
                                  " zr-misc-" +
                                  p.branchIndex
                                }
                                class={[
                                  "zp-palace",
                                  {
                                    "is-selected": branch() === p.branchIndex,
                                    "is-related": related().includes(
                                      p.branchIndex,
                                    ),
                                    "is-period": active()?.index === p.index,
                                  },
                                ]}
                                onClick={() => {
                                  openPalace(p);
                                }}
                              >
                                <span
                                  data-s-ziweireader=""
                                  class="zp-palace-top"
                                >
                                  {p.ganzhi}
                                  <Show when={p.isBody}>
                                    <i data-s-ziweireader="">{"身"}</i>
                                  </Show>
                                </span>
                                <span data-s-ziweireader="" class="zp-major">
                                  <For each={p.majorStars}>
                                    {(s) => (
                                      <span
                                        data-s-ziweireader=""
                                        class="zp-star"
                                      >
                                        <strong data-s-ziweireader="">
                                          {s.name}
                                        </strong>
                                        <small data-s-ziweireader="">
                                          {s.brightness}
                                        </small>
                                        <Show when={s.mutagen}>
                                          <b
                                            data-s-ziweireader=""
                                            class={"mut-" + s.mutagen}
                                          >
                                            {s.mutagen}
                                          </b>
                                        </Show>
                                        <For each={marksFor(s)}>
                                          {(m) => (
                                            <em data-s-ziweireader="">
                                              {scope() === "yearly"
                                                ? "年"
                                                : "运"}
                                              {m.kind}
                                            </em>
                                          )}
                                        </For>
                                      </span>
                                    )}
                                  </For>
                                  <Show when={!p.majorStars.length}>
                                    <small
                                      data-s-ziweireader=""
                                      class="zp-empty"
                                    >
                                      {"无主星"}
                                    </small>
                                  </Show>
                                </span>
                                <span
                                  data-s-ziweireader=""
                                  id={"zr-support-" + p.branchIndex}
                                  class="zp-minor"
                                >
                                  <For each={p.supportStars}>
                                    {(s) => (
                                      <span
                                        data-s-ziweireader=""
                                        class={s.type}
                                      >
                                        <span
                                          data-s-ziweireader=""
                                          class="zr-star-name"
                                        >
                                          {s.name}
                                          <Show when={s.brightness}>
                                            <small data-s-ziweireader="">
                                              {s.brightness}
                                            </small>
                                          </Show>
                                        </span>
                                        <Show when={s.mutagen}>
                                          <b
                                            data-s-ziweireader=""
                                            class={"mut-" + s.mutagen}
                                          >
                                            {s.mutagen}
                                          </b>
                                        </Show>
                                        <For each={marksFor(s)}>
                                          {(m) => (
                                            <em data-s-ziweireader="">
                                              {scope() === "yearly"
                                                ? "年"
                                                : "运"}
                                              {m.kind}
                                            </em>
                                          )}
                                        </For>
                                      </span>
                                    )}
                                  </For>
                                </span>
                                <span
                                  data-s-ziweireader=""
                                  id={"zr-misc-" + p.branchIndex}
                                  class="zp-adjectives zr-misc"
                                >
                                  <For each={p.adjectiveStars}>
                                    {(s) => (
                                      <span data-s-ziweireader="">
                                        {s.name}
                                        <Show when={s.brightness}>
                                          <small data-s-ziweireader="">
                                            {s.brightness}
                                          </small>
                                        </Show>
                                      </span>
                                    )}
                                  </For>
                                </span>
                                <span
                                  data-s-ziweireader=""
                                  class="zp-palace-bottom"
                                >
                                  <strong data-s-ziweireader="">
                                    {identity(p).displayName}
                                  </strong>
                                  <Show when={active()}>
                                    <span data-s-ziweireader="">
                                      {"本"}
                                      {p.name}
                                    </span>
                                  </Show>
                                  <small data-s-ziweireader="">
                                    {p.decadal.range.join("–")}
                                  </small>
                                </span>
                              </button>
                            </div>
                          )}
                        </For>
                        <Show when={selected()}>
                          <ZiweiTrineLines
                            branchIndex={branch()}
                            related={related()}
                            label="三方四正"
                          />
                        </Show>
                        <div data-s-ziweireader="" class="zp-center">
                          <p data-s-ziweireader="" class="zp-center-brand">
                            {"观 易"}
                          </p>
                          <h3 data-s-ziweireader="">{"紫微斗数"}</h3>
                          <p data-s-ziweireader="">
                            {chart().gender}
                            {"命 · "}
                            {chart().fiveElementsClass}
                          </p>
                          <p data-s-ziweireader="">
                            {candidate()
                              .time.calculationTime.slice(0, 16)
                              .replace("T", " ")}
                            <br data-s-ziweireader="" />
                            {chart().lunarDate}
                            {" · "}
                            {chart().time}
                          </p>
                          <p data-s-ziweireader="" class="zp-fourpillars">
                            {chart().chineseDate}
                          </p>
                          <Show when={active()}>
                            <p data-s-ziweireader="" class="zp-center-period">
                              {date()}
                              {" · "}
                              {layer().label}
                              <br data-s-ziweireader="" />
                              {"虚岁 "}
                              {query().periods.age.nominalAge}
                            </p>
                          </Show>
                        </div>
                      </div>
                    </div>
                    <details data-s-ziweireader="" class="zr-levels">
                      <summary data-s-ziweireader="">
                        {"亮度说明 · "}
                        {chart().brightnessTable === "iztro"
                          ? "iztro 原表"
                          : "观易补表"}
                      </summary>
                      <Show when={chart().brightnessTable === "extended"}>
                        <p data-s-ziweireader="">
                          {
                            "沿用 iztro 原有标注，按本命地支补充辅煞和杂曜。参照 destiny-core 通用表，左右取中州表，禄存取全书表。不同流派有差异，可在「更多设置」中改用原表。"
                          }
                        </p>
                      </Show>
                      <p data-s-ziweireader="">
                        {
                          "星名后的小字表示亮度。「得」指得地，「不」指不得地，「闲」指闲地。留空表示没有采用值。亮度与禄、权、科、忌分开看。"
                        }
                      </p>
                    </details>
                    <div
                      data-s-ziweireader=""
                      ref={(el) => {
                        reader = el;
                      }}
                      class="zr-anchor"
                    >
                      <nav
                        data-s-ziweireader=""
                        aria-label="解盘"
                        class={["zr-tabs", sx.zrTabs]}
                      >
                        <For
                          each={Object.entries({
                            palace: "十二宫",
                            natal: "本命格局",
                            decadal: "大限",
                            yearly: "流年",
                          })}
                        >
                          {([key, text]) => (
                            <button
                              data-s-ziweireader=""
                              type="button"
                              aria-pressed={tab() === key ? "true" : "false"}
                              onClick={() => {
                                changeTab(key);
                              }}
                            >
                              {text}
                            </button>
                          )}
                        </For>
                      </nav>
                      <ZiweiPlainReading
                        topicId={contextTopic()}
                        question={originalQuestion()}
                        candidate={candidate()}
                        tab={tab()}
                        selected={selected()}
                        query={query()}
                        date={date()}
                        first={first()}
                        hour={hour}
                        onSelect={openPalace}
                        onDate={($event) => {
                          setDate($event);
                        }}
                        onBoard={showOnBoard}
                        onTab={changeTab}
                      />
                    </div>
                  </div>
                </Show>
                <p data-s-ziweireader="" class="zp-privacy">
                  {"解读取自传统象意，供自我观察。人生选择仍由你决定。"}
                </p>
              </Group>
            </Show>
          </Show>
        </div>
      </section>
    </>
  );
}
