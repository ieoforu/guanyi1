import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  onMount,
  afterRender,
  onCleanup,
  classes,
  nodeRef,
  cssValues,
} from "../state";
import "./ziweiChartShell.css";
import "./ziweiMobile.css";
import { sx } from "./ZiweiReader.stylex";
import { Group, asyncPage } from "../ui";
import { For, Show } from "solid-js";

import { History, Trash2, ChevronDown } from "../icons";
import ZiweiBirthFields from "./ZiweiBirthFields.tsx";
import ZiweiTrineLines from "./ZiweiTrineLines.tsx";
import {
  buildProfessionalChart,
  buildProfessionalChartAsync,
  professionalFormInput,
  professionalPeriods,
  periodTransformations,
} from "../ziweiProfessionalChart.js";
import {
  reviewZiweiBoardLayer,
  describeZiweiBoardPalace,
} from "../ziweiBoardLayer.js";
import { ZIWEI_BRANCH_POSITIONS } from "../ziweiBase.js";
import {
  birthDefaults,
  birthRecord,
  birthSummary,
  readHistory,
  storeHistory,
  addHistory,
} from "../ziweiHistory.js";
import { firstZiweiQueryDate } from "../ziweiPeriodBasis.js";
import "./ZiweiReader.css";
export default function ZiweiReader(incoming: any = {}) {
  const props = incoming;
  const ZiweiPlainReading = asyncPage(() => import("./ZiweiPlainReading.tsx"));
  const form = mutableCell(birthDefaults()),
    label = cell(""),
    remember = cell(true),
    history = cell([]),
    historyPanel = cell(null);
  const packet = cell(null),
    slot = cell(""),
    isDemo = cell(true),
    error = cell(""),
    notice = cell(""),
    storageNote = cell("");
  const building = cell(false),
    board = cell(null),
    reader = cell(null),
    tab = cell("palace"),
    branch = cell(null);
  const candidate = derived(() =>
    packet.value?.candidates.find((c) => c.id === slot.value),
  );
  const chart = derived(() => candidate.value?.chart);
  const selected = derived(() =>
    chart.value?.palaces.find((p) => p.branchIndex === branch.value),
  );
  const related = derived(() =>
    selected.value ? [4, 8, 6].map((n) => (branch.value + n) % 12) : [],
  );
  const today = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const date = cell(today()),
    hour = 0;
  const first = derived(() =>
    candidate.value ? firstZiweiQueryDate(candidate.value.options, hour) : "",
  );
  const scope = derived(() =>
    ["decadal", "yearly"].includes(tab.value) ? tab.value : "origin",
  );
  const query = derived(() => {
    if (!candidate.value || scope.value === "origin") return {};
    try {
      return {
        periods: professionalPeriods(candidate.value, date.value, hour),
      };
    } catch (e) {
      return {
        error: e.message,
      };
    }
  });
  const layer = derived(() =>
    reviewZiweiBoardLayer(scope.value, query.value.periods),
  );
  const active = derived(() =>
    layer.value.status === "ready" ? query.value.periods[scope.value] : null,
  );
  const marks = derived(() =>
    active.value ? periodTransformations(candidate.value, active.value) : [],
  );
  const identity = (p) => describeZiweiBoardPalace(p, layer.value);
  const marksFor = (s) =>
    marks.value.filter((m) => m.star === s.name && m.branch === s.branch);
  let token = 0;
  function cancel() {
    token++;
    building.value = false;
  }
  onCleanup(cancel);
  function reset() {
    cancel();
    packet.value = null;
    slot.value = "";
    branch.value = null;
    tab.value = "palace";
    notice.value = "";
    error.value = "";
    isDemo.value = false;
  }
  observe(form, reset, {
    deep: true,
    flush: "sync",
  });
  function demo() {
    reset();
    isDemo.value = true;
    packet.value = buildProfessionalChart({
      ...birthDefaults(),
      date: "1990-06-15",
      time: "12:00",
      gender: "男",
      province: 110000,
      city: 110101,
      longitude: 116.4074,
    });
    activate(packet.value.candidates[0].id);
  }
  function clear() {
    form.value = birthDefaults();
    label.value = "";
    notice.value = "当前资料已清空。";
  }
  function refresh() {
    try {
      history.value = readHistory(localStorage);
    } catch {
      storageNote.value = "当前浏览器无法读取历史排盘。";
    }
  }
  onMount(() => {
    refresh();
    window.addEventListener("storage", refresh);
  });
  onCleanup(() => window.removeEventListener("storage", refresh));
  function remove(row) {
    if (!row && !window.confirm("清空这台设备上的全部紫微排盘历史？")) return;
    try {
      history.value = storeHistory(
        localStorage,
        row
          ? readHistory(localStorage).filter(
              (r) => r.saved !== row.saved || r.slot !== row.slot,
            )
          : [],
      );
      storageNote.value = "";
    } catch {
      storageNote.value = "删除失败，请检查浏览器的存储权限。";
    }
  }
  function activate(id, save = false) {
    slot.value = id;
    if (!candidate.value) return;
    date.value = today() < first.value ? first.value : today();
    tab.value = "palace";
    branch.value = chart.value.palaces.find(
      (p) => p.name === "命宫",
    ).branchIndex;
    if (save && remember.value && !isDemo.value) {
      try {
        history.value = addHistory(
          localStorage,
          birthRecord(form.value, id, label.value),
        );
        storageNote.value = "";
        notice.value = "已保存到本机历史排盘。";
      } catch {
        storageNote.value = "排盘成功，但浏览器未能保存记录。";
      }
    }
  }
  function reveal(element) {
    afterRender(() =>
      element.value?.scrollIntoView({
        block: "start",
      }),
    );
  }
  async function create(record = null) {
    reset();
    const version = token;
    building.value = true;
    try {
      const input = professionalFormInput(form.value);
      const result = await buildProfessionalChartAsync(input, {
        shouldCancel: (): boolean => version !== token,
        yieldControl: () => new Promise((resolve) => setTimeout(resolve, 0)),
      });
      if (version !== token || result.status === "cancelled") return;
      if (result.status === "failed") throw result.error;
      packet.value = result.packet;
      const rows = packet.value.candidates;
      if (record && !rows.some((c) => c.id === record.slot)) {
        error.value = "原先选择的出生时段无法还原，请确认资料后再排盘。";
        packet.value = null;
        return;
      }
      if (record || rows.length === 1)
        activate(record?.slot || rows[0].id, !record);
      reveal(board);
    } catch (e) {
      if (version === token) error.value = e.message;
    } finally {
      if (version === token) building.value = false;
    }
  }
  function restore(row) {
    form.value = {
      ...row.form,
    };
    label.value = row.label;
    historyPanel.value.open = false;
    create(row);
  }
  function openPalace(p) {
    tab.value = "palace";
    branch.value = p.branchIndex;
    reveal(reader);
  }
  function changeTab(key) {
    if (key === "natal" || (key === "palace" && tab.value !== "palace"))
      branch.value = chart.value.palaces.find(
        (p) => p.name === "命宫",
      ).branchIndex;
    tab.value = key;
    reveal(reader);
  }
  observe(
    [active, scope],
    () => {
      if (scope.value !== "origin")
        branch.value =
          chart.value?.palaces.find((p) => p.index === active.value?.index)
            ?.branchIndex ?? null;
    },
    {
      flush: "post",
    },
  );
  demo();

  return (
    <>
      <section
        data-s-ziweireader=""
        id="zw-chart"
        aria-labelledby="zp-title"
        class="zp"
      >
        <header data-s-ziweireader="" class="zp-heading">
          <div data-s-ziweireader="">
            <p data-s-ziweireader="" class="zp-eyebrow">
              {"观易 · 紫微斗数"}
            </p>
            <h2 data-s-ziweireader="" id="zp-title">
              {"紫微排盘"}
            </h2>
          </div>
        </header>
        <details
          data-s-ziweireader=""
          ref={nodeRef(historyPanel)}
          class="zr-history"
        >
          <summary data-s-ziweireader="">
            <History scope={{ "data-s-ziweireader": "" }} size={17} />
            {"历史排盘 "}
            <small data-s-ziweireader="">
              {history.value.length}
              {" 份"}
            </small>
            <ChevronDown scope={{ "data-s-ziweireader": "" }} size={16} />
          </summary>
          <Show
            when={!history.value.length}
            fallback={
              <Group>
                <For each={history.value}>
                  {(row) => (
                    <div data-s-ziweireader="">
                      <button
                        data-s-ziweireader=""
                        type="button"
                        onClick={() => {
                          restore(row);
                        }}
                      >
                        <strong data-s-ziweireader="">
                          {row.label || birthSummary(row)}
                        </strong>
                        <small data-s-ziweireader="">
                          {row.label ? birthSummary(row) + " · " : ""}
                          {new Date(row.saved).toLocaleDateString("zh-CN")}
                          {" 保存"}
                        </small>
                      </button>
                      <button
                        data-s-ziweireader=""
                        type="button"
                        aria-label={"删除" + (row.label || birthSummary(row))}
                        onClick={() => {
                          remove(row);
                        }}
                      >
                        <Trash2
                          scope={{ "data-s-ziweireader": "" }}
                          size={16}
                        />
                      </button>
                    </div>
                  )}
                </For>
                <button
                  data-s-ziweireader=""
                  type="button"
                  onClick={() => {
                    remove(null);
                  }}
                >
                  {"清空历史"}
                </button>
              </Group>
            }
          >
            <p data-s-ziweireader="">
              {"还没有记录。生成命盘后，可以在这里重新打开。"}
            </p>
          </Show>
        </details>
        <form
          data-s-ziweireader=""
          class="zp-form"
          onSubmit={($event) => {
            $event.preventDefault();
            {
              create();
            }
          }}
        >
          <ZiweiBirthFields model={form} />
          <div data-s-ziweireader="" class={"zr-save " + sx.zrSave}>
            <label data-s-ziweireader="">
              <input
                data-s-ziweireader=""
                type="checkbox"
                checked={remember.value}
                onChange={($event) => {
                  remember.value = $event.currentTarget.checked;
                }}
              />
              {"保存到本机历史"}
            </label>
            <Show when={remember.value}>
              <input
                data-s-ziweireader=""
                value={label.value}
                type="text"
                maxlength="24"
                aria-label="排盘备注"
                placeholder="备注（选填）"
                onInput={($event) => {
                  label.value = $event.currentTarget.value.trim();
                }}
              />
            </Show>
          </div>
          <p data-s-ziweireader="" class="zp-note">
            {remember.value
              ? "出生资料仅存在此浏览器，保留最近 30 份。共用设备建议取消勾选。"
              : "本次不保存出生资料。"}
          </p>
          <div data-s-ziweireader="" class="zp-form-actions">
            <button
              data-s-ziweireader=""
              type="submit"
              disabled={building.value}
              class="zp-primary"
            >
              {building.value ? "正在排盘…" : "生成命盘"}
            </button>
            <Show when={building.value}>
              <button
                data-s-ziweireader=""
                type="button"
                class="zp-text"
                onClick={cancel}
              >
                {"取消排盘"}
              </button>
            </Show>
            <button
              data-s-ziweireader=""
              type="button"
              class="zp-text"
              onClick={() => {
                demo();
                reveal(board);
              }}
            >
              {"查看示例"}
            </button>
            <button
              data-s-ziweireader=""
              type="button"
              class="zp-text"
              onClick={clear}
            >
              {"清空资料"}
            </button>
          </div>
          <Show when={error.value || storageNote.value}>
            <p data-s-ziweireader="" role="alert" class="zp-error">
              {error.value || storageNote.value}
            </p>
          </Show>
          <Show when={notice.value}>
            <p data-s-ziweireader="" role="status" class="zp-note">
              {notice.value}
            </p>
          </Show>
        </form>
        <div data-s-ziweireader="" ref={nodeRef(board)} class="zr-board">
          <Show when={packet.value?.status === "held"}>
            <p data-s-ziweireader="" role="alert" class="zp-message">
              {packet.value.reason}
            </p>
          </Show>
          <Show
            when={
              packet.value?.invalidSamples ||
              packet.value?.unavailableCandidates?.length
            }
          >
            <p data-s-ziweireader="" class="zp-note">
              {"部分时段无法排盘，请确认出生时间。"}
            </p>
          </Show>
          <Show when={packet.value?.candidates.length > 1}>
            <label
              data-s-ziweireader=""
              class={"zr-candidates " + sx.zrCandidates}
            >
              {"这个时间有多种可能，请选择一份查看 "}
              <select
                data-s-ziweireader=""
                ref={selectValue(() => slot.value)}
                onChange={($event) => {
                  activate($event.target.value, true);
                }}
              >
                <option data-s-ziweireader="" disabled={true} value="">
                  {"选择出生时段"}
                </option>
                <For each={packet.value.candidates}>
                  {(c) => (
                    <option data-s-ziweireader="" value={c.id}>
                      {c.recordRangeStart.slice(0, 19).replace("T", " ")}
                      {" · "}
                      {c.time.hour}
                      {" · "}
                      {c.time.policyLabel}
                      {" · 命宫"}
                      {c.chart.life}
                    </option>
                  )}
                </For>
              </select>
            </label>
          </Show>
          <Show when={chart.value}>
            <Group>
              <div data-s-ziweireader="" class="zp-board-label">
                <span data-s-ziweireader="">
                  {isDemo.value ? "示例命盘" : label.value || "我的命盘"}
                </span>
                <span data-s-ziweireader="">
                  {active.value ? layer.value.label : "本命"}
                  {"盘"}
                </span>
                <span data-s-ziweireader="">{"点选宫位，查看本命解读"}</span>
              </div>
              <div data-s-ziweireader="" class="zp-board-wrap">
                <div
                  data-s-ziweireader=""
                  role="group"
                  aria-label="紫微十二宫命盘"
                  class="zp-board"
                >
                  <For each={chart.value.palaces}>
                    {(p) => (
                      <div
                        data-s-ziweireader=""
                        style={cssValues({
                          gridRow: ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],
                          gridColumn: ZIWEI_BRANCH_POSITIONS[p.branchIndex][1],
                        })}
                        class="zp-palace-slot"
                      >
                        <button
                          data-s-ziweireader=""
                          type="button"
                          data-branch-index={p.branchIndex}
                          aria-pressed={
                            branch.value === p.branchIndex ? "true" : "false"
                          }
                          aria-label={identity(p).accessibleName}
                          aria-describedby={
                            "zr-support-" +
                            p.branchIndex +
                            " zr-misc-" +
                            p.branchIndex
                          }
                          class={classes("zp-palace", {
                            "is-selected": branch.value === p.branchIndex,
                            "is-related": related.value.includes(p.branchIndex),
                            "is-period": active.value?.index === p.index,
                          })}
                          onClick={() => {
                            openPalace(p);
                          }}
                        >
                          <span data-s-ziweireader="" class="zp-palace-top">
                            {p.ganzhi}
                            <Show when={p.isBody}>
                              <i data-s-ziweireader="">{"身"}</i>
                            </Show>
                          </span>
                          <span data-s-ziweireader="" class="zp-major">
                            <For each={p.majorStars}>
                              {(s) => (
                                <span data-s-ziweireader="" class="zp-star">
                                  <strong data-s-ziweireader="">
                                    {s.name}
                                  </strong>
                                  <small data-s-ziweireader="">
                                    {s.brightness}
                                  </small>
                                  <Show when={s.mutagen}>
                                    <b
                                      data-s-ziweireader=""
                                      class={classes("mut-" + s.mutagen)}
                                    >
                                      {s.mutagen}
                                    </b>
                                  </Show>
                                  <For each={marksFor(s)}>
                                    {(m) => (
                                      <em data-s-ziweireader="">
                                        {scope.value === "yearly" ? "年" : "运"}
                                        {m.kind}
                                      </em>
                                    )}
                                  </For>
                                </span>
                              )}
                            </For>
                            <Show when={!p.majorStars.length}>
                              <small data-s-ziweireader="" class="zp-empty">
                                {"无主星"}
                              </small>
                            </Show>
                          </span>
                          <span
                            data-s-ziweireader=""
                            id={"zr-support-" + p.branchIndex}
                            class="zp-minor"
                          >
                            <For each={p.supportStars}>
                              {(s) => (
                                <span
                                  data-s-ziweireader=""
                                  class={classes(s.type)}
                                >
                                  <span
                                    data-s-ziweireader=""
                                    class="zr-star-name"
                                  >
                                    {s.name}
                                    <Show when={s.brightness}>
                                      <small data-s-ziweireader="">
                                        {s.brightness}
                                      </small>
                                    </Show>
                                  </span>
                                  <Show when={s.mutagen}>
                                    <b
                                      data-s-ziweireader=""
                                      class={classes("mut-" + s.mutagen)}
                                    >
                                      {s.mutagen}
                                    </b>
                                  </Show>
                                  <For each={marksFor(s)}>
                                    {(m) => (
                                      <em data-s-ziweireader="">
                                        {scope.value === "yearly" ? "年" : "运"}
                                        {m.kind}
                                      </em>
                                    )}
                                  </For>
                                </span>
                              )}
                            </For>
                          </span>
                          <span
                            data-s-ziweireader=""
                            id={"zr-misc-" + p.branchIndex}
                            class="zp-adjectives zr-misc"
                          >
                            <For each={p.adjectiveStars}>
                              {(s) => (
                                <span data-s-ziweireader="">
                                  {s.name}
                                  <Show when={s.brightness}>
                                    <small data-s-ziweireader="">
                                      {s.brightness}
                                    </small>
                                  </Show>
                                </span>
                              )}
                            </For>
                          </span>
                          <span data-s-ziweireader="" class="zp-palace-bottom">
                            <strong data-s-ziweireader="">
                              {identity(p).displayName}
                            </strong>
                            <Show when={active.value}>
                              <span data-s-ziweireader="">
                                {"本"}
                                {p.name}
                              </span>
                            </Show>
                            <small data-s-ziweireader="">
                              {p.decadal.range.join("–")}
                            </small>
                          </span>
                        </button>
                      </div>
                    )}
                  </For>
                  <Show when={selected.value}>
                    <ZiweiTrineLines
                      branchIndex={branch.value}
                      related={related.value}
                      label="三方四正"
                    />
                  </Show>
                  <div data-s-ziweireader="" class="zp-center">
                    <p data-s-ziweireader="" class="zp-center-brand">
                      {"观 易"}
                    </p>
                    <h3 data-s-ziweireader="">{"紫微斗数"}</h3>
                    <p data-s-ziweireader="">
                      {chart.value.gender}
                      {"命 · "}
                      {chart.value.fiveElementsClass}
                    </p>
                    <p data-s-ziweireader="">
                      {candidate.value.time.calculationTime
                        .slice(0, 16)
                        .replace("T", " ")}
                      <br data-s-ziweireader="" />
                      {chart.value.lunarDate}
                      {" · "}
                      {chart.value.time}
                    </p>
                    <p data-s-ziweireader="" class="zp-fourpillars">
                      {chart.value.chineseDate}
                    </p>
                    <Show when={active.value}>
                      <p data-s-ziweireader="" class="zp-center-period">
                        {date.value}
                        {" · "}
                        {layer.value.label}
                        <br data-s-ziweireader="" />
                        {"虚岁 "}
                        {query.value.periods.age.nominalAge}
                      </p>
                    </Show>
                  </div>
                </div>
              </div>
              <details data-s-ziweireader="" class="zr-levels">
                <summary data-s-ziweireader="">
                  {"亮度说明 · "}
                  {chart.value.brightnessTable === "iztro"
                    ? "iztro 原表"
                    : "观易补表"}
                </summary>
                <Show when={chart.value.brightnessTable === "extended"}>
                  <p data-s-ziweireader="">
                    {
                      "沿用 iztro 原有标注，按本命地支补充辅煞和杂曜。参照 destiny-core 通用表，左右取中州表，禄存取全书表。不同流派有差异，可在「更多设置」中改用原表。"
                    }
                  </p>
                </Show>
                <p data-s-ziweireader="">
                  {
                    "星名后的小字表示亮度。「得」指得地，「不」指不得地，「闲」指闲地。留空表示没有采用值。亮度与禄、权、科、忌分开看。"
                  }
                </p>
              </details>
              <div
                data-s-ziweireader=""
                ref={nodeRef(reader)}
                class="zr-anchor"
              >
                <nav
                  data-s-ziweireader=""
                  aria-label="解盘"
                  class={"zr-tabs " + sx.zrTabs}
                >
                  <For
                    each={Object.entries({
                      palace: "十二宫",
                      natal: "本命格局",
                      decadal: "大限",
                      yearly: "流年",
                    })}
                  >
                    {([key, text]) => (
                      <button
                        data-s-ziweireader=""
                        type="button"
                        aria-pressed={tab.value === key ? "true" : "false"}
                        onClick={() => {
                          changeTab(key);
                        }}
                      >
                        {text}
                      </button>
                    )}
                  </For>
                </nav>
                <ZiweiPlainReading
                  candidate={candidate.value}
                  tab={tab.value}
                  selected={selected.value}
                  query={query.value}
                  date={date.value}
                  first={first.value}
                  hour={hour}
                  onSelect={openPalace}
                  onDate={($event) => {
                    date.value = $event;
                  }}
                  onBoard={() => {
                    reveal(board);
                  }}
                  onTab={changeTab}
                />
              </div>
              <p data-s-ziweireader="" class="zp-privacy">
                {"解读取自传统象意，供自我观察。人生选择仍由你决定。"}
              </p>
            </Group>
          </Show>
        </div>
      </section>
    </>
  );
}
