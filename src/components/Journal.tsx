import PracticeShelf, { type ProgressDraft } from "./PracticeShelf.tsx";
import type { ReviewSeed } from "../practice.ts";
import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { ArrowRight, ArrowUpRight, Download, Plus, Search } from "../icons";
import {
  readJournal,
  studyEntries,
  type ReadingTimes,
  type JournalEntry,
  type ReadingKind,
} from "../journal.ts";
import type { Visit } from "../perspectives";
import NavSigil from "./NavSigil.tsx";
import Hexagram from "./Hexagram.tsx";
import { hexagrams } from "../engine.js";
import JournalVista from "./JournalVista.tsx";
import { sx } from "./Journal.stylex";
import "./Journal.css";

const tabs = [
  ["all", "足迹"],
  ["qimen", "问事"],
  ["ziwei", "命盘"],
  ["library", "研习"],
  ["review", "复盘"],
] as const;
const kinds = [
  ["saved", "收藏"],
  ["notes", "札记"],
  ["learned", "已研习"],
] as const;
const dayFormat = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "Asia/Shanghai",
});
function dateLabel(date: number) {
  return date > 0 && date <= 8640000000000000
    ? dayFormat.format(new Date(date))
    : "日期未记录";
}
const copy = {
  all: [
    "从一件小事开始",
    "写下正在等待的事，约一天再回来看。",
    "问一件事",
    "qimen",
  ],
  qimen: [
    "还没有问事记录",
    "等回款、拿到口头录用、准备搬家，都可以从一个小问题开始。",
    "问一件事",
    "qimen",
  ],
  ziwei: [
    "还没有保存的命盘",
    "排盘时选择保存在这台设备，下次就可以接着读。",
    "看命盘",
    "ziwei",
  ],
  library: [
    "在书里留下一笔",
    "读到喜欢的卦，可以收藏、写札记，或标记为已研习。",
    "读一卦",
    "library",
  ],
} as const;
function Eye(props: { hidden: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M2 12Q12 -2 22 12 Q12 26 2 12Z" />
      <circle cx="12" cy="12" r="3.3" />
      <Show when={props.hidden}>
        <path d="M3 3L21 21" />
      </Show>
    </svg>
  );
}
export default function Journal(props: {
  reviewRevision?: number;
  onReview?: (entry: ReviewSeed) => void;
  times: ReadingTimes;
  notes: Record<number, string>;
  learned: number[];
  saved: number[];
  go: (to: string, visit?: Visit) => void;
  openHex: (id: number, tab: string) => void;
  onExport: () => void;
  onImport: (event: Event) => void;
}) {
  const [tab, setTab] = createSignal<(typeof tabs)[number][0]>("all");
  const empty = () => {
    const key = tab();
    return key === "review" ? copy.all : copy[key];
  };
  const [kind, setKind] = createSignal<ReadingKind>("saved");
  const drafts = new Map<string, ProgressDraft>();
  const [privateMode, mask] = createSignal(true);
  const [pendingOnly, pending] = createSignal(false);
  const [query, search] = createSignal("");
  const [limit, more] = createSignal(12);
  const [journal, reload] = createSignal(
    readJournal({ getItem: (key) => localStorage.getItem(key) }),
  );
  const study = createMemo(() => studyEntries(props));
  const pendingCount = () =>
    journal().questions.filter((q) => q.pending).length;
  const activity = createMemo(() =>
    [...study(), ...journal().charts, ...journal().visits].sort(
      (a, b) => b.date - a.date,
    ),
  );
  const entries = createMemo(() => {
    const data = journal();
    if (tab() === "library") return study().filter((e) => e.kind === kind());
    if (tab() === "ziwei") return data.charts;
    if (tab() === "qimen")
      return data.questions.filter((e) => !pendingOnly() || e.pending);
    return activity();
  });
  const filtered = createMemo(() => {
    const term = query().trim().toLowerCase();
    if (!term || privateMode()) return entries();
    return entries().filter((e) =>
      [e.title, e.detail, e.label].some((t) => t.toLowerCase().includes(term)),
    );
  });
  function hide() {
    mask(true);
    search("");
    more(12);
  }
  onSettled(() => {
    const conceal = () => {
      if (document.hidden) hide();
    };
    const refresh = (event: StorageEvent) => {
      if (
        !event.key ||
        ["guanyi.qimen.records.v1", "guanyi.ziwei.history.v1"].includes(
          event.key,
        )
      )
        reload(() =>
          readJournal({ getItem: (key) => localStorage.getItem(key) }),
        );
    };
    document.addEventListener("visibilitychange", conceal);
    window.addEventListener("pagehide", hide);
    window.addEventListener("storage", refresh);
    return () => {
      document.removeEventListener("visibilitychange", conceal);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("storage", refresh);
    };
  });
  function select(value: ReturnType<typeof tab>) {
    setTab(value);
    pending(false);
    search("");
    more(12);
    if (value === "library")
      setKind(
        kinds.find(([k]) => study().some((e) => e.kind === k))?.[0] || "saved",
      );
  }
  function open(entry: JournalEntry) {
    if (entry.category === "qimen")
      props.go("qimen", { recordId: entry.recordId });
    if (entry.category === "ziwei")
      props.go("ziwei", { historySaved: entry.historySaved });
    if (entry.category === "library")
      props.openHex(entry.hex, entry.kind === "notes" ? "notes" : "study");
  }
  let upload: HTMLInputElement;
  return (
    <div class="gy-journal notebook-page" data-page-shell="">
      <header class="journal-header">
        <JournalVista />
        <div>
          <span class={sx.kicker}>观 易　 /　 本 机 手 记</span>
          <h1>我的观易</h1>
          <p>读过的卦，走过的路。</p>
        </div>
      </header>
      <div class={["journal-status", sx.row]}>
        <button
          type="button"
          class={sx.inline}
          onClick={() => {
            select("qimen");
            pending(true);
          }}
        >
          <i class={{ "has-visit": pendingCount() > 0 }} aria-hidden="true" />
          {pendingCount() ? pendingCount() + " 件问事待回看" : "暂无待回看事项"}
        </button>
        <button
          type="button"
          class={sx.inline}
          aria-pressed={!privateMode() ? "true" : "false"}
          onClick={() => (privateMode() ? mask(false) : hide())}
        >
          <Eye hidden={privateMode()} />
          {privateMode() ? "显示记录" : "隐藏记录"}
        </button>
      </div>
      <nav class="journal-tabs" aria-label="我的记录分类">
        <For each={tabs}>
          {([key, label]) => (
            <button
              type="button"
              aria-pressed={tab() === key ? "true" : "false"}
              onClick={() => select(key)}
            >
              {label}
            </button>
          )}
        </For>
      </nav>
      <Show when={tab() === "review"}>
        <PracticeShelf
          drafts={drafts}
          revision={props.reviewRevision}
          hidden={privateMode()}
          onUnlock={() => mask(false)}
          onReview={props.onReview}
        />
      </Show>
      <Show when={tab() !== "review"}>
        <Show when={journal().issues.length}>
          <p role="status">
            {journal().issues.join("、")}的部分本机记录无法读取，原数据已保留。
          </p>
        </Show>
        <Show when={tab() === "library"}>
          <p class="journal-progress">
            已研习 {props.learned.length} / 64 卦　·　待读{" "}
            {64 - props.learned.length} 卦
          </p>
          <div class="journal-filters">
            <For each={kinds}>
              {([key, label]) => (
                <button
                  type="button"
                  aria-pressed={kind() === key ? "true" : "false"}
                  onClick={() => {
                    setKind(key);
                    search("");
                    more(12);
                  }}
                >
                  {label} {study().filter((e) => e.kind === key).length}
                </button>
              )}
            </For>
          </div>
        </Show>
        <Show when={tab() === "qimen"}>
          <div class="journal-filters">
            <button
              type="button"
              aria-pressed={!pendingOnly() ? "true" : "false"}
              onClick={() => {
                pending(false);
                more(12);
              }}
            >
              全部 {journal().questions.length}
            </button>
            <button
              type="button"
              aria-pressed={pendingOnly() ? "true" : "false"}
              onClick={() => {
                pending(true);
                more(12);
              }}
            >
              待回看 {pendingCount()}
            </button>
          </div>
        </Show>
        <Show
          when={entries().length > 0}
          fallback={
            <div class="journal-empty">
              <h2>{pendingOnly() ? "没有待回看的事" : empty()[0]}</h2>
              <p>
                {pendingOnly()
                  ? "有新的进展，仍可以回到原局继续记录。"
                  : empty()[1]}
              </p>
              <button class={sx.inline} onClick={() => props.go(empty()[3])}>
                {empty()[2]}
                <ArrowRight size={16} />
              </button>
            </div>
          }
        >
          <Show
            when={!privateMode()}
            fallback={
              <div class="journal-empty">
                <h2>已收起 {entries().length} 条记录</h2>
                <p>只在这台设备上查看。切到后台或离开这里，内容会再次收起。</p>
                <button class={sx.inline} onClick={() => mask(false)}>
                  展开查看 <ArrowRight size={16} />
                </button>
              </div>
            }
          >
            <label class="journal-search">
              <Search size={16} />
              <input
                type="search"
                aria-label="搜索当前记录"
                placeholder="搜索当前记录"
                value={query()}
                onInput={(e) => {
                  search(e.currentTarget.value);
                  more(12);
                }}
              />
            </label>
            <Show when={!filtered().length}>
              <p class="journal-progress">没有找到相关记录，换个词试试。</p>
            </Show>
            <ol class="journal-timeline">
              <For each={filtered().slice(0, limit())}>
                {(entry, i) => (
                  <li data-category={entry.category}>
                    <Show
                      when={
                        tab() === "all" &&
                        (i() === 0 ||
                          dateLabel(filtered()[i() - 1]?.date) !==
                            dateLabel(entry.date))
                      }
                    >
                      <div class="journal-date">{dateLabel(entry.date)}</div>
                    </Show>
                    <button
                      class="journal-entry"
                      type="button"
                      onClick={() => open(entry)}
                    >
                      <Show
                        when={entry.hex}
                        fallback={<NavSigil kind={entry.category} />}
                      >
                        <Hexagram
                          bits={hexagrams[entry.hex - 1].bits}
                          size="tiny"
                        />
                      </Show>
                      <span>
                        <small>
                          {entry.label}
                          {tab() === "all"
                            ? ""
                            : entry.pending && entry.deadline
                              ? "　·　" + entry.deadline + " 回看"
                              : "　·　" + dateLabel(entry.date)}
                        </small>
                        <strong>{entry.title}</strong>
                        <Show when={entry.detail !== entry.title}>
                          <span>{entry.detail}</span>
                        </Show>
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  </li>
                )}
              </For>
            </ol>
            <Show when={filtered().length > limit()}>
              <button class={sx.inline} onClick={() => more((n) => n + 12)}>
                继续看更早的记录 <Plus size={15} />
              </button>
            </Show>
          </Show>
        </Show>
        <Show when={tab() !== "all" && entries().length > 0}>
          <button
            type="button"
            class={sx.inline}
            onClick={() => props.go(empty()[3])}
          >
            <Plus size={16} />
            {empty()[2]}
          </button>
        </Show>
      </Show>
      <button type="button" class={sx.inline} onClick={() => props.go("cases")}>
        去案例馆练习 <ArrowRight size={15} />
      </button>
      <details class="journal-backup">
        <summary>本机存储与备份</summary>
        <p>
          清除浏览器数据或更换设备前，请保留一份备份。隐藏记录只收起页面内容，在共用设备上请留意隐私。
        </p>
        <h3>易经研习</h3>
        <p>
          包含收藏、研习进度、札记、已有的记录日期及旧版研习记录。合并时，同一卦的札记会采用备份中的文字。
        </p>
        <div class={sx.row}>
          <button class={sx.inline} onClick={props.onExport}>
            <Download size={15} />
            导出研习备份
          </button>
          <button class={sx.inline} onClick={() => upload.click()}>
            <Plus size={15} />
            导入研习备份
          </button>
          <input
            type="file"
            ref={(el) => {
              upload = el;
            }}
            accept=".json,application/json"
            hidden
            onChange={props.onImport}
          />
        </div>
        <h3>奇门与紫微</h3>
        <p>
          奇门原局和回访可在档案中单独导出。已保存的出生资料只在本机使用，不包含在研习备份里，可到紫微页管理或删除。
        </p>
        <div class={sx.row}>
          <button
            class={sx.inline}
            onClick={() => props.go("qimen", { archive: true })}
          >
            奇门档案 <ArrowUpRight size={15} />
          </button>
          <button class={sx.inline} onClick={() => props.go("ziwei")}>
            紫微命盘 <ArrowUpRight size={15} />
          </button>
        </div>
      </details>
    </div>
  );
}
