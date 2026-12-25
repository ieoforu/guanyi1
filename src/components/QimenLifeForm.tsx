import { selectValue } from "../dom";
import { sx } from "./QimenLifeForm.stylex";
import { For, Show, createSignal, createEffect } from "solid-js";

import { lifeTopics } from "../data/qimenLife.js";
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
interface LifeFormProps {
  busy?: boolean;
  error?: string;
  now: () => string;
  onEdit?: () => void;
  onError?: (message: string) => void;
  onSubmit: (input: LifeInput) => void;
  resetVersion?: number;
}
export default function QimenLifeForm(props: LifeFormProps) {
  const [topic, setTopic] = createSignal(lifeTopics[0]),
    [step, setStep] = createSignal(lifeTopics[0].steps[0]);
  const [evidence, setEvidence] = createSignal("unknown");
  const [subject, setSubject] = createSignal(""),
    [notes, setNotes] = createSignal(""),
    [deadline, setDeadline] = createSignal(""),
    [correction, setCorrection] = createSignal("");
  const [seconds, setSeconds] = createSignal(false);
  const [date, setDate] = createSignal(props.now()),
    [manual, setManual] = createSignal(false),
    [changed, setChanged] = createSignal(false);
  const day = () => date().slice(0, 10);
  function pick(next: Topic) {
    if (topic().id === next.id) return;
    setTopic(next);
    chooseStep(next.steps[0]);
    setSubject("");
    setNotes("");
    setDeadline("");
  }
  function chooseStep(next: Step) {
    setStep(next);
    setEvidence("unknown");
    resetProgress();
  }
  createEffect(() => props.resetVersion, resetProgress, { defer: true });
  createEffect(
    () => [
      topic(),
      step(),
      evidence(),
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
  function setDays(days: number) {
    const base = manual() ? date() : props.now();
    if (!manual()) setDate(base);
    const target = new Date(base.slice(0, 10) + "T00:00:00Z");
    target.setUTCDate(target.getUTCDate() + days);
    setDeadline(target.toISOString().slice(0, 10));
  }
  function submit() {
    if (!subject().trim()) {
      props.onError?.("请用简短的代称区分这件事。");
      return;
    }
    const input = manual() ? date() : props.now();
    props.onSubmit({
      ...lifeCase(topic().id, step().id, subject(), notes(), evidence()),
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
      <section data-s-qimenlifeform="" class="qm-ask life">
        <div data-s-qimenlifeform="" class="qm-form-intro">
          <span data-s-qimenlifeform="" class="origin-eyebrow">
            {"01 / 选择一件事"}
          </span>
          <h2 data-s-qimenlifeform="">{"最近在等什么？"}</h2>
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
                  class={topic().id === item.id ? sx.selectedTopic : sx.topic}
                  aria-pressed={topic().id === item.id ? "true" : "false"}
                  disabled={props.busy}
                  onClick={() => {
                    pick(item);
                  }}
                >
                  {item.title}
                </button>
              )}
            </For>
          </div>
          <p data-s-qimenlifeform="">
            {
              "每次看一个进展。切换场景会清空这件事的填写内容。想自己写问题或同时问几件事，可用上方「自定义研习」。"
            }
          </p>
        </div>
        <form
          data-s-qimenlifeform=""
          class="qm-case-form"
          onSubmit={($event) => {
            $event.preventDefault();
            submit();
          }}
        >
          <label data-s-qimenlifeform="">
            {"现在走到哪一步了？ "}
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
          <div data-s-qimenlifeform="" aria-live="polite" class="goal">
            <h3 data-s-qimenlifeform="">{step().question}</h3>
            <p data-s-qimenlifeform="">
              {"回看标准 · "}
              {step().success}
            </p>
          </div>
          <label data-s-qimenlifeform="">
            {"给这件事起个代称 "}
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
            {"关于下一步，已经收到什么答复？ "}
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
          <label data-s-qimenlifeform="">
            {"哪天回来核对进展？ "}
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
                  disabled={!day()}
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
                  if (!enabled) setDate((previous) => previous.slice(0, 16));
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
          <Show when={props.error}>
            <p data-s-qimenlifeform="" role="alert" class="qm-error">
              {props.error}
            </p>
          </Show>
          <button
            data-s-qimenlifeform=""
            type="submit"
            disabled={props.busy}
            class="origin-gold-button"
          >
            {props.busy ? "正在起局" : "起局看解读"}
            {" ↗"}
          </button>
          <p data-s-qimenlifeform="">
            {"记录保存在当前浏览器。解读用于梳理选择，不预测成败或具体日期。"}
          </p>
        </form>
      </section>
    </>
  );
}
