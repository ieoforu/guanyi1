import QimenScene from "./QimenScene.tsx";
import { selectValue } from "../dom";
import { sx } from "./QimenLifeForm.stylex";
import {
  For,
  Show,
  createSignal,
  createEffect,
  onSettled,
  untrack,
} from "solid-js";

import { lifeTopics } from "../data/qimenLife.js";
import { lifeChoices } from "../data/qimenLifeChoices.js";
import { lifeCase, evidenceOptions } from "../qimenLife.js";
import "./QimenLifeForm.css";
type Topic = (typeof lifeTopics)[number];
type Step = Topic["steps"][number];
export interface LifeInput extends ReturnType<typeof lifeCase> {
  date: string;
  deadline: string;
  timePrecision: "minute" | "second";
  progressChanged: boolean;
  progressNote: string;
}
export interface StartCase {
  topicId: string;
  stepId: string;
  evidence: string;
}
interface LifeFormProps {
  subject?: string;
  question?: string;
  startCase?: StartCase;
  busy?: boolean;
  error?: string;
  now: () => string;
  onEdit?: () => void;
  onError?: (message: string) => void;
  onSubmit: (input: LifeInput) => void;
  resetVersion?: number;
}
export default function QimenLifeForm(props: LifeFormProps) {
  // The example is a starting point only. Subsequent edits belong to this draft.
  const initial = untrack(() => props.startCase);
  const initialTopic =
    lifeTopics.find((t) => t.id === initial?.topicId) ?? lifeTopics[0];
  const initialStep =
    initialTopic.id === initial?.topicId &&
    Object.hasOwn(evidenceOptions, initial.evidence)
      ? initialTopic.steps.find((s) => s.id === initial.stepId)
      : undefined;
  const [topic, setTopic] = createSignal(initialTopic),
    [step, setStep] = createSignal(initialStep ?? initialTopic.steps[0]);
  const [evidence, setEvidence] = createSignal(
    initialStep ? initial.evidence : "unknown",
  );
  const [condition, setCondition] = createSignal("unknown");
  const [originalQuestion, setOriginalQuestion] = createSignal(
    untrack(() => (initialStep ? props.question || "" : "")),
  );
  // A question edited in another module has no confirmed milestone. Offer
  // the wording only in its subject and require the user to attach it.
  const suggestedTopic = () =>
    !props.startCase && props.question?.trim()
      ? lifeTopics.find((t) => t.id === props.subject)
      : undefined;
  const fork = () => lifeChoices[step().id];
  const [chosen, choose] = createSignal(!!initialStep);
  let goal: HTMLHeadingElement;
  let scenes: HTMLDetailsElement;
  const [subject, setSubject] = createSignal(""),
    [notes, setNotes] = createSignal(""),
    [deadline, setDeadline] = createSignal(""),
    [correction, setCorrection] = createSignal("");
  const [seconds, setSeconds] = createSignal(false);
  const [date, setDate] = createSignal(untrack(() => props.now())),
    [manual, setManual] = createSignal(false),
    [changed, setChanged] = createSignal(false);
  // A new example supplies a new question, never a status inferred from prose.
  // Keep an existing draft's date, alias and notes for the user to review.
  createEffect(
    () => [props.startCase, props.question] as const,
    ([entry, question]) => {
      const next = lifeTopics.find((t) => t.id === entry?.topicId);
      const nextStep = next?.steps.find((s) => s.id === entry?.stepId);
      if (!nextStep || !Object.hasOwn(evidenceOptions, entry.evidence)) return;
      setTopic(next);
      setStep(nextStep);
      setOriginalQuestion(question || "");
      setCondition("unknown");
      resetProgress();
      setEvidence(entry.evidence);
      choose(true);
      scenes.open = false;
    },
    { defer: true },
  );
  const day = () => date().slice(0, 10);
  function pick(next: Topic) {
    scenes.open = false;
    choose(true);
    onSettled(() => {
      goal?.focus({ preventScroll: true });
      if (goal?.getBoundingClientRect().top < 65)
        goal.scrollIntoView({ block: "start", behavior: "instant" });
    });
    if (topic().id === next.id) return;
    setTopic(next);
    chooseStep(next.steps[0]);
    setSubject("");
    setNotes("");
    setDeadline("");
  }
  function chooseStep(next: Step) {
    setStep(next);
    setOriginalQuestion("");
    setCondition("unknown");
    setEvidence("unknown");
    resetProgress();
  }
  createEffect(() => props.resetVersion, resetProgress, { defer: true });
  createEffect(
    () => [
      topic(),
      step(),
      evidence(),
      condition(),
      originalQuestion(),
      subject(),
      notes(),
      deadline(),
      date(),
      manual(),
      seconds(),
      changed(),
      correction(),
    ],
    () => props.onEdit?.(),
    { defer: true },
  );
  function dayAfter(base: string, days: number) {
    if (!base) return "";
    const target = new Date(base.slice(0, 10) + "T00:00:00Z");
    target.setUTCDate(target.getUTCDate() + days);
    return target.toISOString().slice(0, 10);
  }
  function setDays(days: number) {
    const base = manual() ? date() : props.now();
    if (!manual()) setDate(base);
    setDeadline(dayAfter(base, days));
  }
  function submit() {
    if (!chosen()) return;
    if (!subject().trim()) {
      props.onError?.("请用简短的代称区分这件事。");
      return;
    }
    if (originalQuestion().length > 800) {
      props.onError?.("请将原问题控制在 800 字以内。");
      return;
    }
    const input = manual() ? date() : props.now();
    props.onSubmit({
      ...lifeCase(topic().id, step().id, subject(), notes(), evidence(), {
        originalQuestion: originalQuestion(),
        condition: condition(),
      }),
      deadline: deadline(),
      date: input,
      timePrecision: manual() && seconds() ? "second" : "minute",
      progressChanged: changed(),
      progressNote: changed() ? correction().trim() : "",
    });
  }
  function resetProgress() {
    setChanged(false);
    setCorrection("");
  }
  return (
    <>
      <section
        data-s-qimenlifeform=""
        class={["life", "qm-page", sx.layout, { "qm-picker": !chosen() }]}
      >
        <div class="qm-intent">
          <Show
            when={chosen()}
            fallback={
              <div class="qm-pick-heading">
                <h2>最近在等什么？</h2>
                <Show
                  when={suggestedTopic()}
                  fallback={<p>选一件正在发生的事，再说说走到了哪一步。</p>}
                >
                  <p>
                    选「{suggestedTopic()?.title}
                    」并核对进展后，可以带入刚才的问题。
                  </p>
                </Show>
              </div>
            }
          >
            <div class="goal" aria-live="polite">
              <Show when={originalQuestion().trim()}>
                <p class={sx.question}>原问题 · {originalQuestion()}</p>
              </Show>
              <Show
                when={
                  !originalQuestion().trim() &&
                  suggestedTopic()?.id === topic().id
                }
              >
                <div class={sx.question}>
                  <p>刚才的问题 · {props.question}</p>
                  <button
                    type="button"
                    class={["origin-link", sx.carry]}
                    onClick={() =>
                      setOriginalQuestion(props.question?.trim() || "")
                    }
                  >
                    将原话带入当前进展 ↗
                  </button>
                </div>
              </Show>
              <h3
                tabindex="-1"
                ref={(el) => {
                  goal = el;
                }}
              >
                {step().question}
              </h3>
              <p>以{step().success}为准。</p>
            </div>
          </Show>
          <details
            open={!chosen()}
            ref={(el) => {
              scenes = el;
            }}
            class="qm-scenes"
          >
            <summary>
              生活场景 <strong>{topic().title}</strong>
              <span>换个场景</span>
            </summary>
            <div
              data-s-qimenlifeform=""
              role="group"
              aria-label="生活场景"
              class={["topics", sx.topics]}
            >
              <For each={lifeTopics}>
                {(item) => (
                  <button
                    data-s-qimenlifeform=""
                    type="button"
                    aria-label={item.title}
                    class={
                      chosen() && topic().id === item.id
                        ? sx.selectedTopic
                        : sx.topic
                    }
                    aria-pressed={
                      chosen() && topic().id === item.id ? "true" : "false"
                    }
                    disabled={props.busy}
                    onClick={() => {
                      pick(item);
                    }}
                  >
                    <QimenScene id={item.id} label={item.title} />
                  </button>
                )}
              </For>
            </div>
            <Show when={chosen()}>
              <p>切换场景会清空这件事的填写内容。</p>
            </Show>
          </details>
        </div>
        <form
          data-s-qimenlifeform=""
          class="qm-case-form"
          style={{ display: chosen() ? undefined : "none" }}
          onSubmit={($event) => {
            $event.preventDefault();
            submit();
          }}
        >
          <label data-s-qimenlifeform="">
            目前进展
            <select
              data-s-qimenlifeform=""
              ref={selectValue(() => step().id)}
              onChange={($event) => {
                const next = topic().steps.find(
                  (s) => s.id === $event.currentTarget.value,
                );
                if (next) chooseStep(next);
              }}
            >
              <For each={topic().steps}>
                {(item) => (
                  <option data-s-qimenlifeform="" value={item.id}>
                    {item.stage}
                  </option>
                )}
              </For>
            </select>
          </label>
          <label data-s-qimenlifeform="">
            已有答复
            <select
              data-s-qimenlifeform=""
              value={evidence()}
              onChange={($event) => {
                setEvidence($event.currentTarget.value);
              }}
            >
              <For each={Object.entries(evidenceOptions)}>
                {([key, label]) => (
                  <option data-s-qimenlifeform="" value={key}>
                    {label}
                  </option>
                )}
              </For>
            </select>
          </label>
          <div class={sx.decision}>
            <label>
              {fork().question}
              <select
                class={sx.fact}
                name="condition"
                ref={selectValue(condition)}
                onChange={(event) => setCondition(event.currentTarget.value)}
              >
                <option value="unknown">尚未确认，先看两种情况</option>
                <option value="yes">{fork().yes.label}</option>
                <option value="no">{fork().no.label}</option>
              </select>
            </label>
          </div>
          <label data-s-qimenlifeform="">
            事情代称
            <input
              data-s-qimenlifeform=""
              value={subject()}
              required={true}
              maxlength="100"
              pattern={".*\\S.*"}
              placeholder={"例如：" + topic().example}
              onInput={($event) => {
                setSubject($event.currentTarget.value);
              }}
            />
          </label>
          <label data-s-qimenlifeform="">
            回看日期
            <input
              data-s-qimenlifeform=""
              type="date"
              value={deadline()}
              min={day()}
              required={true}
              onInput={($event) => {
                setDeadline($event.currentTarget.value);
              }}
            />
          </label>
          <div data-s-qimenlifeform="" class={["days", sx.days]}>
            <For each={[3, 7, 30]}>
              {(n) => (
                <button
                  data-s-qimenlifeform=""
                  type="button"
                  class={sx.day}
                  aria-pressed={
                    day() && deadline() === dayAfter(day(), n)
                      ? "true"
                      : "false"
                  }
                  disabled={!day() || props.busy}
                  onClick={() => {
                    setDays(n);
                  }}
                >
                  {n}
                  {" 天后"}
                </button>
              )}
            </For>
          </div>
          <p>选择你想回来核实的日期，实际发生时间由你记录。</p>
          <details class="qm-advanced">
            <summary>编辑原问题、补充情况、改时间或另存进展</summary>
            <div class={sx.options}>
              <label>
                原问题（选填）
                <textarea
                  name="originalQuestion"
                  value={originalQuestion()}
                  maxlength={800}
                  rows={2}
                  placeholder="保留原话，按上面所选的进展和标准核对。"
                  onInput={(event) =>
                    setOriginalQuestion(event.currentTarget.value)
                  }
                />
              </label>
              <label data-s-qimenlifeform="">
                {"已知情况（选填，仅作记录） "}
                <textarea
                  data-s-qimenlifeform=""
                  value={notes()}
                  maxlength="800"
                  rows="2"
                  placeholder="上次沟通确认了什么？避免填写姓名、账号等隐私信息。"
                  onInput={($event) => {
                    setNotes($event.currentTarget.value);
                  }}
                />
              </label>
              <label data-s-qimenlifeform="" class="qm-checkbox">
                <input
                  data-s-qimenlifeform=""
                  type="checkbox"
                  checked={manual()}
                  onChange={($event) => {
                    setManual($event.currentTarget.checked);
                    setDate(props.now());
                    setSeconds(false);
                  }}
                />
                {"指定起局时间（默认提交时的北京时间）"}
              </label>
              <Show when={manual()}>
                <label data-s-qimenlifeform="" class="qm-checkbox">
                  <input
                    data-s-qimenlifeform=""
                    type="checkbox"
                    checked={seconds()}
                    onChange={($event) => {
                      const enabled = $event.currentTarget.checked;
                      setSeconds(enabled);
                      if (!enabled)
                        setDate((previous) => previous.slice(0, 16));
                    }}
                  />
                  {"已核实到秒（含整分 00 秒）"}
                </label>
              </Show>
              <Show when={manual()}>
                <label data-s-qimenlifeform="">
                  {"起局时间 · 北京时间 "}
                  <input
                    data-s-qimenlifeform=""
                    type="datetime-local"
                    value={date()}
                    min="1901-01-01T00:00"
                    max="2099-12-31T23:59:59"
                    step={seconds() ? 1 : 60}
                    required={true}
                    onInput={($event) => {
                      setDate($event.currentTarget.value);
                    }}
                  />
                </label>
              </Show>
              <label data-s-qimenlifeform="" class="qm-checkbox">
                <input
                  data-s-qimenlifeform=""
                  type="checkbox"
                  checked={changed()}
                  onChange={($event) => {
                    setChanged($event.currentTarget.checked);
                  }}
                />
                {"同一事项有新进展或更正，另存一份"}
              </label>
              <Show when={changed()}>
                <label data-s-qimenlifeform="">
                  {"进展或更正说明"}
                  <input
                    data-s-qimenlifeform=""
                    required={true}
                    maxlength="500"
                    value={correction()}
                    onInput={($event) => {
                      setCorrection($event.currentTarget.value);
                    }}
                  />
                </label>
              </Show>
            </div>
          </details>
          <Show when={props.error}>
            <p data-s-qimenlifeform="" role="alert" class="qm-error">
              {props.error}
            </p>
          </Show>
          <button
            data-s-qimenlifeform=""
            type="submit"
            disabled={props.busy}
            class={["qm-primary", sx.primary]}
          >
            {props.busy ? "正在起局…" : "就这件事，看解读"}
            <span aria-hidden="true">→</span>
          </button>
          <p data-s-qimenlifeform="">
            {
              "默认按提交时的北京时间起局，记录保存在当前浏览器。解读用来梳理选择，不预测成败或日期。"
            }
          </p>
        </form>
      </section>
    </>
  );
}
