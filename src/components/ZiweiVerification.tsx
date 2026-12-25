import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  onMount,
  onCleanup,
  makeEmitter,
} from "../state";
import { sx } from "./ZiweiVerification.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";

import ZiweiBlindReview from "./ZiweiBlindReview.tsx";
import audit from "../data/ziweiRankAudit.json";
import replication from "../data/ziweiRankReplication.json";
import { evaluatePersonalEvidence } from "../ziweiBlindReview.js";
import {
  BASIS_LABELS,
  PROFESSIONAL_VERSION,
} from "../ziweiProfessionalChart.js";
import {
  experiments,
  experiment,
  relationTo,
  forecastDirection,
  FORECAST_RULE,
  MAX_FILE_BYTES,
  shanghaiDay,
  nextWindow,
  registerForecast,
  canRegister,
  recordKey,
  followUp,
  exportRegister,
  importRegister,
  summarizeRegister,
} from "../ziweiForecast.js";
import "./ZiweiVerification.css";
export default function ZiweiVerification(incoming: any = {}) {
  const props = merge(
    { incomplete: false, demo: false, records: (() => [])() },
    incoming,
  );
  const emit = makeEmitter(props);
  const requested =
    props.requestedEvents?.length === 1 ? props.requestedEvents[0].id : "";
  const initial =
    experiments.find((e) => e.id === requested)?.id ||
    (props.topic === "money" ? "payment" : "offer");
  const day = cell(shanghaiDay()),
    event = cell(initial),
    confirmed = cell(false),
    baseline = cell("");
  const busy = cell(false),
    error = cell(""),
    notice = cell(""),
    answers = mutableCell({});
  const spec = derived(() => experiment(event.value));
  const masked = cell(false);
  const groups = derived(() =>
    summarizeRegister(props.records, day.value).map((g) => ({
      ...g,
      assessment: evaluatePersonalEvidence(g),
    })),
  );
  function mergeAnswers(records) {
    answers.value = {};
    reset();
    emit("update-records", records);
  }
  const ordered = derived(() =>
    [...props.records].sort((a, b) => b.start.localeCompare(a.start)),
  );
  const windowDates = derived(() => {
    try {
      return nextWindow(day.value);
    } catch {
      return null;
    }
  });
  const blocked = derived(() => {
    try {
      canRegister({
        ...props,
        candidate: props.candidate,
        candidateCount: props.candidateCount,
        event: event.value,
        today: day.value,
      });
      return "";
    } catch (e) {
      return e.message;
    }
  });
  const labels = {
    yes: "发生",
    no: "未发生",
    unknown: "资料不足",
    abstain: "弃判",
  };
  const label = (p) =>
    [
      p.version,
      p.engine,
      BASIS_LABELS[p.basis],
      p.algorithm === "zhongzhou" ? "中州" : "通行",
      p.table === "software" ? "通行四化" : "补注四化",
      p.yearDivide === "normal" ? "正月换年" : "立春换年",
      p.horoscopeDivide === "normal" ? "农历月" : "节气月",
      p.dayDivide === "forward" ? "23 点换日" : "0 点换日",
      p.fixLeap ? "闰月分段" : "整月同名",
      p.ageDivide === "normal" ? "正月加岁" : "生日次日加岁",
    ].join(" · ");
  let generation = 0,
    timer;
  function reset() {
    generation++;
    confirmed.value = false;
    baseline.value = "";
    busy.value = false;
    error.value = "";
    notice.value = "";
  }
  function refresh() {
    day.value = shanghaiDay();
  }
  observe(
    [
      event,
      day,
      () => props.candidate,
      () => props.candidateCount,
      () => props.incomplete,
      () => props.demo,
    ],
    reset,
    {
      flush: "sync",
    },
  );
  onMount(() => {
    timer = setInterval(refresh, 60000);
  });
  onCleanup(() => {
    generation++;
    clearInterval(timer);
  });
  function start() {
    error.value = "";
    notice.value = "";
    busy.value = true;
    return ++generation;
  }
  function commit(records, message) {
    emit("update-records", records);
    baseline.value = "";
    confirmed.value = false;
    notice.value = message;
  }
  async function register() {
    if (busy.value) return;
    const token = start();
    try {
      if (day.value !== shanghaiDay()) {
        refresh();
        error.value = "日期已变，请重新确认观察期。";
        return;
      }
      const record = await registerForecast(
        {
          ...props,
          event: event.value,
          confirmed: confirmed.value,
          baseline: baseline.value,
        },
        {
          cancelled: () => token !== generation,
        },
      );
      if (token === generation)
        commit(
          [...props.records, record],
          "已登记。请导出记录，在整个观察期结束后导入回访。",
        );
    } catch (e) {
      if (token === generation) error.value = e.message;
    } finally {
      if (token === generation) busy.value = false;
    }
  }
  function review(r) {
    error.value = "";
    notice.value = "";
    try {
      const key = recordKey(r),
        draft = answers.value[key] || {};
      const next = followUp(r, {
        ...draft,
        occurred: draft.answer === "yes" ? draft.occurred : "",
      });
      commit(
        props.records.map((item) => (item === r ? next : item)),
        "回访已记入本页，请重新导出更新后的记录。",
      );
      delete answers.value[key];
    } catch (e) {
      error.value = e.message;
    }
  }
  observe(
    () => props.records,
    (records) => {
      for (const r of records)
        if (!r.result)
          answers.value[recordKey(r)] ??= {
            answer: "",
            occurred: "",
            checked: false,
          };
    },
    {
      immediate: true,
    },
  );
  const draft = (r) => answers.value[recordKey(r)];
  function download() {
    const url = URL.createObjectURL(
      new Blob([exportRegister(props.records)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "guanyi-check-" + day.value + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function restore(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy.value) return;
    const token = start();
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error("文件超过 2 MB。");
      const text = await file.text();
      if (token !== generation) return;
      const merged = importRegister(text, props.records);
      answers.value = {};
      commit(merged, "已核对并合并文件，重复记录只保留一次。");
    } catch (err) {
      if (token === generation) error.value = err.message;
    } finally {
      if (token === generation) busy.value = false;
    }
  }

  return (
    <>
      <section
        data-s-ziweiverification=""
        aria-label="前瞻检验"
        class={"zverify " + sx.zverify}
      >
        <header data-s-ziweiverification="">
          <small data-s-ziweiverification="">
            {"个人记录 · "}
            {FORECAST_RULE}
            {" · "}
            {PROFESSIONAL_VERSION}
          </small>
          <h3 data-s-ziweiverification="">
            {"盘面能比现实判断多告诉你什么？"}
          </h3>
          <p data-s-ziweiverification="">
            {
              "先按已知事实判断，再登记盘面假设。期满后只用事先约定的材料核对两种判断。这套实验规则尚无独立验证，请勿据此作职业或财务决定。"
            }
          </p>
        </header>
        <Show when={!masked.value}>
          <details data-s-ziweiverification="" class="audit">
            <summary data-s-ziweiverification="">
              {"历史对照 · 为什么没有采用无时辰的排名判断"}
            </summary>
            <p data-s-ziweiverification="">
              {"六期日本相扑榜单共 "}
              {audit.strict.total}
              {
                " 人，均缺少可靠出生时辰。逐一比较全天可能的出生时段，要求方向一致时，"
              }
              {audit.strict.abstain}
              {" 人都无法判断。没有可评分案例，不能计算命中率。"}
            </p>
            <p data-s-ziweiverification="">
              {"放宽到超过半天同向，有 "}
              {audit.sensitivity.scored}
              {" 人可判断。盘面全部猜未升，猜中 "}
              {audit.sensitivity.hits}
              {" 人，漏掉 "}
              {audit.sensitivity.missed}
              {" 名升位者。同一批人只按上期胜场判断，猜中 "}
              {audit.sensitivity.baselineHits}
              {" 人。"}
            </p>
            <p data-s-ziweiverification="">
              {"另取未参加首批对照的 "}
              {replication.strict.total}
              {" 人复核，严格条件下仍全部弃判。放宽后能判断 "}
              {replication.sensitivity.scored}
              {" 人，盘面猜中 "}
              {replication.sensitivity.hits}
              {" 人，上期战绩猜中 "}
              {replication.sensitivity.baselineHits}
              {" 人。"}
            </p>
            <p data-s-ziweiverification="">
              {
                "该规则未通过检验。职业排名与职级晋升是不同结果。以上历史资料不计入你的个人记录。"
              }
            </p>
            <a
              data-s-ziweiverification=""
              href="https://github.com/ieoforu/guanyi1/blob/main/docs/ziwei-rank-audit.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              {"查看资料来源、方法和完整结果"}
            </a>
          </details>
        </Show>
        <Show when={!masked.value}>
          <div data-s-ziweiverification="" class="tools">
            <button
              data-s-ziweiverification=""
              type="button"
              disabled={!props.records.length || busy.value}
              onClick={download}
            >
              {"导出记录（"}
              {props.records.length}
              {"）"}
            </button>
            <label data-s-ziweiverification="" class="upload">
              {"导入回访文件"}
              <input
                data-s-ziweiverification=""
                type="file"
                accept=".json,application/json"
                disabled={busy.value}
                onChange={restore}
              />
            </label>
          </div>
        </Show>
        <p data-s-ziweiverification="" class="note">
          {
            "每份文件仅供一人使用，请勿合并不同人的记录。刷新、离开或换人前请导出，换人时请清空资料。文件含观察日期、口径、局部星位和回访结果，不含生辰、问题原文或姓名。请自行保管。"
          }
        </p>
        <Show when={error.value}>
          <p data-s-ziweiverification="" role="alert" class="error">
            {error.value}
          </p>
        </Show>
        <Show when={notice.value}>
          <p data-s-ziweiverification="" role="status" class="notice">
            {notice.value}
          </p>
        </Show>
        <ZiweiBlindReview
          records={props.records}
          day={day.value}
          disabled={busy.value}
          onMask={($event) => {
            masked.value = $event;
          }}
          onUpdateRecords={mergeAnswers}
        />
        <Show when={!masked.value}>
          <form
            data-s-ziweiverification=""
            class="register"
            onSubmit={($event) => {
              $event.preventDefault();
              register();
            }}
          >
            <div data-s-ziweiverification="" class="rule">
              <h4 data-s-ziweiverification="">{"一　选定观察对象"}</h4>
              <Show when={windowDates.value}>
                <p data-s-ziweiverification="" class="gold">
                  {windowDates.value.start}
                  {" 至 "}
                  {windowDates.value.end}
                </p>
              </Show>
              <label data-s-ziweiverification="">
                {"要核对的结果"}
                <select
                  data-s-ziweiverification=""
                  ref={selectValue(() => event.value)}
                  disabled={busy.value}
                  onChange={($event) => {
                    event.value = $event.currentTarget.value;
                  }}
                >
                  <For each={experiments}>
                    {(item) => (
                      <option data-s-ziweiverification="" value={item.id}>
                        {item.title}
                      </option>
                    )}
                  </For>
                </select>
              </label>
              <p data-s-ziweiverification="">{spec.value.eligible}</p>
              <p data-s-ziweiverification="">
                <b data-s-ziweiverification="">{"怎么算发生"}</b>
                {"　"}
                {spec.value.outcome}
              </p>
              <details data-s-ziweiverification="">
                <summary data-s-ziweiverification="">
                  {"查看盘面假设与弃判条件"}
                </summary>
                <p data-s-ziweiverification="">
                  {
                    "以登记日的上海日期为准，固定下一个完整公历月，按日取午时。运限浏览日期不参与。沿用当前排盘设置，把流月化"
                  }
                  {spec.value.kind}
                  {"的星曜定位到本命原宫。"}
                </p>
                <p data-s-ziweiverification="">
                  {"全月每天都在"}
                  {spec.value.palace}
                  {
                    "的三方四正（本宫、两处三合、对宫）内，实验记为预计发生。全月都在范围外，记为预计未发生。中途内外变化则弃判。缺资料不登记。"
                  }
                </p>
                <p data-s-ziweiverification="">
                  {
                    "这是为比较而预先约定的二分类假设，包含“范围外预计未发生”这一待检验假设。传统象意本身不能证明有无事件。"
                  }
                </p>
              </details>
            </div>
            <div data-s-ziweiverification="">
              <h4 data-s-ziweiverification="">{"二　先写下现实判断"}</h4>
              <p data-s-ziweiverification="">
                {
                  "只根据目前已有的通知、进度和约定判断。请连续记录符合条件的月份，别只挑有把握的个案。"
                }
              </p>
              <Show
                when={blocked.value}
                fallback={
                  <Group>
                    <label data-s-ziweiverification="" class="tick">
                      <input
                        data-s-ziweiverification=""
                        checked={confirmed.value}
                        type="checkbox"
                        disabled={busy.value}
                        onChange={($event) => {
                          confirmed.value = $event.currentTarget.checked;
                        }}
                      />
                      {"我已按上述条件确定唯一对象，尚不知道结果。"}
                    </label>
                    <fieldset data-s-ziweiverification="" disabled={busy.value}>
                      <legend data-s-ziweiverification="">
                        {"按现实情况预计下月"}
                      </legend>
                      <For each={["yes", "no"]}>
                        {(key) => (
                          <label data-s-ziweiverification="">
                            <input
                              data-s-ziweiverification=""
                              checked={baseline.value === key}
                              type="radio"
                              name="baseline"
                              value={key}
                              onChange={() => {
                                baseline.value = key;
                              }}
                            />
                            {labels[key]}
                          </label>
                        )}
                      </For>
                    </fieldset>
                    <button
                      data-s-ziweiverification=""
                      type="submit"
                      disabled={
                        !confirmed.value || !baseline.value || busy.value
                      }
                      class="primary"
                    >
                      {busy.value ? "正在核对逐日盘面…" : "登记并查看实验判断"}
                    </button>
                    <p data-s-ziweiverification="" class="note">
                      {"同一份记录每月每类只能登记一次。登记后不能改方向。"}
                    </p>
                  </Group>
                }
              >
                <p data-s-ziweiverification="" class="notice">
                  {blocked.value}
                </p>
              </Show>
            </div>
          </form>
        </Show>
        <Show when={!masked.value && props.records.length}>
          <section data-s-ziweiverification="" aria-label="到期回访">
            <h4 data-s-ziweiverification="">{"三　到期回访"}</h4>
            <For each={ordered.value}>
              {(r) => (
                <article data-s-ziweiverification="" class="entry">
                  <header data-s-ziweiverification="">
                    <b data-s-ziweiverification="">
                      {experiment(r.event).title}
                      {" · "}
                      {r.start}
                      {" 至 "}
                      {r.end}
                    </b>
                    <small data-s-ziweiverification="">
                      {r.registered}
                      {" 登记"}
                    </small>
                  </header>
                  <p data-s-ziweiverification="">
                    {"现实判断 · "}
                    {labels[r.baseline]}
                    {"　　盘面实验 · "}
                    {labels[forecastDirection(r)]}
                  </p>
                  <details data-s-ziweiverification="">
                    <summary data-s-ziweiverification="">
                      {"当时的条件与流月依据"}
                    </summary>
                    <p data-s-ziweiverification="">
                      {experiment(r.event).eligible}
                      {experiment(r.event).outcome}
                    </p>
                    <p data-s-ziweiverification="" class="note">
                      {label(r.profile)}
                    </p>
                    <For each={r.spans}>
                      {(s) => (
                        <p data-s-ziweiverification="">
                          {s.from}
                          {" 至 "}
                          {s.to}
                          {" · "}
                          {s.stem}
                          {s.branch}
                          {"月 · "}
                          {s.star}
                          {"化"}
                          {experiment(r.event).kind}
                          {"在本命"}
                          {s.palace}
                          {"（"}
                          {experiment(r.event).palace}
                          {"的"}
                          {relationTo(experiment(r.event).palace, s.palace)}
                          {"）"}
                        </p>
                      )}
                    </For>
                  </details>
                  <Show
                    when={r.result}
                    fallback={
                      <Show
                        when={day.value <= r.end}
                        fallback={
                          <form
                            data-s-ziweiverification=""
                            class="feedback"
                            onSubmit={($event) => {
                              $event.preventDefault();
                              {
                                review(r);
                              }
                            }}
                          >
                            <p data-s-ziweiverification="">
                              {experiment(r.event).outcome}
                            </p>
                            <label data-s-ziweiverification="">
                              {"实际结果"}
                              <select
                                data-s-ziweiverification=""
                                ref={selectValue(() => draft(r).answer)}
                                required={true}
                                onChange={($event) => {
                                  draft(r).answer = $event.currentTarget.value;
                                }}
                              >
                                <option
                                  data-s-ziweiverification=""
                                  value=""
                                  disabled={true}
                                >
                                  {"请选择"}
                                </option>
                                <option data-s-ziweiverification="" value="yes">
                                  {"发生"}
                                </option>
                                <option data-s-ziweiverification="" value="no">
                                  {"未发生"}
                                </option>
                                <option
                                  data-s-ziweiverification=""
                                  value="unknown"
                                >
                                  {"资料不足，无法核对"}
                                </option>
                              </select>
                            </label>
                            <Show when={draft(r).answer === "yes"}>
                              <label data-s-ziweiverification="">
                                {"实际发生日期"}
                                <input
                                  data-s-ziweiverification=""
                                  type="date"
                                  value={draft(r).occurred}
                                  min={r.start}
                                  max={r.end}
                                  required={true}
                                  onInput={($event) => {
                                    draft(r).occurred =
                                      $event.currentTarget.value;
                                  }}
                                />
                              </label>
                            </Show>
                            <label data-s-ziweiverification="" class="tick">
                              <input
                                data-s-ziweiverification=""
                                type="checkbox"
                                checked={draft(r).checked}
                                required={true}
                                onChange={($event) => {
                                  draft(r).checked =
                                    $event.currentTarget.checked;
                                }}
                              />
                              {"我已核对整段时间的"}
                              {experiment(r.event).proof}
                              {"，材料不全时选“资料不足”。"}
                            </label>
                            <button
                              data-s-ziweiverification=""
                              type="submit"
                              disabled={
                                busy.value ||
                                !draft(r).answer ||
                                !draft(r).checked
                              }
                            >
                              {"确认回访，不能修改"}
                            </button>
                          </form>
                        }
                      >
                        <p data-s-ziweiverification="" class="note">
                          {"等待完整观察期结束。"}
                          {r.end}
                          {" 之后可核对。"}
                        </p>
                      </Show>
                    }
                  >
                    <p data-s-ziweiverification="" class="notice">
                      {r.result.reviewed}{" "}
                      {r.result.method === "masked" ? "盲核回执" : "本人核对"}
                      {" · "}
                      {labels[r.result.answer]} {r.result.occurred}
                    </p>
                  </Show>
                </article>
              )}
            </For>
            <h4 data-s-ziweiverification="">{"同一批结果的比较"}</h4>
            <p data-s-ziweiverification="" class="note">
              {
                "仅比较已有明确结果且未弃判的记录。按事件和口径分组，弃判与回访进度分别统计。这里的比例只描述个人记录，文件可编辑，无法证明登记时间或样本独立性。"
              }
            </p>
            <For each={groups.value}>
              {(g) => (
                <article data-s-ziweiverification="" class="entry">
                  <b data-s-ziweiverification="">
                    {experiment(g.event).title}
                    {" · 共 "}
                    {g.total}
                    {" 条"}
                  </b>
                  <p data-s-ziweiverification="" class="note">
                    {label(g.profile)}
                  </p>
                  <p data-s-ziweiverification="">
                    {"判断覆盖　给出方向 "}
                    {g.total - g.abstain}
                    {"　弃判 "}
                    {g.abstain}
                  </p>
                  <p data-s-ziweiverification="">
                    {"回访进度　未到期 "}
                    {g.pending}
                    {"　逾期待核 "}
                    {g.overdue}
                    {"　资料不足 "}
                    {g.unknown}
                    {"　结果明确 "}
                    {g.total - g.pending - g.overdue - g.unknown}
                  </p>
                  <p data-s-ziweiverification="">
                    {"两种判断均可评分 "}
                    {g.scored}
                    {" / "}
                    {g.total}
                    {" 条"}
                  </p>
                  <Show when={g.scored}>
                    <div
                      data-s-ziweiverification=""
                      class={"stats " + sx.stats}
                    >
                      <For
                        each={Object.entries({
                          盘面命中: g.hits,
                          现实命中: g.baselineHits,
                          全部猜未发生: g.scored - g.occurred,
                          全部猜发生: g.occurred,
                        })}
                      >
                        {([k, n]) => (
                          <p data-s-ziweiverification="">
                            <small data-s-ziweiverification="">{k}</small>
                            <b data-s-ziweiverification="">
                              {n}
                              {" / "}
                              {g.scored}
                            </b>
                            <span data-s-ziweiverification="">
                              {((100 * n) / g.scored).toFixed(1)}
                              {"%"}
                            </span>
                          </p>
                        )}
                      </For>
                    </div>
                  </Show>
                  <Show
                    when={g.scored}
                    fallback={
                      <p data-s-ziweiverification="">
                        {"尚无可同时评分的结果。"}
                      </p>
                    }
                  >
                    <p data-s-ziweiverification="">
                      {"盘面误报 "}
                      {g.falsePositive}
                      {" 次，漏报 "}
                      {g.missed}
                      {" 次。"}
                      <Show
                        when={g.onlyForecast + g.onlyBaseline}
                        fallback={
                          <Group>{"两种判断完全相同，无法区分表现。"}</Group>
                        }
                      >
                        <Group>
                          {"两种判断不同的 "}
                          {g.onlyForecast + g.onlyBaseline}
                          {" 次中，盘面判断对了 "}
                          {g.onlyForecast}
                          {" 次，现实判断对了 "}
                          {g.onlyBaseline}
                          {" 次。"}
                        </Group>
                      </Show>
                    </p>
                  </Show>
                  <Show when={g.masked}>
                    <p data-s-ziweiverification="" class="note">
                      {"其中盲核回执 "}
                      {g.masked}
                      {" 条，"}
                      {g.maskedScored}
                      {" 条可评分。"}
                      <Show when={g.maskedScored}>
                        <Group>
                          {"这批记录中盘面命中 "}
                          {g.maskedHits}
                          {" 次，现实判断命中 "}
                          {g.maskedBaseline}
                          {" 次。"}
                        </Group>
                      </Show>
                    </p>
                  </Show>
                  <p data-s-ziweiverification="" class="notice">
                    <b data-s-ziweiverification="">{"是否值得继续"}</b>
                    {"　"}
                    {g.assessment.text}
                  </p>
                  <details data-s-ziweiverification="">
                    <summary data-s-ziweiverification="">
                      {"查看个人检验的判断条件"}
                    </summary>
                    <p data-s-ziweiverification="">
                      {"已到期 "}
                      {g.assessment.due}
                      {" 条，有明确结果 "}
                      {g.assessment.known}
                      {" 条，给出方向的比例 "}
                      {g.assessment.coverage === null
                        ? "暂无"
                        : g.assessment.coverage + "%"}
                      {"。同批可评分记录中判断分歧 "}
                      {g.assessment.disagree}
                      {" 次。"}
                    </p>
                    <p data-s-ziweiverification="">
                      {
                        "先等 12 条到期。若过半弃判，建议暂停。否则要求至少八成回访有明确结果、12 条可评分、6 次分歧。命中次数没有超过现实判断和两项固定猜测中的最好结果时，建议停用。本页仅作个人筛查，不能证明统计显著性或因果关系。"
                      }
                    </p>
                  </details>
                </article>
              )}
            </For>
          </section>
        </Show>
      </section>
    </>
  );
}
