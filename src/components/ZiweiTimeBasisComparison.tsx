import {
  selectValue,
  cell,
  observe,
  onCleanup,
  markRaw,
  makeEmitter,
} from "../state";
import { sx } from "./ZiweiTimeBasisComparison.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import { compareZiweiTimeBases } from "../ziweiTimeBasisComparison.js";
import { PROFESSIONAL_TOPICS } from "../ziweiTopicCatalog.js";
import { BASIS_LABELS } from "../ziweiProfessionalChart.js";
import ZiweiSynthesisSensitivity from "./ZiweiSynthesisSensitivity.tsx";
import ZiweiTimeBasisPeriodComparison from "./ZiweiTimeBasisPeriodComparison.tsx";
import ZiweiNatalPairComparison from "./ZiweiNatalPairComparison.tsx";
import ZiweiTimeBasisCoverage from "./ZiweiTimeBasisCoverage.tsx";
import "./ZiweiTimeBasisComparison.css";
export default function ZiweiTimeBasisComparison(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const result = cell(null),
    busy = cell(false),
    progress = cell(""),
    error = cell("");
  let token = 0;
  function reset() {
    token++;
    busy.value = false;
    progress.value = "";
    result.value = null;
    error.value = "";
  }
  observe(() => props.packet, reset);
  onCleanup(reset);
  async function compare() {
    const current = ++token;
    busy.value = true;
    result.value = null;
    error.value = "";
    try {
      const r = await compareZiweiTimeBases(props.packet.input, {
        shouldCancel: () => current !== token,
        onProgress: (p) => {
          if (current === token) progress.value = `${p.done}/${p.total}`;
        },
        onDetail: (p) => {
          if (current === token)
            progress.value = `${p.label} · ${p.phase === "samples" ? "时间样本" : "候选盘"} ${p.processed}/${p.total}`;
        },
      });
      if (current === token && r.status !== "cancelled")
        result.value = markRaw(r);
    } catch (e) {
      if (current === token) error.value = e.message;
    } finally {
      if (current === token) {
        busy.value = false;
        progress.value = "";
      }
    }
  }
  const fmt = (s) => s?.replace("T", " ") || "—";

  return (
    <>
      <section
        data-s-ziweitimebasiscomparison=""
        aria-label="出生时间基准对照"
        class={"ztb " + sx.ztb}
      >
        <h4 data-s-ziweitimebasiscomparison="">
          {"北京时间换成真太阳时，盘面有变化吗"}
        </h4>
        <p data-s-ziweitimebasiscomparison="">
          {
            "使用本次已提交的出生记录，分别按北京时间、当地钟表时、地方平太阳时和真太阳时排盘。安星、四化表、年界、闰月及换日规则保持不变。"
          }
        </p>
        <p data-s-ziweitimebasiscomparison="">
          {"本盘采用："}
          {BASIS_LABELS[props.packet.input.calculationBasis]}
          {"。这里的对照不会替换当前命盘。"}
        </p>
        <button
          data-s-ziweitimebasiscomparison=""
          type="button"
          disabled={busy.value}
          onClick={compare}
        >
          {busy.value
            ? "正在核对时间基准 " + progress.value
            : "比较四种时间基准"}
        </button>
        <Show when={busy.value}>
          <button
            data-s-ziweitimebasiscomparison=""
            type="button"
            onClick={reset}
          >
            {"取消时间基准比较"}
          </button>
        </Show>
        <Show when={error.value}>
          <p data-s-ziweitimebasiscomparison="" role="alert">
            {error.value}
          </p>
        </Show>
        <Show when={result.value}>
          <Group>
            <ZiweiTimeBasisCoverage
              input={props.packet.input}
              groups={result.value.groups}
            />
            <div
              data-s-ziweitimebasiscomparison=""
              class={"ztb-groups " + sx.ztbGroups}
            >
              <For each={result.value.groups}>
                {(g) => (
                  <article
                    data-s-ziweitimebasiscomparison=""
                    aria-label={g.label + "排盘结果"}
                  >
                    <h5 data-s-ziweitimebasiscomparison="">
                      {g.label}
                      <Show
                        when={g.basis === props.packet.input.calculationBasis}
                      >
                        <small data-s-ziweitimebasiscomparison="">
                          {"本盘所选"}
                        </small>
                      </Show>
                    </h5>
                    <Show
                      when={g.status === "held"}
                      fallback={
                        <Group>
                          <For each={g.candidates}>
                            {(c) => (
                              <section data-s-ziweitimebasiscomparison="">
                                <p
                                  data-s-ziweitimebasiscomparison=""
                                  class="ztb-time"
                                >
                                  {fmt(c.time.calculationTime)}
                                  {" · "}
                                  {c.time.hour}
                                  {" · "}
                                  {c.time.policyLabel}
                                </p>
                                <p data-s-ziweitimebasiscomparison="">
                                  {"命宫"}
                                  {c.chart.life}
                                  {" · 身宫"}
                                  {c.chart.body}
                                  {" · "}
                                  {c.chart.fiveElementsClass}
                                </p>
                                <details data-s-ziweitimebasiscomparison="">
                                  <summary data-s-ziweitimebasiscomparison="">
                                    {"核对这份候选的原记录与校正量"}
                                  </summary>
                                  <p data-s-ziweitimebasiscomparison="">
                                    {"原记录："}
                                    {fmt(c.recordRangeStart)}
                                    <Show
                                      when={
                                        c.recordRangeStart !== c.recordRangeEnd
                                      }
                                    >
                                      <Group>
                                        {" 至 "}
                                        {fmt(c.recordRangeEnd)}
                                      </Group>
                                    </Show>
                                    {"；UTC"}
                                    {c.time.recordOffset}
                                    {"。"}
                                  </p>
                                  <p data-s-ziweitimebasiscomparison="">
                                    {"还原北京时间："}
                                    {fmt(c.time.standardTime)}
                                    {"。"}
                                  </p>
                                  <Show
                                    when={c.time.solar}
                                    fallback={
                                      <p data-s-ziweitimebasiscomparison="">
                                        {"出生经度未提供，未计算太阳时。"}
                                      </p>
                                    }
                                  >
                                    <p data-s-ziweitimebasiscomparison="">
                                      {"经度校正 "}
                                      {c.time.solar.longitudeCorrectionMinutes.toFixed(
                                        2,
                                      )}
                                      {" 分钟；当日均时差 "}
                                      {c.time.solar.equationOfTimeMinutes.toFixed(
                                        2,
                                      )}
                                      {
                                        " 分钟。地方平太阳时采用经度校正；真太阳时在此基础上再加当日均时差。"
                                      }
                                    </p>
                                  </Show>
                                </details>
                              </section>
                            )}
                          </For>
                        </Group>
                      }
                    >
                      <p data-s-ziweitimebasiscomparison="">
                        {"暂缓："}
                        {g.reason}
                      </p>
                    </Show>
                  </article>
                )}
              </For>
            </div>
            <Show when={result.value.natalGroups.length}>
              <p data-s-ziweitimebasiscomparison="">
                {"所列本命盘面共 "}
                {result.value.natalGroups.length}
                {
                  " 组。日期与钟表记录仍逐候选保留；盘面相同也要分别计算运限和主题依据。"
                }
              </p>
            </Show>
            <For each={result.value.natalGroups}>
              {(g, i) => (
                <details data-s-ziweitimebasiscomparison="">
                  <summary data-s-ziweitimebasiscomparison="">
                    {"盘面第"}
                    {i() + 1}
                    {"组 · "}
                    {i() ? "与第一组逐宫对照" : "查看对应的时间基准与候选"}
                  </summary>
                  <ul data-s-ziweitimebasiscomparison="">
                    <For each={g.members}>
                      {(m) => (
                        <li data-s-ziweitimebasiscomparison="">{m.label}</li>
                      )}
                    </For>
                  </ul>
                  <Show when={i()}>
                    <Group>
                      <p data-s-ziweitimebasiscomparison="">
                        {"对照第一组："}
                        {g.referenceLabel}
                        {"；本组代表："}
                        {g.label}
                        {"。"}
                      </p>
                      <For each={g.differences.summary}>
                        {(d) => (
                          <p data-s-ziweitimebasiscomparison="">
                            {d.label}
                            {"：第一组 "}
                            {d.left}
                            {"；本组 "}
                            {d.right}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <For each={g.differences.palaces}>
                        {(d) => (
                          <article data-s-ziweitimebasiscomparison="">
                            <h5 data-s-ziweitimebasiscomparison="">
                              {d.branch}
                              {"宫"}
                            </h5>
                            <p data-s-ziweitimebasiscomparison="">
                              {"第一组："}
                              {d.left}
                            </p>
                            <p data-s-ziweitimebasiscomparison="">
                              {"本组："}
                              {d.right}
                            </p>
                          </article>
                        )}
                      </For>
                    </Group>
                  </Show>
                </details>
              )}
            </For>
            <Show when={result.value.packet.candidates.length > 1}>
              <ZiweiNatalPairComparison packet={result.value.packet} />
            </Show>
            <Show when={result.value.packet.candidates.length > 1}>
              <div
                data-s-ziweitimebasiscomparison=""
                class={"ztb-reading " + sx.ztbReading}
              >
                <label data-s-ziweitimebasiscomparison="">
                  {"继续比较哪一主题"}
                  <select
                    data-s-ziweitimebasiscomparison=""
                    ref={selectValue(() => props.topicId)}
                    onChange={($event) => {
                      emit("select-topic", $event.target.value);
                    }}
                  >
                    <For each={PROFESSIONAL_TOPICS}>
                      {(t) => (
                        <option data-s-ziweitimebasiscomparison="" value={t.id}>
                          {t.name}
                        </option>
                      )}
                    </For>
                  </select>
                </label>
                <p data-s-ziweitimebasiscomparison="">
                  {"以下按当前查询 "}
                  {props.date}
                  {"、"}
                  {
                    [
                      "早子",
                      "丑",
                      "寅",
                      "卯",
                      "辰",
                      "巳",
                      "午",
                      "未",
                      "申",
                      "酉",
                      "戌",
                      "亥",
                      "晚子",
                    ][props.timeIndex]
                  }
                  {"时，逐份独立计算这 "}
                  {result.value.packet.candidates.length}
                  {
                    " 份候选的主题依据；待核口径不纳入已核比较。查询日期和时辰沿页面设置，不另作太阳时校正。"
                  }
                </p>
                <ZiweiSynthesisSensitivity
                  packet={result.value.packet}
                  topicId={props.topicId}
                  date={props.date}
                  timeIndex={props.timeIndex}
                />
              </div>
            </Show>
            <ZiweiTimeBasisPeriodComparison
              packet={result.value.packet}
              interpretation={props.interpretation}
              topicId={props.topicId}
              date={props.date}
              timeIndex={props.timeIndex}
            />
            <p data-s-ziweitimebasiscomparison="">{result.value.boundary}</p>
          </Group>
        </Show>
      </section>
    </>
  );
}
