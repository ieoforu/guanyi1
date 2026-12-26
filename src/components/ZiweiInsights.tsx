import { For, Show, createMemo, createSignal, createEffect } from "solid-js";
import {
  lifeSubjects,
  lifeStage,
  lifeTopic,
  readLifeDecision,
} from "../ziweiLifeDecisions.js";
import { ZIWEI_BRANCH_POSITIONS } from "../ziweiBase.js";
import type { ReadingProps } from "./ZiweiPlainReading.tsx";
import { sx } from "./ZiweiInsights.stylex";
import "./ZiweiInsights.css";

type InsightProps = {
  chart: ReadingProps["candidate"]["chart"];
  candidate?: ReadingProps["candidate"];
  selectedDate?: string;
  question?: string;
  onQuestion?: (value: string) => void;
  onReview?: (entry: {
    title: string;
    question: string;
    action: string;
    basis: string;
  }) => void;
  mode: string;
  topicId: string;
  onTopic: (id: string) => void;
  onEvidence: (branchIndex: number, source: HTMLButtonElement) => void;
  onExplore: () => void;
};

const subjects = lifeSubjects.filter((t) => t.id !== "self");
const answers = [
  ["yes", "是"],
  ["no", "还没有"],
  ["", "不确定"],
];

export default function ZiweiInsights(props: InsightProps) {
  const self = createMemo(() => props.mode === "self");
  const topicId = createMemo(() => (self() ? "self" : props.topicId));
  const stage = createMemo(() =>
    lifeStage(props.chart, props.candidate, props.selectedDate),
  );
  const [customQuestion, setCustomQuestion] = createSignal<string>();
  const question = createMemo(() => customQuestion() ?? props.question ?? "");
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createSignal("");
  const [choice, setChoice] = createSignal<string>();
  const [answer, setAnswer] = createSignal("");
  const [other, setOther] = createSignal(false);
  const [rejected, setRejected] = createSignal(false);

  function choose(id?: string) {
    setChoice(id);
    setAnswer("");
    setRejected(false);
  }
  function changeQuestion() {
    const text = draft().trim();
    setCustomQuestion(text);
    setEditing(false);
    choose();
    props.onQuestion?.(text);
  }

  // Do not let a reply or someone else's question follow a different chart.
  // Visiting an evidence palace keeps this component mounted.
  createEffect(
    () => [props.chart, props.question, topicId(), stage()],
    () => {
      choose();
      setEditing(false);
      setDraft("");
      setCustomQuestion(undefined);
      setOther(false);
    },
    { defer: true },
  );

  const reading = createMemo(() =>
    readLifeDecision(props.chart, {
      candidate: props.candidate,
      selectedDate: props.selectedDate,
      topicId: topicId(),
      question: question(),
      sceneId: choice(),
      answer: answer(),
      role: other() ? "other" : "self",
      rejected: rejected(),
    }),
  );
  const topic = () => reading().topic;
  const option = () => reading().option;
  const frame = () => reading().frame;
  const rows = createMemo(() =>
    reading().rows.map((r) => {
      const [row, col] = ZIWEI_BRANCH_POSITIONS[r.branch];
      return { ...r, row, col };
    }),
  );
  const situationName = () =>
    stage() === "early"
      ? "照护者视角"
      : other()
        ? "陪家人看"
        : stage() === "school"
          ? "学习与成长"
          : "本命观察";
  const pickStyle = (picked: boolean) => (picked ? sx.picked : sx.choice);
  return (
    <section
      class={["zi-insights", sx.section]}
      aria-label={self() ? "认识自己的解读" : "人生主题解读"}
    >
      <Show when={!self()}>
        <label class={["zi-topic", sx.topic]}>
          <span>想了解什么</span>
          <select
            value={topic().id}
            onChange={(event) => props.onTopic(event.currentTarget.value)}
          >
            <For each={subjects}>
              {(item) => (
                <option value={item.id}>
                  {lifeTopic(item.id, stage()).name}
                </option>
              )}
            </For>
          </select>
        </label>
      </Show>
      <div class={sx.tools}>
        <span class={sx.muted}>{situationName()}</span>
        <Show when={stage() === "adult" || stage() === "school"}>
          <button
            type="button"
            class={sx.textButton}
            aria-pressed={other() ? "true" : "false"}
            onClick={() => {
              setOther(!other());
              setAnswer("");
            }}
          >
            {other() ? "切回本人" : "改为陪家人看"}
          </button>
        </Show>
        <button
          type="button"
          class={sx.textButton}
          aria-expanded={editing() ? "true" : "false"}
          onClick={() => {
            setDraft(question());
            setEditing(!editing());
          }}
        >
          {editing() ? "取消编辑" : question() ? "修改问题" : "写下问题"}
        </button>
      </div>
      <Show when={editing()}>
        <div class={sx.editor}>
          <textarea
            aria-label="本次想问的问题"
            rows={3}
            maxlength={240}
            placeholder="写下想核实的一件事，留空可回到概览"
            value={draft()}
            onInput={(event) => setDraft(event.currentTarget.value)}
            class={sx.question}
          />
          <div class={sx.tools}>
            <small class={sx.muted}>用于匹配情境，可自行改选</small>
            <button type="button" class={sx.picked} onClick={changeQuestion}>
              使用这个问题
            </button>
          </div>
        </div>
      </Show>
      <Show when={question()}>
        <p class={["zi-original", sx.original]}>{question()}</p>
      </Show>
      <Show when={!reading().blocked}>
        <div
          class={["zi-scenarios", sx.choices]}
          role="group"
          aria-label="选择生活情境"
        >
          <button
            type="button"
            class={pickStyle(!option())}
            aria-pressed={!option() ? "true" : "false"}
            onClick={() => {
              if (option()) choose("");
            }}
          >
            概览
          </button>
          <For each={topic().options}>
            {(item) => (
              <button
                type="button"
                class={pickStyle(option()?.id === item.id)}
                data-scene={item.id}
                aria-pressed={option()?.id === item.id ? "true" : "false"}
                onClick={() => {
                  if (option()?.id !== item.id) choose(item.id);
                }}
              >
                {item.label}
              </button>
            )}
          </For>
        </div>
        <Show when={question() && !option() && choice() === undefined}>
          <p class={sx.muted}>
            暂时没找到对应的具体情境，以下是本题概览。可以自己选择更贴近的一项。
          </p>
        </Show>
      </Show>
      <header aria-live="polite">
        <h2>{reading().title}</h2>
        <Show when={option()}>
          <div
            role="group"
            aria-label="核对实际情况"
            class={["zi-responses", sx.choices]}
          >
            <For each={answers}>
              {([id, label]) => (
                <button
                  type="button"
                  aria-pressed={reading().response === id ? "true" : "false"}
                  class={pickStyle(reading().response === id)}
                  onClick={() => setAnswer(id)}
                >
                  {label}
                </button>
              )}
            </For>
          </div>
        </Show>
      </header>
      <aside class="zi-action" aria-live="polite">
        <h3>
          {reading().blocked
            ? "现在可以做的事"
            : reading().response
              ? "根据你的回答"
              : "可以先这样做"}
        </h3>
        <p>{reading().action}</p>
      </aside>
      <Show when={!reading().blocked}>
        <div class={sx.reflection}>
          <p class="zi-observation" aria-live="polite">
            {reading().lead}
          </p>
          <Show when={reading().counter}>
            <p class={sx.muted}>{reading().counter}</p>
          </Show>
          <Show when={reading().note}>
            <p class={sx.muted}>{reading().note}</p>
          </Show>
          <div class={sx.tools}>
            <Show
              when={stage() === "adult" && topicId() !== "health" && !other()}
            >
              <button
                type="button"
                class={sx.textButton}
                aria-pressed={rejected() ? "true" : "false"}
                onClick={() => {
                  setAnswer("");
                  setRejected(!rejected());
                }}
              >
                {rejected() ? "恢复这条解读" : "与我情况不同"}
              </button>
            </Show>
            <Show when={props.onReview}>
              <button
                type="button"
                class={sx.textButton}
                onClick={() => props.onReview(reading().review)}
              >
                记下这次观察
              </button>
            </Show>
          </div>
        </div>
        <details class={sx.evidence}>
          <summary class={sx.summary}>
            {reading().restricted ? "只看盘面位置" : "为什么这样看"} ·{" "}
            {frame().anchor}
          </summary>
          <p>
            {frame().anchor}本宫 · {frame().local}
          </p>
          <Show when={frame().body}>
            <p>身宫在{frame().body}</p>
          </Show>
          <Show when={frame().reference}>
            <p>
              借看对宫 · {frame().reference}
              。亮度和生年四化都留在对宫，不与本宫星曜合成同宫组合。
            </p>
          </Show>
          <For each={frame().linked}>
            {(side) => (
              <button
                type="button"
                class={sx.side}
                onClick={(e) => props.onEvidence(side.branch, e.currentTarget)}
              >
                {side.role} · {side.label}　{side.stars} ↗
              </button>
            )}
          </For>
          <Show when={frame().synoptic}>
            <p>{frame().synoptic}</p>
          </Show>
          <Show when={frame().mirror}>
            <p>{frame().mirror}</p>
          </Show>
          <p class={sx.muted}>
            按所选本命盘的星位、亮度和生年四化阅读。生活例子由观易整理，问题和回答只决定对照的情境。
            {props.selectedDate
              ? "按 " + props.selectedDate + " 的年龄选例。"
              : ""}
            此处不推断具体年份的结果。
          </p>
        </details>
        <div class={sx.rows}>
          <For each={rows()}>
            {(row) => (
              <button
                type="button"
                class={["zi-insight", sx.insight]}
                data-palace={row.palace}
                onClick={(event) =>
                  props.onEvidence(row.branch, event.currentTarget)
                }
              >
                <span class="zi-heading">{row.heading}</span>
                <Show when={row.text}>
                  <span class="zi-copy">{row.text}</span>
                </Show>
                <span class={["zi-link", sx.link]}>
                  <svg
                    viewBox="0 0 24 24"
                    width="21"
                    height="21"
                    aria-hidden="true"
                  >
                    <path
                      d="M1 1h22v22H1zM6.5 1v22M17.5 1v22M1 6.5h22M1 17.5h22M12 1v5.5m0 11V23M1 12h5.5m11 0H23"
                      stroke="currentColor"
                      fill="none"
                      stroke-width=".9"
                      opacity=".68"
                    />
                    <rect
                      x={1 + 5.5 * (row.col - 1)}
                      y={1 + 5.5 * (row.row - 1)}
                      width="5.5"
                      height="5.5"
                      fill="currentColor"
                    />
                  </svg>
                  <span>
                    查看{row.palace}依据{" "}
                    <span class="zi-source">· {row.source}</span>
                  </span>
                  <span aria-hidden="true">↗</span>
                </span>
              </button>
            )}
          </For>
        </div>
        <Show when={reading().portrait}>
          <aside class="zi-action">
            <h3>你擅长的事</h3>
            <p>{reading().portrait.strength}</p>
            <h3>也给自己提个醒</h3>
            <p>{reading().portrait.watch}</p>
          </aside>
        </Show>
      </Show>
      <Show when={self()}>
        <button type="button" class="zi-next" onClick={props.onExplore}>
          探索人生　<span>工作、关系与生活</span>　→
        </button>
      </Show>
    </section>
  );
}
