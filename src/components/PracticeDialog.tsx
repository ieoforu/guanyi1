import { createSignal, onSettled, Show } from "solid-js";
import { type Draft, dueAfter, sources, storePractice } from "../practice.ts";
import { sx as s } from "./Practice.stylex";
export default function PracticeDialog(props: {
  draft: Draft;
  onClose: () => void;
  onSaved: () => void;
}) {
  let dialog!: HTMLDialogElement;
  let submitting = false;
  const [issue, setIssue] = createSignal("");
  const d = props.draft;
  const [masked, mask] = createSignal(false);
  onSettled(() => {
    dialog.showModal();
    const conceal = () => {
      if (document.hidden) mask(true);
    };
    document.addEventListener("visibilitychange", conceal);
    return () => {
      document.removeEventListener("visibilitychange", conceal);
      if (dialog.open) dialog.close();
    };
  });
  function save(event: SubmitEvent) {
    event.preventDefault();
    if (submitting || masked()) return;
    submitting = true;
    const data = new FormData(event.currentTarget as HTMLFormElement);
    const val = (name: string) => String(data.get(name) ?? "").trim();
    try {
      storePractice(localStorage, {
        source: d.source,
        question: val("question"),
        title: val("title"),
        basis: val("basis"),
        action: val("action"),
        due: val("due"),
        decision: val("decision"),
        at: Date.now(),
        id: crypto.randomUUID(),
        history: [],
      });
    } catch {
      submitting = false;
      setIssue("未保存。请检查必填内容、本机记录和浏览器存储权限。");
      return;
    }
    props.onSaved();
  }
  return (
    <dialog
      ref={dialog}
      class={s.panel}
      aria-labelledby="practice-heading"
      data-lenis-prevent=""
      onClose={props.onClose}
    >
      <Show when={masked()}>
        <div class={s.stack}>
          <p>复盘草稿已暂时隐藏，尚未保存。</p>
          <button type="button" class={s.primary} onClick={() => mask(false)}>
            继续填写
          </button>
          <button type="button" class={s.inline} onClick={() => dialog.close()}>
            放弃草稿
          </button>
        </div>
      </Show>
      <div hidden={masked()}>
        <form class={s.stack} onSubmit={save} autocomplete="off">
          <div class={s.row}>
            <span class={s.eyebrow}>{sources[d.source]}　/　本机复盘</span>
            <button
              type="button"
              class={s.inline}
              onClick={() => dialog.close()}
            >
              取消
            </button>
          </div>
          <h2 id="practice-heading" class={s.title}>
            给这件事留个回看日期
          </h2>
          <label>
            标题
            <input
              class={s.field}
              name="title"
              value={d.title}
              required
              maxlength="120"
            />
          </label>
          <label>
            当时的问题
            <textarea
              class={s.field}
              name="question"
              rows={2}
              required
              maxlength="800"
              value={d.question}
            />
          </label>
          <label>
            当时的依据或假设（选填）
            <textarea
              class={s.field}
              name="basis"
              rows={3}
              maxlength="2400"
              value={d.basis}
            />
          </label>
          <label>
            下一步要核实什么？
            <textarea
              class={s.field}
              name="action"
              rows={2}
              required
              maxlength="1200"
              value={d.action}
            />
          </label>
          <label>
            我的决定（选填）
            <textarea
              class={s.field}
              name="decision"
              rows={2}
              maxlength="800"
              placeholder="我决定先做什么，什么情况会让我改变主意？"
            />
          </label>
          <label>
            回看日期
            <input
              class={s.field}
              type="date"
              name="due"
              required
              value={d.due || dueAfter()}
            />
          </label>
          <p class={s.body}>
            仅保存上面的内容到此浏览器。「我的观易 →
            复盘」中可以记录进展或删除。不会发送提醒，也不会自动保存出生资料。
          </p>
          <Show when={issue()}>
            <p role="alert">{issue()}</p>
          </Show>
          <button class={s.primary} type="submit">
            保存在本机
          </button>
        </form>
      </div>
    </dialog>
  );
}
