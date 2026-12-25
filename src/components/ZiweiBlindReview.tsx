import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  onCleanup,
  makeEmitter,
} from "../state";
import { sx } from "./ZiweiBlindReview.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";

import { experiment, MAX_FILE_BYTES } from "../ziweiForecast.js";
import {
  exportBlindSheet,
  readBlindSheet,
  answerBlindSheet,
  applyBlindAnswers,
} from "../ziweiBlindReview.js";
import "./ZiweiBlindReview.css";
export default function ZiweiBlindReview(incoming: any = {}) {
  const props = merge({ disabled: false }, incoming);
  const emit = makeEmitter(props);
  const rows = cell([]),
    answers = mutableCell({}),
    error = cell(""),
    notice = cell(""),
    working = cell(false),
    finished = cell(false);
  const due = derived(
    () => props.records.filter((r) => !r.result && props.day > r.end).length,
  );
  let token = 0;
  function clear() {
    token++;
    working.value = false;
    rows.value = [];
    answers.value = {};
    finished.value = false;
    notice.value = "";
    error.value = "";
    emit("mask", false);
  }
  onCleanup(() => {
    token++;
  });
  observe(() => props.day, clear);
  function download(text, name) {
    const a = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob([text], {
          type: "application/json",
        }),
      );
    a.href = url;
    a.download = "guanyi-" + name + "-" + props.day + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function run(mode, e?: any) {
    const file = e?.target?.files?.[0];
    if (e?.target) e.target.value = "";
    if (
      working.value ||
      props.disabled ||
      (!file && ["load", "merge"].includes(mode))
    )
      return;
    const n = ++token,
      original = props.records,
      day = props.day;
    const active = () =>
      token === n && original === props.records && !props.disabled;
    working.value = true;
    error.value = "";
    notice.value = "";
    try {
      if (file && file.size > MAX_FILE_BYTES)
        throw new Error("文件超过 2 MB。");
      if (mode === "export") {
        const text = await exportBlindSheet(original, day);
        if (active()) {
          download(text, "blind");
          notice.value = "请保留个人记录原件，只将盲核题单交给核对人。";
        }
      } else if (mode === "load") {
        const cases = readBlindSheet(await file.text(), day);
        if (!active() || original.length) return;
        answers.value = Object.fromEntries(
          cases.map((c) => [
            c.id,
            {
              answer: "",
              occurred: "",
              checked: false,
            },
          ]),
        );
        rows.value = cases;
        emit("mask", true);
      } else if (mode === "save") {
        download(answerBlindSheet(rows.value, answers.value, day), "return");
        finished.value = true;
        notice.value =
          "回执已生成。由持有个人原件的登记人合并，核对页不显示预测。";
      } else if (mode === "merge") {
        const records = await applyBlindAnswers(
          await file.text(),
          original,
          day,
        );
        if (active()) {
          emit("update-records", records);
          notice.value = "回执已核对并合并。请在上方重新导出个人记录。";
        }
      }
    } catch (err) {
      if (n === token) error.value = err.message;
    } finally {
      if (n === token) working.value = false;
    }
  }

  return (
    <>
      <details
        data-s-ziweiblindreview=""
        open={rows.value.length > 0 || undefined}
        class={"blind " + sx.blind}
      >
        <summary data-s-ziweiblindreview="">
          {"独立盲核 · 隐藏两种判断"}
        </summary>
        <Show when={!rows.value.length}>
          <p data-s-ziweiblindreview="" class="note">
            {
              "先保存完整个人记录。登记人只分享题单和必要的经同意的核对材料，核对人在空白页面导入题单，逐项核实后交回回执。文件全程在本机处理。"
            }
          </p>
        </Show>
        <Show
          when={props.records.length}
          fallback={
            <Show
              when={!rows.value.length}
              fallback={
                <Group>
                  <p data-s-ziweiblindreview="">
                    {
                      "已隐藏现实判断与盘面判断。核对人只按原来的事件定义和证据填答，不能确认的请选资料不足。"
                    }
                  </p>
                  <form
                    data-s-ziweiblindreview=""
                    onSubmit={($event) => {
                      $event.preventDefault();
                      {
                        run("save");
                      }
                    }}
                  >
                    <For each={rows.value}>
                      {(c) => (
                        <fieldset
                          data-s-ziweiblindreview=""
                          disabled={finished.value}
                        >
                          <legend data-s-ziweiblindreview="">
                            {experiment(c.event).title}
                            {" · "}
                            {c.start}
                            {" 至 "}
                            {c.end}
                          </legend>
                          <p data-s-ziweiblindreview="">
                            {"以下“下月”指上方观察期。"}
                            {experiment(c.event).eligible}
                            {experiment(c.event).outcome}
                          </p>
                          <label data-s-ziweiblindreview="">
                            {"材料核对结果"}
                            <select
                              data-s-ziweiblindreview=""
                              required={true}
                              ref={selectValue(
                                () => answers.value[c.id].answer,
                              )}
                              onChange={($event) => {
                                answers.value[c.id].answer =
                                  $event.currentTarget.value;
                                {
                                  answers.value[c.id].checked = false;
                                }
                              }}
                            >
                              <option
                                data-s-ziweiblindreview=""
                                disabled={true}
                                value=""
                              >
                                {"请选择"}
                              </option>
                              <option data-s-ziweiblindreview="" value="yes">
                                {"发生"}
                              </option>
                              <option data-s-ziweiblindreview="" value="no">
                                {"未发生"}
                              </option>
                              <option
                                data-s-ziweiblindreview=""
                                value="unknown"
                              >
                                {"资料不足"}
                              </option>
                            </select>
                          </label>
                          <Show when={answers.value[c.id].answer === "yes"}>
                            <label data-s-ziweiblindreview="">
                              {"实际发生日期"}
                              <input
                                data-s-ziweiblindreview=""
                                type="date"
                                required={true}
                                value={answers.value[c.id].occurred}
                                min={c.start}
                                max={c.end}
                                onInput={($event) => {
                                  answers.value[c.id].occurred =
                                    $event.currentTarget.value;
                                }}
                              />
                            </label>
                          </Show>
                          <label data-s-ziweiblindreview="" class="tick">
                            <input
                              data-s-ziweiblindreview=""
                              type="checkbox"
                              required={true}
                              checked={answers.value[c.id].checked}
                              onChange={($event) => {
                                answers.value[c.id].checked =
                                  $event.currentTarget.checked;
                              }}
                            />
                            {"已按"}
                            {experiment(c.event).proof}
                            {"核对整段时间，不能确认时已标记资料不足。"}
                          </label>
                        </fieldset>
                      )}
                    </For>
                    <div data-s-ziweiblindreview="" class="actions">
                      <button data-s-ziweiblindreview="" type="submit">
                        {finished.value ? "重新下载回执" : "生成盲核回执"}
                      </button>
                      <button
                        data-s-ziweiblindreview=""
                        type="button"
                        onClick={clear}
                      >
                        {"退出并清空本次填答"}
                      </button>
                    </div>
                  </form>
                </Group>
              }
            >
              <Group>
                <label data-s-ziweiblindreview="" class="upload">
                  {"打开盲核题单"}
                  <input
                    data-s-ziweiblindreview=""
                    type="file"
                    accept=".json,application/json"
                    disabled={working.value || props.disabled}
                    onChange={($event) => {
                      run("load", $event);
                    }}
                  />
                </label>
                <p data-s-ziweiblindreview="" class="note">
                  {
                    "核对人可从教学示例进入，无需填写出生资料。登记人请先在上方导入原件，再合并回执。"
                  }
                </p>
              </Group>
            </Show>
          }
        >
          <div data-s-ziweiblindreview="" class="actions">
            <button
              data-s-ziweiblindreview=""
              type="button"
              disabled={!due.value || working.value || props.disabled}
              onClick={() => {
                run("export");
              }}
            >
              {"导出到期题单（"}
              {due.value}
              {"）"}
            </button>
            <label data-s-ziweiblindreview="" class="upload">
              {"合并盲核回执"}
              <input
                data-s-ziweiblindreview=""
                type="file"
                accept=".json,application/json"
                disabled={working.value || props.disabled}
                onChange={($event) => {
                  run("merge", $event);
                }}
              />
            </label>
          </div>
        </Show>
        <Show when={error.value}>
          <p data-s-ziweiblindreview="" role="alert">
            {error.value}
          </p>
        </Show>
        <Show when={notice.value}>
          <p data-s-ziweiblindreview="" role="status">
            {notice.value}
          </p>
        </Show>
        <Show when={!rows.value.length}>
          <p data-s-ziweiblindreview="" class="note">
            {
              "题单只含事件、起止日期和配对校验值。校验能发现错配，无法验证核对人身份、材料真实性或是否看过预测。"
            }
          </p>
        </Show>
      </details>
    </>
  );
}
