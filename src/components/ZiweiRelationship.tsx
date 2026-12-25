import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  onCleanup,
  markRaw,
  toNumber,
} from "../state";
import { sx } from "./ZiweiRelationship.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  buildProfessionalChartAsync,
  professionalFormInput,
  BASIS_LABELS,
} from "../ziweiProfessionalChart.js";
import { compareZiweiPeople } from "../ziweiRelationship.js";
import { ziweiNatalCandidateOption } from "../ziweiNatalPairComparison.js";
import ZiweiRangeCoverage from "./ZiweiRangeCoverage.tsx";
import ZiweiCandidateTimeReview from "./ZiweiCandidateTimeReview.tsx";
import ZiweiStarNoteBasis from "./ZiweiStarNoteBasis.tsx";
import ZiweiEmptyPalaceReading from "./ZiweiEmptyPalaceReading.tsx";
import ZiweiPeriodBasis from "./ZiweiPeriodBasis.tsx";
import locations from "../data/ziweiLocations.json";
import "./ZiweiRelationship.css";
export default function ZiweiRelationship(incoming: any = {}) {
  const props = incoming;
  const initial = () => ({
    calendarType: "solar",
    date: "",
    time: "",
    birthSecond: "",
    gender: "",
    lunarYear: "",
    lunarMonth: 1,
    lunarDay: 1,
    isLeapMonth: false,
    longitude: "",
    province: "",
    city: "",
    timeZone: "Asia/Shanghai",
    calculationBasis: "true-solar",
    recordBasis: "legal-clock",
    dayBoundary: "compare",
    rangeEnd: "",
  });
  const form = mutableCell(initial()),
    packet = cell(null),
    selectedId = cell(""),
    error = cell(""),
    notice = cell("");
  const building = cell(false),
    buildProgress = cell("");
  let active = true,
    buildToken = 0,
    stopBuildYield = null;
  const inheritedRules = derived(() =>
    Object.fromEntries(
      [
        "algorithm",
        "leapRule",
        "transformationTable",
        "yearDivide",
        "horoscopeDivide",
        "ageDivide",
      ].map((k) => [k, props.primaryInput?.[k]]),
    ),
  );
  const cities = derived(
    () =>
      locations.provinces.find((p) => p.code === Number(form.value.province))
        ?.cities || [],
  );
  const candidate = derived(() =>
    packet.value?.candidates.find((c) => c.id === selectedId.value),
  );
  const comparison = derived(() =>
    candidate.value && props.primary
      ? compareZiweiPeople(
          props.primary,
          candidate.value,
          props.date,
          props.timeIndex,
        )
      : null,
  );
  function cancelBuild(message = "另一人排盘已取消，可修改或重新提交资料。") {
    buildToken++;
    stopBuildYield?.();
    building.value = false;
    buildProgress.value = "";
    if (message && active) notice.value = message;
  }
  function invalidate(message = "") {
    cancelBuild("");
    packet.value = null;
    selectedId.value = "";
    error.value = "";
    notice.value = active ? message : "";
  }
  function waitForBuildYield(paint) {
    return new Promise<void>((resolve) => {
      let frame = null,
        timer = null,
        finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (frame !== null) cancelAnimationFrame(frame);
        if (timer !== null) clearTimeout(timer);
        if (stopBuildYield === finish) stopBuildYield = null;
        resolve();
      };
      stopBuildYield = finish;
      if (paint && typeof requestAnimationFrame === "function")
        frame = requestAnimationFrame(() => {
          frame = null;
          timer = setTimeout(finish, 0);
        });
      else timer = setTimeout(finish, 0);
    });
  }
  observe(form, () => invalidate("另一人资料已更改，请重新排盘。"), {
    deep: true,
    flush: "sync",
  });
  observe(
    () => JSON.stringify(inheritedRules.value),
    () =>
      invalidate("甲方采用的安星等配置已更改，请按当前配置重新排另一人的盘。"),
    {
      flush: "sync",
    },
  );
  observe(
    () => props.primary,
    () => {
      if (building.value || !props.primary)
        invalidate("甲方候选已更换或尚未选择，请重新排另一人的盘。");
    },
    {
      flush: "sync",
    },
  );
  onCleanup(() => {
    active = false;
    invalidate();
    form.value = initial();
  });
  function provinceChanged() {
    form.value.city = "";
    form.value.longitude = "";
  }
  function cityChanged() {
    const c = cities.value.find((c) => c.code === Number(form.value.city));
    form.value.longitude = c?.longitude ?? "";
    form.value.timeZone =
      {
        710000: "Asia/Taipei",
        810000: "Asia/Hong_Kong",
        820000: "Asia/Macau",
      }[form.value.province] || "Asia/Shanghai";
  }
  async function create() {
    if (!active) return;
    invalidate();
    const token = buildToken;
    let paint = true;
    if (!props.primary) {
      error.value = "请先选择当前甲方的出生候选。";
      return;
    }
    building.value = true;
    try {
      const submitted = professionalFormInput({
        ...inheritedRules.value,
        ...form.value,
      });
      const result = await buildProfessionalChartAsync(submitted, {
        shouldCancel: () => !active || token !== buildToken,
        yieldControl: () => {
          const first = paint;
          paint = false;
          return waitForBuildYield(first);
        },
        onProgress: (p) => {
          if (active && token === buildToken)
            buildProgress.value = `${p.phase === "samples" ? "已核对另一人时间范围" : "已生成另一人候选盘"} ${p.processed}/${p.total}`;
        },
      });
      if (!active || token !== buildToken || result.status === "cancelled")
        return;
      if (result.status === "failed") {
        error.value = result.error.message;
        return;
      }
      packet.value = markRaw(result.packet);
      if (packet.value.candidates.length === 1)
        selectedId.value = packet.value.candidates[0].id;
    } catch (e) {
      if (active && token === buildToken) error.value = e.message;
    } finally {
      if (active && token === buildToken) {
        building.value = false;
        buildProgress.value = "";
      }
    }
  }
  function clear() {
    form.value = initial();
    notice.value = "另一人资料及结果已清空。";
  }
  const candidateLabel = (c) =>
    ziweiNatalCandidateOption(
      c,
      packet.value?.candidates.indexOf(c),
      packet.value?.splitMinute,
    ) + ` · 命宫${c.chart.life}`;

  return (
    <>
      <section
        data-s-ziweirelationship=""
        aria-label="双人关系对读"
        class={"zr " + sx.zr}
      >
        <header data-s-ziweirelationship="">
          <p data-s-ziweirelationship="" class={"zr-overline " + sx.zrOverline}>
            {"两份资料 · 分别计算"}
          </p>
          <h3 data-s-ziweirelationship="">{"先读彼此，再谈相处。"}</h3>
        </header>
        <p data-s-ziweirelationship="">
          {
            "上方已选定的是甲方。请填写另一人的出生记录；历法与时间独立核对，安星算法、闰月、四化表及年界沿用甲方当前采用的配置。双方性别只用于各自排盘，不限制关系类型。"
          }
        </p>
        <form
          data-s-ziweirelationship=""
          onSubmit={($event) => {
            $event.preventDefault();
            create();
          }}
        >
          <div data-s-ziweirelationship="" class={"zr-fields " + sx.zrFields}>
            <label data-s-ziweirelationship="">
              {"另一人输入历法"}
              <select
                data-s-ziweirelationship=""
                ref={selectValue(() => form.value.calendarType)}
                onChange={($event) => {
                  form.value.calendarType = $event.currentTarget.value;
                }}
              >
                <option data-s-ziweirelationship="" value="solar">
                  {"公历"}
                </option>
                <option data-s-ziweirelationship="" value="lunar">
                  {"农历"}
                </option>
              </select>
            </label>
            <Show
              when={form.value.calendarType === "solar"}
              fallback={
                <div
                  data-s-ziweirelationship=""
                  class={"zr-lunar " + sx.zrLunar}
                >
                  <label data-s-ziweirelationship="">
                    {"另一人农历年"}
                    <input
                      data-s-ziweirelationship=""
                      value={form.value.lunarYear}
                      type="number"
                      min="1950"
                      max="2099"
                      required={true}
                      onInput={($event) => {
                        form.value.lunarYear = toNumber(
                          $event.currentTarget.value,
                        );
                      }}
                    />
                  </label>
                  <label data-s-ziweirelationship="">
                    {"另一人农历月"}
                    <select
                      data-s-ziweirelationship=""
                      ref={selectValue(() => form.value.lunarMonth)}
                      onChange={($event) => {
                        form.value.lunarMonth = toNumber(
                          $event.currentTarget.value,
                        );
                      }}
                    >
                      <For each={Array.from({ length: 12 }, (_, i) => i + 1)}>
                        {(m) => (
                          <option data-s-ziweirelationship="" value={m}>
                            {m}
                            {"月"}
                          </option>
                        )}
                      </For>
                    </select>
                  </label>
                  <label data-s-ziweirelationship="">
                    {"另一人农历日"}
                    <input
                      data-s-ziweirelationship=""
                      value={form.value.lunarDay}
                      type="number"
                      min="1"
                      max="30"
                      required={true}
                      onInput={($event) => {
                        form.value.lunarDay = toNumber(
                          $event.currentTarget.value,
                        );
                      }}
                    />
                  </label>
                  <label
                    data-s-ziweirelationship=""
                    class={"zr-check " + sx.zrCheck}
                  >
                    <input
                      data-s-ziweirelationship=""
                      checked={form.value.isLeapMonth}
                      type="checkbox"
                      onChange={($event) => {
                        form.value.isLeapMonth = $event.currentTarget.checked;
                      }}
                    />
                    {"闰月"}
                  </label>
                </div>
              }
            >
              <label data-s-ziweirelationship="">
                {"另一人出生日期"}
                <input
                  data-s-ziweirelationship=""
                  value={form.value.date}
                  type="date"
                  min="1950-01-01"
                  max="2099-12-31"
                  required={true}
                  onInput={($event) => {
                    form.value.date = $event.currentTarget.value;
                  }}
                />
              </label>
            </Show>
            <label data-s-ziweirelationship="">
              {"另一人钟表时间"}
              <input
                data-s-ziweirelationship=""
                value={form.value.time}
                type="time"
                required={true}
                onInput={($event) => {
                  form.value.time = $event.currentTarget.value;
                }}
              />
            </label>
            <label data-s-ziweirelationship="">
              {"另一人排盘性别"}
              <select
                data-s-ziweirelationship=""
                ref={selectValue(() => form.value.gender)}
                required={true}
                onChange={($event) => {
                  form.value.gender = $event.currentTarget.value;
                }}
              >
                <option data-s-ziweirelationship="" value="" disabled={true}>
                  {"请选择"}
                </option>
                <option data-s-ziweirelationship="">{"男"}</option>
                <option data-s-ziweirelationship="">{"女"}</option>
              </select>
            </label>
          </div>
          <div data-s-ziweirelationship="" class={"zr-fields " + sx.zrFields}>
            <label data-s-ziweirelationship="">
              {"另一人省／直辖市／地区"}
              <select
                data-s-ziweirelationship=""
                ref={selectValue(() => form.value.province)}
                onChange={($event) => {
                  form.value.province = toNumber($event.currentTarget.value);
                  provinceChanged();
                }}
              >
                <option data-s-ziweirelationship="" value="">
                  {"选择地区，或直接填经度"}
                </option>
                <For each={locations.provinces}>
                  {(p) => (
                    <option data-s-ziweirelationship="" value={p.code}>
                      {p.name}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <label data-s-ziweirelationship="">
              {"另一人城市／区县"}
              <select
                data-s-ziweirelationship=""
                ref={selectValue(() => form.value.city)}
                disabled={!form.value.province}
                onChange={($event) => {
                  form.value.city = toNumber($event.currentTarget.value);
                  cityChanged();
                }}
              >
                <option data-s-ziweirelationship="" value="">
                  {"请选择"}
                </option>
                <For each={cities.value}>
                  {(c) => (
                    <option data-s-ziweirelationship="" value={c.code}>
                      {c.name}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <label data-s-ziweirelationship="">
              {"另一人经度（东正西负）"}
              <input
                data-s-ziweirelationship=""
                value={form.value.longitude}
                type="number"
                min="-180"
                max="180"
                step="0.000001"
                placeholder="地区代表经度可修改"
                onInput={($event) => {
                  form.value.longitude = toNumber($event.currentTarget.value);
                }}
              />
            </label>
          </div>
          <div data-s-ziweirelationship="" class={"zr-fields " + sx.zrFields}>
            <label data-s-ziweirelationship="">
              {"另一人法定时区"}
              <input
                data-s-ziweirelationship=""
                value={form.value.timeZone}
                placeholder="Asia/Shanghai"
                required={true}
                onInput={($event) => {
                  form.value.timeZone = $event.currentTarget.value;
                }}
              />
            </label>
            <label data-s-ziweirelationship="">
              {"另一人时间基准"}
              <select
                data-s-ziweirelationship=""
                ref={selectValue(() => form.value.calculationBasis)}
                onChange={($event) => {
                  form.value.calculationBasis = $event.currentTarget.value;
                }}
              >
                <For each={Object.entries(BASIS_LABELS)}>
                  {([k, label]) => (
                    <option data-s-ziweirelationship="" value={k}>
                      {label}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <label data-s-ziweirelationship="">
              {"另一人钟表口径"}
              <select
                data-s-ziweirelationship=""
                ref={selectValue(() => form.value.recordBasis)}
                onChange={($event) => {
                  form.value.recordBasis = $event.currentTarget.value;
                }}
              >
                <option data-s-ziweirelationship="" value="legal-clock">
                  {"原始钟表记录，自动核夏令时"}
                </option>
                <option data-s-ziweirelationship="" value="standard-beijing">
                  {"已还原为UTC+8标准时"}
                </option>
                <option data-s-ziweirelationship="" value="unknown">
                  {"尚未确认"}
                </option>
              </select>
            </label>
          </div>
          <details data-s-ziweirelationship="">
            <summary data-s-ziweirelationship="">
              {"另一人的换日与时间范围"}
            </summary>
            <div data-s-ziweirelationship="" class={"zr-fields " + sx.zrFields}>
              <label data-s-ziweirelationship="">
                {"另一人出生秒数（选填）"}
                <input
                  data-s-ziweirelationship=""
                  type="number"
                  value={form.value.birthSecond}
                  min="0"
                  max="59"
                  step="1"
                  placeholder="不确定请留空"
                  onInput={($event) => {
                    form.value.birthSecond = toNumber(
                      $event.currentTarget.value,
                    );
                  }}
                />
              </label>
              <label data-s-ziweirelationship="">
                {"另一人子时换日"}
                <select
                  data-s-ziweirelationship=""
                  ref={selectValue(() => form.value.dayBoundary)}
                  onChange={($event) => {
                    form.value.dayBoundary = $event.currentTarget.value;
                  }}
                >
                  <option data-s-ziweirelationship="" value="compare">
                    {"23点保留两种候选"}
                  </option>
                  <option data-s-ziweirelationship="" value="midnight">
                    {"0点换日"}
                  </option>
                  <option data-s-ziweirelationship="" value="zi-start">
                    {"23点换日"}
                  </option>
                </select>
              </label>
              <Show when={form.value.calendarType === "solar"}>
                <label data-s-ziweirelationship="">
                  {"另一人最晚出生时间（选填）"}
                  <input
                    data-s-ziweirelationship=""
                    value={form.value.rangeEnd}
                    type="datetime-local"
                    min="1950-01-01T00:00"
                    max="2099-12-31T23:59"
                    onInput={($event) => {
                      form.value.rangeEnd = $event.currentTarget.value;
                    }}
                  />
                </label>
              </Show>
            </div>
          </details>
          <div data-s-ziweirelationship="" class={"zr-actions " + sx.zrActions}>
            <button
              data-s-ziweirelationship=""
              type="submit"
              disabled={building.value || !props.primary}
            >
              {building.value ? "正在排另一人的盘…" : "排另一人的盘并对读"}
            </button>
            <Show when={building.value}>
              <button
                data-s-ziweirelationship=""
                type="button"
                onClick={() => {
                  cancelBuild();
                }}
              >
                {"取消另一人排盘"}
              </button>
            </Show>
            <button data-s-ziweirelationship="" type="button" onClick={clear}>
              {"清空另一人资料"}
            </button>
          </div>
          <Show when={building.value}>
            <p data-s-ziweirelationship="" role="status">
              {buildProgress.value || "正在准备另一人排盘…"}
              {"；完成后再选择或查看候选盘。"}
            </p>
          </Show>
          <Show when={error.value}>
            <p data-s-ziweirelationship="" role="alert" class="zr-error">
              {error.value}
            </p>
          </Show>
          <Show when={notice.value}>
            <p data-s-ziweirelationship="" role="status">
              {notice.value}
            </p>
          </Show>
        </form>
        <ZiweiRangeCoverage packet={packet.value} />
        <Show
          when={packet.value?.status === "held" || packet.value?.splitMinute}
        >
          <p data-s-ziweirelationship="" role="status">
            {packet.value.reason}
          </p>
        </Show>
        <Show when={packet.value?.invalidSamples}>
          <p data-s-ziweirelationship="" role="status">
            {"此范围内有 "}
            {packet.value.invalidSamples}
            {
              " 个采样点没有对应的真实钟表时刻，未排盘。其余候选不表示出生时刻已确认。"
            }
          </p>
        </Show>
        <Show when={packet.value?.candidates.length > 1}>
          <label data-s-ziweirelationship="">
            {"另一人的候选盘"}
            <select
              data-s-ziweirelationship=""
              ref={selectValue(() => selectedId.value)}
              onChange={($event) => {
                selectedId.value = $event.currentTarget.value;
              }}
            >
              <option data-s-ziweirelationship="" disabled={true} value="">
                {"分别查看，请先选择"}
              </option>
              <For each={packet.value.candidates}>
                {(c) => (
                  <option data-s-ziweirelationship="" value={c.id}>
                    {candidateLabel(c)}
                  </option>
                )}
              </For>
            </select>
          </label>
        </Show>
        <Show when={comparison.value}>
          <Group>
            <div
              data-s-ziweirelationship=""
              class={"zr-identities " + sx.zrIdentities}
            >
              <For each={[comparison.value.a, comparison.value.b]}>
                {(person, i) => (
                  <article data-s-ziweirelationship="">
                    <h4 data-s-ziweirelationship="">{i() ? "乙方" : "甲方"}</h4>
                    <p data-s-ziweirelationship="">
                      {person.gender}
                      {"命 · "}
                      {person.lunar}
                    </p>
                    <ZiweiCandidateTimeReview
                      candidate={i() ? candidate.value : props.primary}
                      input={i() ? packet.value.input : props.primaryInput}
                      label={i() ? "乙方" : "甲方"}
                    />
                  </article>
                )}
              </For>
            </div>
            <Show when={!comparison.value.sameRules}>
              <p data-s-ziweirelationship="" class="zr-error">
                {
                  "两盘的换日或其他规则不同，差异先按各自配置理解，不当作人物本身的差异。"
                }
              </p>
            </Show>
            <For each={comparison.value.rows}>
              {(r) => (
                <article data-s-ziweirelationship="" class="zr-row">
                  <h4 data-s-ziweirelationship="">
                    {r.name}
                    <small data-s-ziweirelationship="">{r.question}</small>
                  </h4>
                  <div
                    data-s-ziweirelationship=""
                    class={"zr-pair " + sx.zrPair}
                  >
                    <For each={[r.a, r.b]}>
                      {(p, i) => (
                        <section
                          data-s-ziweirelationship=""
                          aria-label={
                            (i() ? "乙方" : "甲方") + r.name + "的本命阅读"
                          }
                        >
                          <h5 data-s-ziweirelationship="">
                            {i() ? "乙方" : "甲方"}
                            {" · "}
                            {p.ganzhi}
                            <span data-s-ziweirelationship="">
                              {p.majorStars.join("、") || "无十四主星"}
                            </span>
                          </h5>
                          <p data-s-ziweirelationship="">{p.angle}</p>
                          <Show when={p.transformations.length}>
                            <p data-s-ziweirelationship="" class="zr-facts">
                              {"生年"}
                              {p.transformations
                                .map((t) => t.star + "化" + t.kind)
                                .join("、")}
                            </p>
                          </Show>
                          <Show when={p.notes.length}>
                            <details
                              data-s-ziweirelationship=""
                              class="zr-star-notes"
                            >
                              <summary data-s-ziweirelationship="">
                                {"查看"}
                                {i() ? "乙方" : "甲方"}
                                {r.name}
                                {"的主星词义与依据"}
                              </summary>
                              <For each={p.notes}>
                                {(n) => (
                                  <article data-s-ziweirelationship="">
                                    <h6 data-s-ziweirelationship="">
                                      {n.name}
                                    </h6>
                                    <p data-s-ziweirelationship="">{n.text}</p>
                                    <ZiweiStarNoteBasis note={n} />
                                  </article>
                                )}
                              </For>
                              <p data-s-ziweirelationship="" class="zr-note">
                                {p.combinationNote}
                              </p>
                            </details>
                          </Show>
                          <Show when={!p.emptyReading && p.supportNotes.length}>
                            <details
                              data-s-ziweirelationship=""
                              class="zr-star-notes"
                            >
                              <summary data-s-ziweirelationship="">
                                {"查看"}
                                {i() ? "乙方" : "甲方"}
                                {r.name}
                                {"的辅星词义与依据"}
                              </summary>
                              <For each={p.supportNotes}>
                                {(n) => (
                                  <article data-s-ziweirelationship="">
                                    <h6 data-s-ziweirelationship="">
                                      {n.name}
                                    </h6>
                                    <p data-s-ziweirelationship="">{n.text}</p>
                                    <ZiweiStarNoteBasis note={n} />
                                  </article>
                                )}
                              </For>
                            </details>
                          </Show>
                          <Show when={p.emptyReading}>
                            <details
                              data-s-ziweirelationship=""
                              class="zr-empty-reading"
                            >
                              <summary data-s-ziweirelationship="">
                                {"查看"}
                                {i() ? "乙方" : "甲方"}
                                {r.name}
                                {"的空宫参照与依据"}
                              </summary>
                              <p data-s-ziweirelationship="" class="zr-note">
                                {"下列对宫来自"}
                                {i() ? "乙方" : "甲方"}
                                {
                                  "自己的本命盘；不向另一人的盘借星，也不把参照星改列为本宫原位。"
                                }
                              </p>
                              <ZiweiEmptyPalaceReading
                                reading={p.emptyReading}
                              />
                            </details>
                          </Show>
                        </section>
                      )}
                    </For>
                  </div>
                </article>
              )}
            </For>
            <div data-s-ziweirelationship="" class="zr-periods">
              <h4 data-s-ziweirelationship="">{"同一日期，两人的时间层次"}</h4>
              <p data-s-ziweirelationship="">
                {props.date || "尚未选择查询日期"}
                {" · "}
                {comparison.value.queryHour}
                {" · 运限分别依据各自出生盘计算。"}
              </p>
              <div data-s-ziweirelationship="" class={"zr-pair " + sx.zrPair}>
                <For each={comparison.value.periods}>
                  {(p, i) => (
                    <article
                      data-s-ziweirelationship=""
                      aria-label={(i() ? "乙方" : "甲方") + "的运限阅读"}
                    >
                      <h5 data-s-ziweirelationship="">
                        {i() ? "乙方" : "甲方"}
                      </h5>
                      <Show
                        when={p.status === "ready" || p.status === "different"}
                        fallback={
                          <p data-s-ziweirelationship="" role="status">
                            {p.reason || "尚未选择日期。"}
                          </p>
                        }
                      >
                        <Group>
                          <p data-s-ziweirelationship="" class="zr-query-date">
                            {"采用日 "}
                            {p.basis.effectiveDate}
                            {" · "}
                            {p.basis.hour}
                          </p>
                          <Show when={p.status === "different"}>
                            <p
                              data-s-ziweirelationship=""
                              role="status"
                              class="zr-error"
                            >
                              {
                                "本方虚岁核算与软件清单存在差异；以下保留软件清单及独立核算，差异待核。"
                              }
                            </p>
                          </Show>
                          <p data-s-ziweirelationship="">
                            {"软件清单："}
                            {p.decade}
                            {" · "}
                            {p.year}
                            {"年 · 虚岁"}
                            {p.age}
                          </p>
                          <p data-s-ziweirelationship="">
                            {p.related.length
                              ? p.related
                                  .map(
                                    (t) =>
                                      t.star + "化" + t.kind + "入" + t.palace,
                                  )
                                  .join("；")
                              : "本层四化未直接落入所列关系主题宫位。"}
                          </p>
                        </Group>
                      </Show>
                      <Show when={p.basis}>
                        <ZiweiPeriodBasis
                          reading={p.basis}
                          label={i() ? "乙方" : "甲方"}
                        />
                      </Show>
                    </article>
                  )}
                </For>
              </div>
            </div>
            <p data-s-ziweirelationship="" class="zr-note">
              {comparison.value.scope}
            </p>
            <p data-s-ziweirelationship="" class="zr-note">
              {"参考"}
              <a
                data-s-ziweirelationship=""
                href={comparison.value.source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {comparison.value.source.title}
              </a>
              {"。这是并列阅读框架，不是特定作者已核定的完整合盘推断法。"}
            </p>
          </Group>
        </Show>
        <p data-s-ziweirelationship="" class="zr-note">
          {"本页不留档、不评分。离开该主题、清空或刷新后，不保留另一人的资料。"}
        </p>
      </section>
    </>
  );
}
