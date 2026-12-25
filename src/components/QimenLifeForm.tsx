import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  makeEmitter,
} from "../state";
import { sx } from "./QimenLifeForm.stylex";
import { For, Show, merge } from "solid-js";

import { lifeTopics } from "../data/qimenLife.js";
import { lifeCase, evidenceOptions } from "../qimenLife.js";
import "./QimenLifeForm.css";
export default function QimenLifeForm(incoming: any = {}) {
  const props = merge({ busy: false }, incoming);
  const emit = makeEmitter(props);
  const topic = cell(lifeTopics[0]),
    step = cell(topic.value.steps[0]);
  const evidence = cell("unknown");
  const subject = cell(""),
    notes = mutableCell(""),
    deadline = cell(""),
    correction = cell("");
  const seconds = cell(false);
  const date = cell(props.now()),
    manual = cell(false),
    changed = cell(false);
  const day = derived(() => date.value.slice(0, 10));
  function pick(next) {
    if (topic.value.id === next.id) return;
    topic.value = next;
    step.value = next.steps[0];
    subject.value = notes.value = deadline.value = correction.value = "";
    changed.value = false;
  }
  observe(seconds, (value) => {
    if (!value) date.value = date.value.slice(0, 16);
  });
  observe(manual, () => {
    date.value = props.now();
    seconds.value = false;
  });
  observe(step, () => {
    evidence.value = "unknown";
    changed.value = false;
    correction.value = "";
  });
  observe(
    [
      topic,
      step,
      evidence,
      subject,
      notes,
      deadline,
      date,
      manual,
      changed,
      correction,
    ],
    () => emit("edit"),
  );
  function setDays(days) {
    if (!manual.value) date.value = props.now();
    const target = new Date(day.value + "T00:00:00Z");
    target.setUTCDate(target.getUTCDate() + days);
    deadline.value = target.toISOString().slice(0, 10);
  }
  function submit() {
    const input = manual.value ? date.value : props.now();
    emit("submit", {
      ...lifeCase(
        topic.value.id,
        step.value.id,
        subject.value,
        notes.value,
        evidence.value,
      ),
      deadline: deadline.value,
      date: input,
      timePrecision: manual.value && seconds.value ? "second" : "minute",
      progressChanged: changed.value,
      progressNote: changed.value ? correction.value.trim() : "",
    });
  }
  function resetProgress() {
    changed.value = false;
    correction.value = "";
  }
  props.expose?.({
    resetProgress,
  });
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
            class={"topics " + sx.topics}
          >
            <For each={lifeTopics}>
              {(item) => (
                <button
                  data-s-qimenlifeform=""
                  type="button"
                  aria-pressed={topic.value.id === item.id ? "true" : "false"}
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
              ref={selectValue(() => step.value.id)}
              onChange={($event) => {
                step.value = topic.value.steps.find(
                  (s) => s.id === $event.currentTarget.value,
                );
              }}
            >
              <For each={topic.value.steps}>
                {(item) => (
                  <option data-s-qimenlifeform="" value={item.id}>
                    {item.stage}
                  </option>
                )}
              </For>
            </select>
          </label>
          <div data-s-qimenlifeform="" aria-live="polite" class="goal">
            <h3 data-s-qimenlifeform="">{step.value.question}</h3>
            <p data-s-qimenlifeform="">
              {"回看标准 · "}
              {step.value.success}
            </p>
          </div>
          <label data-s-qimenlifeform="">
            {"给这件事起个代称 "}
            <input
              data-s-qimenlifeform=""
              value={subject.value}
              required={true}
              maxlength="100"
              pattern={".*\\S.*"}
              placeholder={"例如：" + topic.value.example}
              onInput={($event) => {
                subject.value = $event.currentTarget.value;
              }}
            />
          </label>
          <label data-s-qimenlifeform="">
            {"关于下一步，已经收到什么答复？ "}
            <select
              data-s-qimenlifeform=""
              ref={selectValue(() => evidence.value)}
              onChange={($event) => {
                evidence.value = $event.currentTarget.value;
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
              value={notes.value}
              maxlength="800"
              rows="2"
              placeholder="上次沟通确认了什么？避免填写姓名、账号等隐私信息。"
              onInput={($event) => {
                notes.value = $event.currentTarget.value;
              }}
            />
          </label>
          <label data-s-qimenlifeform="">
            {"哪天回来核对进展？ "}
            <input
              data-s-qimenlifeform=""
              type="date"
              value={deadline.value}
              min={day.value}
              required={true}
              onInput={($event) => {
                deadline.value = $event.currentTarget.value;
              }}
            />
          </label>
          <div data-s-qimenlifeform="" class="days">
            <For each={[3, 7, 30]}>
              {(n) => (
                <button
                  data-s-qimenlifeform=""
                  type="button"
                  disabled={!day.value}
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
              checked={manual.value}
              onChange={($event) => {
                manual.value = $event.currentTarget.checked;
              }}
            />
            {"指定起局时间（默认提交时的北京时间）"}
          </label>
          <Show when={manual.value}>
            <label data-s-qimenlifeform="" class="qm-checkbox">
              <input
                data-s-qimenlifeform=""
                type="checkbox"
                checked={seconds.value}
                onChange={($event) => {
                  seconds.value = $event.currentTarget.checked;
                }}
              />
              {"已核实到秒（含整分 00 秒）"}
            </label>
          </Show>
          <Show when={manual.value}>
            <label data-s-qimenlifeform="">
              {"起局时间 · 北京时间 "}
              <input
                data-s-qimenlifeform=""
                type="datetime-local"
                value={date.value}
                min="1901-01-01T00:00"
                max="2099-12-31T23:59:59"
                step={seconds.value ? 1 : 60}
                required={true}
                onInput={($event) => {
                  date.value = $event.currentTarget.value;
                }}
              />
            </label>
          </Show>
          <label data-s-qimenlifeform="" class="qm-checkbox">
            <input
              data-s-qimenlifeform=""
              type="checkbox"
              checked={changed.value}
              onChange={($event) => {
                changed.value = $event.currentTarget.checked;
              }}
            />
            {"同一事项有新进展或更正，另存一份"}
          </label>
          <Show when={changed.value}>
            <label data-s-qimenlifeform="">
              {"进展或更正说明"}
              <input
                data-s-qimenlifeform=""
                required={true}
                maxlength="500"
                value={correction.value}
                onInput={($event) => {
                  correction.value = $event.currentTarget.value;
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
