import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiPeriodComparisonControls.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";

import {
  ziweiQuestionPeriodComparisonTargets,
  selectZiweiPeriodComparisonTarget,
} from "../ziweiQuestionPeriodComparisonTargets.js";
import ZiweiQuestionPeriodComparison from "./ZiweiQuestionPeriodComparison.tsx";
import "./ZiweiPeriodComparisonControls.css";
export default function ZiweiPeriodComparisonControls(incoming: any = {}) {
  const props = merge({ mode: "candidate" }, incoming);
  const timeBases = derived(() => props.mode === "time-basis");
  const targets = derived(() =>
    ziweiQuestionPeriodComparisonTargets(
      props.packet,
      props.interpretation,
      props.topicId,
      props.date,
    ),
  );
  const selected = cell(""),
    year = cell(null),
    target = derived(() => targets.value.find((t) => t.id === selected.value)),
    yearChoice = derived(() =>
      year.value === "all" ? "all" : Number(year.value),
    );
  // Browsing another day must not reset a still-valid event/year selection.
  // Packet, question and range edits still invalidate the child computation.
  observe(
    [targets, selected],
    () => {
      const next = selectZiweiPeriodComparisonTarget(
        targets.value,
        selected.value,
        year.value,
      );
      selected.value = next.id;
      year.value = next.year;
    },
    {
      immediate: true,
    },
  );

  return (
    <>
      <Show when={timeBases.value || props.packet?.candidates.length > 1}>
        <details
          data-s-ziweiperiodcomparisoncontrols=""
          aria-label={
            timeBases.value
              ? "不同时间基准的事件期限比较"
              : "出生候选的事件期限比较"
          }
          class={["ztp", sx.ztp]}
        >
          <summary data-s-ziweiperiodcomparisoncontrols="">
            {timeBases.value
              ? "把不同时间基准放回所问期限"
              : "逐候选核对所问期限"}
          </summary>
          <Show
            when={targets.value.length}
            fallback={
              <p data-s-ziweiperiodcomparisoncontrols="">
                {
                  "要比较具体期限，请先在“主题解读”填写所问事件、起止时间和发生标准；现实选择、他人动机与未明确的期限不自动生成时间段。"
                }
              </p>
            }
          >
            <Group>
              <p data-s-ziweiperiodcomparisoncontrols="">
                {"本次问题："}
                {props.interpretation.inquiryText}
              </p>
              <Show
                when={timeBases.value}
                fallback={
                  <p data-s-ziweiperiodcomparisoncontrols="">
                    {
                      "比较范围独立于上方的单份阅读。先按全部候选选择事件与年份，再逐份核对；当前选中盘的缺项不隐藏其他候选可计算的日期。"
                    }
                  </p>
                }
              >
                <p data-s-ziweiperiodcomparisoncontrols="">
                  {
                    "沿用“主题解读”中的问题、发生标准与提问参考日期；每种基准独立还原出生资料，再在同一事件或阶段内逐日计算。"
                  }
                </p>
              </Show>
              <label data-s-ziweiperiodcomparisoncontrols="">
                {"候选比较：核对哪个事件或阶段"}
                <select
                  data-s-ziweiperiodcomparisoncontrols=""
                  ref={selectValue(() => selected.value)}
                  onChange={($event) => {
                    selected.value = $event.currentTarget.value;
                  }}
                >
                  <For each={targets.value}>
                    {(t) => (
                      <option
                        data-s-ziweiperiodcomparisoncontrols=""
                        value={t.id}
                      >
                        {t.label}
                        {t.status === "held" ? " · 待核" : ""}
                      </option>
                    )}
                  </For>
                </select>
              </label>
              <Show
                when={target.value?.status === "held"}
                fallback={
                  <Show when={target.value}>
                    <Group>
                      <label data-s-ziweiperiodcomparisoncontrols="">
                        {"候选比较：共同核对的范围"}
                        <select
                          data-s-ziweiperiodcomparisoncontrols=""
                          ref={selectValue(() => year.value)}
                          onChange={($event) => {
                            year.value = $event.currentTarget.value;
                          }}
                        >
                          <Show when={target.value.years.length > 1}>
                            <option
                              data-s-ziweiperiodcomparisoncontrols=""
                              value="all"
                            >
                              {"整个所问期限（全部可计算年份）"}
                            </option>
                          </Show>
                          <For each={target.value.years}>
                            {(y) => (
                              <option
                                data-s-ziweiperiodcomparisoncontrols=""
                                value={y}
                              >
                                {y}
                                {"年"}
                              </option>
                            )}
                          </For>
                        </select>
                      </label>
                      <p data-s-ziweiperiodcomparisoncontrols="">
                        {
                          "年份入口取各候选可计算范围的并集；每份候选仍按自身出生日期和排盘界限裁切，不把其他候选可算的日期补给它。"
                        }
                      </p>
                    </Group>
                  </Show>
                }
              >
                <p data-s-ziweiperiodcomparisoncontrols="">
                  {target.value.reason}
                </p>
              </Show>
              <Show when={target.value}>
                <details data-s-ziweiperiodcomparisoncontrols="">
                  <summary data-s-ziweiperiodcomparisoncontrols="">
                    {"逐候选核对本项可计算范围"}
                  </summary>
                  <For each={target.value.candidates}>
                    {(c) => (
                      <p data-s-ziweiperiodcomparisoncontrols="">
                        {c.label}
                        {"："}
                        {c.status === "ready"
                          ? c.ranges
                              .map((r) => r.from + " 至 " + r.to)
                              .join("；")
                          : "待核，" + c.reason}
                        {"。"}
                      </p>
                    )}
                  </For>
                </details>
              </Show>
              <ZiweiQuestionPeriodComparison
                packet={props.packet}
                interpretation={props.interpretation}
                topicId={props.topicId}
                targetId={selected.value}
                year={yearChoice.value}
                timeIndex={props.timeIndex}
                date={props.date}
                enabled={target.value?.status === "ready"}
              />
              <p data-s-ziweiperiodcomparisoncontrols="">
                {timeBases.value
                  ? "比较保留每种基准与换日候选的身份；盘面分组相同也逐份计算。所列一致、差异或持续不用于选择一种时间基准，不构成事件结果或发生窗口。"
                  : "各候选的完整、部分待核与缺覆盖日期分别保留；不以所列一致或差异选择出生时刻，也不据此确定事件结果或发生窗口。"}
              </p>
            </Group>
          </Show>
        </details>
      </Show>
    </>
  );
}
