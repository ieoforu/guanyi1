import {
  createEffect,
  For,
  Show,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js";
import {
  annualRecord,
  dayOf,
  nextDue,
  outcomes,
  PRACTICE_KEY,
  readPractice,
  sources,
  updatePractice,
  type Practice,
  type Outcome,
  type FollowUp,
  type ReviewSeed,
} from "../practice.ts";
import { sx as s } from "./Practice.stylex";
const when = (t: number) => dayOf(new Date(t));
export type ProgressDraft = {
  at: number;
  count: number;
  result: string;
  outcome: string;
  next: string;
  revisit: string;
};
export default function PracticeShelf(props: {
  drafts?: Map<string, ProgressDraft>;
  hidden: boolean;
  onUnlock: () => void;
  onReview?: (entry: ReviewSeed) => void;
  revision?: number;
}) {
  // Only this Journal instance owns the unsubmitted text. Private mode removes all editors from the DOM.
  const drafts = props.drafts ?? new Map<string, ProgressDraft>();
  const draft = (r: Practice) => drafts.get(r.id);
  function preserve(event: Event, r: Practice) {
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const field = (key: string) => String(data.get(key) ?? "");
    drafts.set(r.id, {
      at: r.at,
      count: draft(r)?.count ?? r.history.length,
      result: field("result"),
      outcome: field("outcome"),
      next: field("next"),
      revisit: field("revisit"),
    });
  }
  const [items, setItems] = createSignal<Practice[]>([]);
  const [error, setError] = createSignal("");
  const [mode, setMode] = createSignal("all");
  const [term, search] = createSignal("");
  const [selectedYear, select] = createSignal(dayOf().slice(0, 4));
  const [today, setToday] = createSignal(dayOf());
  function refresh() {
    try {
      const records = readPractice(localStorage);
      const created = new Map(records.map((r) => [r.id, r.at]));
      for (const [id, d] of drafts)
        if (created.get(id) !== d.at) drafts.delete(id);
      setItems(records);
      setError("");
      setToday(dayOf());
    } catch {
      setItems([]);
      setError("本机记录暂时无法读取，已保留原数据。");
    }
  }
  createEffect(() => props.revision, refresh, { defer: true });
  onSettled(() => {
    refresh();
    const reload = (event: StorageEvent) => {
      if (!event.key || event.key === PRACTICE_KEY) refresh();
    };
    const reset = () => {
      if (document.hidden) search("");
      else refresh();
    };
    window.addEventListener("storage", reload);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("storage", reload);
      document.removeEventListener("visibilitychange", reset);
    };
  });
  const years = createMemo(() =>
    [
      ...new Set([
        today().slice(0, 4),
        ...items().flatMap((r) =>
          [r.at, ...r.history.map((n) => n.at)].map((d) => when(d).slice(0, 4)),
        ),
      ]),
    ]
      .sort()
      .reverse(),
  );
  const year = () =>
    years().includes(selectedYear()) ? selectedYear() : years()[0];
  const summary = createMemo(() => annualRecord(items(), year()));
  const due = (r: Practice) => !!nextDue(r) && nextDue(r) <= today();
  const active = createMemo(() =>
    items()
      .filter((r) => {
        if (mode() === "due" && !due(r)) return false;
        if (mode() === "open" && !nextDue(r)) return false;
        if (mode() === "done" && nextDue(r)) return false;
        if (!term().trim()) return true;
        return [
          sources[r.source],
          r.title,
          r.question,
          r.action,
          r.basis,
          r.decision,
          ...r.history.map((n) => n.result + " " + n.next),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term().trim().toLowerCase());
      })
      .sort(
        (a, b) =>
          Number(due(b)) - Number(due(a)) ||
          (nextDue(a) || "9999").localeCompare(nextDue(b) || "9999") ||
          b.at - a.at,
      ),
  );
  function update(row: Practice, note: FollowUp | null) {
    try {
      const next = updatePractice(localStorage, row, note);
      drafts.delete(row.id);
      setItems(next);
      setError("");
    } catch {
      setError(
        "这次更改未保存。请检查存储权限，或重新读取其他窗口更新的记录。",
      );
    }
  }
  function add(event: SubmitEvent, row: Practice) {
    event.preventDefault();
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    update(row, {
      at: Date.now(),
      outcome: get("outcome") as Outcome,
      result: get("result"),
      next: get("next"),
      revisit: get("revisit"),
    });
  }
  return (
    <section aria-label="我的复盘" class={s.stack}>
      <div class={s.row}>
        <span class={s.eyebrow}>
          {items().length} 件事　·　{items().filter(due).length} 件到期
        </span>
        <Show when={props.onReview}>
          <button
            type="button"
            class={s.inline}
            onClick={() =>
              props.onReview({ title: "", question: "", action: "", basis: "" })
            }
          >
            ＋ 记一件事
          </button>
        </Show>
      </div>
      <Show when={error()}>
        <div role="alert">
          {error()}{" "}
          <button class={s.inline} onClick={refresh}>
            重新读取
          </button>
        </div>
      </Show>
      <Show
        when={items().length > 0}
        fallback={
          <p>
            从一次决定开始。在易经、紫微、奇门或案例里留下问题，过些日子回来对照实际进展。
          </p>
        }
      >
        <Show
          when={!props.hidden}
          fallback={
            <div class={s.block}>
              <p>记录已隐藏。展开后可以补写进展、回顾一年里的决定。</p>
              <button
                class={s.inline}
                onClick={() => {
                  search("");
                  props.onUnlock();
                }}
              >
                查看我的复盘
              </button>
            </div>
          }
        >
          <details class="practice-year">
            <summary>年度回顾　·　{year()} 年</summary>
            <div class={s.stack}>
              <label>
                回顾哪一年
                <select
                  class={s.field}
                  value={year()}
                  onChange={(e) => select(e.currentTarget.value)}
                >
                  <For each={years()}>
                    {(y) => <option value={y}>{y}</option>}
                  </For>
                </select>
              </label>
              <p>
                写下 {summary().started} 件事，补记 {summary().notes.length}{" "}
                次进展。
                {summary().changed
                  ? "其中 " +
                    summary().changed +
                    " 次与最初判断有出入。回看当时漏掉了什么条件。"
                  : "保留当时的判断，再看哪些经验能用到下一次。"}
              </p>
              <For each={summary().notes}>
                {(item) => (
                  <div class={s.line}>
                    <span class={s.eyebrow}>
                      {when(item.note.at)} · {item.row.title} ·{" "}
                      {outcomes[item.note.outcome]}
                    </span>
                    <p>{item.note.result}</p>
                    <Show when={item.note.next}>
                      <p>下次尝试　{item.note.next}</p>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </details>
          <div class="journal-filters">
            <For
              each={[
                ["all", "全部"],
                ["due", "到期"],
                ["open", "待回看"],
                ["done", "已完成"],
              ]}
            >
              {([key, label]) => (
                <button
                  type="button"
                  aria-pressed={mode() === key ? "true" : "false"}
                  onClick={() => setMode(key)}
                >
                  {label}
                </button>
              )}
            </For>
          </div>
          <input
            class={s.field}
            type="search"
            autocomplete="off"
            aria-label="搜索复盘"
            placeholder="查问题、决定或实际进展"
            value={term()}
            onInput={(e) => search(e.currentTarget.value)}
          />
          <For each={active()} fallback={<p>没有符合条件的记录。</p>}>
            {(row) => (
              <details class="practice-record">
                <summary>
                  <span class={s.eyebrow}>
                    {sources[row.source]}　·　
                    {nextDue(row)
                      ? (due(row) ? "已到回看日 " : "下次回看 ") + nextDue(row)
                      : "已完成"}
                  </span>
                  <br />
                  {row.title}
                </summary>
                <div class={s.stack}>
                  <p>
                    {when(row.at)}　{row.question}
                  </p>
                  <Show when={row.basis}>
                    <p>当时的依据　{row.basis}</p>
                  </Show>
                  <p>准备核实　{row.action}</p>
                  <Show when={row.decision}>
                    <p>我的决定　{row.decision}</p>
                  </Show>
                  <For each={row.history}>
                    {(n) => (
                      <div class={s.line}>
                        <span class={s.eyebrow}>
                          {when(n.at)}　{outcomes[n.outcome]}
                        </span>
                        <p>{n.result}</p>
                        <Show when={n.next}>
                          <p>下次尝试　{n.next}</p>
                        </Show>
                      </div>
                    )}
                  </For>
                  <Show
                    when={draft(row) && draft(row).count !== row.history.length}
                  >
                    <p role="status">
                      此记录在其他窗口已有更新。请核对最新进展后再保存草稿。
                    </p>
                  </Show>
                  <form
                    class={s.stack}
                    autocomplete="off"
                    onInput={(e) => preserve(e, row)}
                    onChange={(e) => preserve(e, row)}
                    onSubmit={(event) => add(event, row)}
                  >
                    <label>
                      后来发生了什么？
                      <textarea
                        name="result"
                        value={draft(row)?.result ?? ""}
                        class={s.field}
                        maxlength="1600"
                        rows={3}
                        required
                        placeholder="记一件实际发生的事，或一条推翻了原判断的信息。"
                      />
                    </label>
                    <label>
                      和当初的想法相比
                      <select
                        class={s.field}
                        name="outcome"
                        value={draft(row)?.outcome ?? ""}
                        required
                      >
                        <option value="">选择一项</option>
                        <For each={Object.entries(outcomes)}>
                          {([id, label]) => <option value={id}>{label}</option>}
                        </For>
                      </select>
                    </label>
                    <label>
                      下次可以怎么做（选填）
                      <textarea
                        class={s.field}
                        name="next"
                        value={draft(row)?.next ?? ""}
                        maxlength="800"
                        rows={2}
                      />
                    </label>
                    <label>
                      再看一次（留空就标记为完成）
                      <input
                        class={s.field}
                        type="date"
                        name="revisit"
                        value={draft(row)?.revisit ?? ""}
                        min={today()}
                      />
                    </label>
                    <div class={s.row}>
                      <button type="submit" class={s.primary}>
                        保存进展
                      </button>
                      <button
                        class={s.inline}
                        type="button"
                        onClick={() => {
                          if (confirm("删除这件事及全部进展？操作无法撤销。"))
                            update(row, null);
                        }}
                      >
                        删除本条
                      </button>
                    </div>
                  </form>
                </div>
              </details>
            )}
          </For>
        </Show>
      </Show>
      <p>
        复盘仅保存在当前浏览器，清除站点数据后会丢失。与研习备份、命盘和奇门原局分别保存、分别删除。
      </p>
    </section>
  );
}
