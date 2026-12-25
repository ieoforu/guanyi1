import { selectValue, draft as mutableCell, derived, observe } from "../state";
import { sx } from "./ZiweiExplanationReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import ZiweiSourceChecks from "./ZiweiSourceChecks.tsx";
import {
  createZiweiExplanationReviewDraft,
  reviewZiweiExplanationRevision,
  ZIWEI_EXPLANATION_CHECKS,
} from "../ziweiExplanationReview.js";
import "./ZiweiExplanationReview.css";
export default function ZiweiExplanationReview(incoming: any = {}) {
  const props = incoming;
  const draft = mutableCell(createZiweiExplanationReviewDraft());
  function reset() {
    draft.value = createZiweiExplanationReviewDraft();
  }
  observe(() => [props.question, props.candidate, props.topic], reset);
  const review = derived<Record<string, any>>(() =>
    reviewZiweiExplanationRevision(
      draft.value,
      {
        version: props.version,
        date: props.date,
        topic: props.topic,
      },
      props.synthesis,
    ),
  );
  const fields = [
    ["originalQuestion", "当时问的具体问题", "例如：2027年内是否正式晋升？"],
    [
      "originalStatement",
      "上次解释原话",
      "粘贴当时的原句，保留原来的限定语与日期。",
    ],
    [
      "originalCriterion",
      "当时的发生标准与期限",
      "例如：2027年收到正式职级变化通知；仅加薪不算。",
    ],
    [
      "reportedOutcome",
      "你现在观察到的事实",
      "分别写实际发生了什么、哪些仍未知，不把感受改写成已发生事件。",
    ],
  ];
  const historical = [
    [
      "priorInput",
      "当时采用的输入与口径",
      "记录当时采用的钟表、历法、地区和换日等口径；记不清的明确写未知。",
    ],
    [
      "priorBasis",
      "上次引用的规则与依据",
      "保留原引用、页码、条件及当时是否有待核项；没有原引用时写明。",
    ],
    [
      "addedContext",
      "后来补充或再次确认的现实资料",
      "写清反馈或补充资料的内容，并在下面标注提供时间。",
    ],
  ];
  const methodNames = {
    unknown: "未明确",
    shared: "共同盘面或软件位置",
    "wang-reference": "指定王氏文献",
    "zhang-reference": "张世贤课件",
  };
  const referenceLabel = (s) =>
    ({
      ready: "当前条目已有引用可核对",
      held: "当前条目或引用待核",
      "not-started": "当前尚未进入",
      unreferenced: "当前引用不足",
    })[s] || "待核";
  const windowText = derived(() =>
    !review.value.currentDateValid
      ? "当前浏览日无效，暂不核对它是否对应原期限。"
      : {
          inside:
            "当前浏览日符合原文字已识别的期限；只表示日期对应，不证明当时判断正确。",
          outside:
            "当前浏览日不在原文字已识别的期限内，当前运限不能直接替代原期限的依据。",
          conflict: "填写的原问题与原发生标准的公历范围没有交集。",
          boundary: "当前浏览日位于原期限边界，是否包含当日仍待明确。",
          held: "原期限文字仍有待核内容，不把当前日期视为已对应原期限。",
          unclassified: "原问题的公历期限尚未明确，不默认采用当前日期。",
        }[review.value.window.status],
  );
  const statementTimeText = derived(() =>
    review.value.statementComparison.status === "conflict"
      ? "原话与原问题、标准的时间文字没有交集。"
      : review.value.statementComparison.status === "held"
        ? "原话与原期限的时间对应仍待核。"
        : review.value.statementComparison.status === "unclassified"
          ? "尚无齐备时间文字可供原话与原期限对照。"
          : "原话与原问题、标准有已识别的公历交集；不表示原话更细的月份或日期已有规则支持。",
  );
  const checkLabel = (s) =>
    ({
      "reported-no-difference": "本人标注未发现差异，附有说明",
      "reported-difference": "本人标注有需修正处，附有说明",
      "reported-not-applicable": "本人标注本项不适用，附有说明",
      "basis-missing": "已有标注，说明仍缺少",
      unknown: "尚未核对",
    })[s] || "尚未核对";
  function setCheck(id, key, value) {
    if (!draft.value.checks[id])
      draft.value.checks[id] = {
        status: "unknown",
        basis: "",
      };
    draft.value.checks[id][key] = value;
  }

  return (
    <>
      <section
        data-s-ziweiexplanationreview=""
        aria-label="本次解释复查"
        class={["zer", sx.zer]}
      >
        <header data-s-ziweiexplanationreview="">
          <h4 data-s-ziweiexplanationreview="">
            {"把上次原话，与依据逐项对照"}
          </h4>
          <button
            data-s-ziweiexplanationreview=""
            type="button"
            onClick={reset}
          >
            {"清空本次复查"}
          </button>
        </header>
        <p data-s-ziweiexplanationreview="">
          {
            "原话与现实反馈由你填写；当前盘面只作本次对照。先核对差异出现在哪一步，再决定是否需要修改解释。"
          }
        </p>
        <div
          data-s-ziweiexplanationreview=""
          class={["zer-fields", sx.zerFields]}
        >
          <For each={fields}>
            {([key, label, placeholder]) => (
              <label data-s-ziweiexplanationreview="">
                {label}
                <textarea
                  data-s-ziweiexplanationreview=""
                  value={draft.value[key]}
                  placeholder={placeholder}
                  maxlength="4000"
                  rows="3"
                  onInput={($event) => {
                    draft.value[key] = $event.currentTarget.value;
                  }}
                />
              </label>
            )}
          </For>
        </div>
        <details data-s-ziweiexplanationreview="">
          <summary data-s-ziweiexplanationreview="">
            {"补齐当时版本、输入与资料时间"}
          </summary>
          <div
            data-s-ziweiexplanationreview=""
            class={["zer-fields", sx.zerFields]}
          >
            <label data-s-ziweiexplanationreview="">
              {"上次版本标签"}
              <input
                data-s-ziweiexplanationreview=""
                value={draft.value.priorVersion}
                maxlength="120"
                placeholder="按原记录填写，不默认采用当前版本"
                onInput={($event) => {
                  draft.value.priorVersion = $event.currentTarget.value;
                }}
              />
            </label>
            <label data-s-ziweiexplanationreview="">
              {"上次所用资料"}
              <select
                data-s-ziweiexplanationreview=""
                ref={selectValue(() => draft.value.priorMethod)}
                onChange={($event) => {
                  draft.value.priorMethod = $event.currentTarget.value;
                }}
              >
                <For each={Object.entries(methodNames)}>
                  {([id, name]) => (
                    <option data-s-ziweiexplanationreview="" value={id}>
                      {name}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <label data-s-ziweiexplanationreview="">
              {"当时提问参考日期"}
              <input
                data-s-ziweiexplanationreview=""
                value={draft.value.priorReferenceDate}
                type="date"
                min="1950-01-01"
                max="2099-12-31"
                onInput={($event) => {
                  draft.value.priorReferenceDate = $event.currentTarget.value;
                }}
              />
              <small data-s-ziweiexplanationreview="">
                {"上次原话的“今年、明年”按此日期解释，不借当前浏览日。"}
              </small>
            </label>
          </div>
          <For each={historical}>
            {([key, label, placeholder]) => (
              <label data-s-ziweiexplanationreview="">
                {label}
                <textarea
                  data-s-ziweiexplanationreview=""
                  value={draft.value[key]}
                  placeholder={placeholder}
                  maxlength="4000"
                  rows="3"
                  onInput={($event) => {
                    draft.value[key] = $event.currentTarget.value;
                  }}
                />
              </label>
            )}
          </For>
          <label data-s-ziweiexplanationreview="">
            {"额外现实资料何时提供"}
            <select
              data-s-ziweiexplanationreview=""
              ref={selectValue(() => draft.value.informationTiming)}
              onChange={($event) => {
                draft.value.informationTiming = $event.currentTarget.value;
              }}
            >
              <option data-s-ziweiexplanationreview="" value="unknown">
                {"尚未明确"}
              </option>
              <option data-s-ziweiexplanationreview="" value="before">
                {"原判断之前已提供（本人说明）"}
              </option>
              <option data-s-ziweiexplanationreview="" value="after">
                {"原判断之后才补充（本人说明）"}
              </option>
            </select>
          </label>
          <p data-s-ziweiexplanationreview="">{review.value.informationNote}</p>
        </details>
        <section
          data-s-ziweiexplanationreview=""
          aria-label="上次原话与当前依据对照"
          class="zer-current"
        >
          <h5 data-s-ziweiexplanationreview="">{"选择一条当前依据作对照"}</h5>
          <p data-s-ziweiexplanationreview="">
            {"当前："}
            {props.version}
            {" · "}
            {props.date}
            {" · "}
            {props.topic}
            {"。"}
            <Show
              when={review.value.versionStatus === "different-label"}
              fallback={
                <Show when={review.value.versionStatus === "same-label"}>
                  <Group>{"版本标签相同，原输入与实际规则仍须另核。"}</Group>
                </Show>
              }
            >
              <Group>{"与填写的上次版本标签不同。"}</Group>
            </Show>
          </p>
          <p data-s-ziweiexplanationreview="">{windowText.value}</p>
          <label data-s-ziweiexplanationreview="">
            {"当前对照条目"}
            <select
              data-s-ziweiexplanationreview=""
              ref={selectValue(() => draft.value.findingId)}
              onChange={($event) => {
                draft.value.findingId = $event.currentTarget.value;
              }}
            >
              <option data-s-ziweiexplanationreview="" value="">
                {"请选择当前条目"}
              </option>
              <For each={props.synthesis?.findings || []}>
                {(f) => (
                  <option data-s-ziweiexplanationreview="" value={f.id}>
                    {f.title}
                    {f.status === "held"
                      ? "（待核）"
                      : f.status === "not-started"
                        ? "（尚未进入）"
                        : ""}
                  </option>
                )}
              </For>
            </select>
          </label>
          <p data-s-ziweiexplanationreview="">
            {referenceLabel(review.value.basis.status)}
            {"。"}
            {review.value.basis.reason}
          </p>
          <Show when={review.value.basis.id}>
            <Group>
              <p data-s-ziweiexplanationreview="">
                {"当前资料身份："}
                {methodNames[review.value.basis.methodId]}
                {"。"}
                <Show when={review.value.methodStatus === "different-label"}>
                  <Group>{"与上次填写的资料身份不同。"}</Group>
                </Show>
              </p>
              <ZiweiSourceChecks checks={review.value.basis.sourceChecks} />
              <Show when={review.value.basis.pending?.length}>
                <ul data-s-ziweiexplanationreview="">
                  <For each={review.value.basis.pending}>
                    {(p) => (
                      <li data-s-ziweiexplanationreview="">
                        {"本条仍待核："}
                        {p.text}
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
              <blockquote data-s-ziweiexplanationreview="">
                <p data-s-ziweiexplanationreview="">
                  {review.value.basis.text}
                </p>
              </blockquote>
              <p data-s-ziweiexplanationreview="">
                {review.value.basis.qualification}
              </p>
              <details data-s-ziweiexplanationreview="">
                <summary data-s-ziweiexplanationreview="">
                  {"展开当前条目的原位与引用"}
                </summary>
                <ul data-s-ziweiexplanationreview="">
                  <For each={review.value.basis.evidence}>
                    {(e) => (
                      <li data-s-ziweiexplanationreview="">
                        {e.text}
                        <small data-s-ziweiexplanationreview="">
                          {e.roles.join("／")}
                        </small>
                        <ZiweiCitationLink source={e.source} />
                      </li>
                    )}
                  </For>
                </ul>
                <Show when={review.value.basis.missingRefs.length}>
                  <p data-s-ziweiexplanationreview="">
                    {"有引用缺失或不完整，当前条目保持待核。"}
                  </p>
                </Show>
                <ul data-s-ziweiexplanationreview="">
                  <For each={review.value.basis.checks}>
                    {(c) => <li data-s-ziweiexplanationreview="">{c.text}</li>}
                  </For>
                </ul>
              </details>
            </Group>
          </Show>
        </section>
        <details data-s-ziweiexplanationreview="">
          <summary data-s-ziweiexplanationreview="">
            {"分别核对六个可能出问题的环节"}
          </summary>
          <For each={ZIWEI_EXPLANATION_CHECKS}>
            {(c) => (
              <article data-s-ziweiexplanationreview="">
                <h5 data-s-ziweiexplanationreview="">{c.label}</h5>
                <p data-s-ziweiexplanationreview="">{c.prompt}</p>
                <label data-s-ziweiexplanationreview="">
                  {c.label}
                  {"核对状态"}
                  <select
                    data-s-ziweiexplanationreview=""
                    ref={selectValue(
                      () => draft.value.checks[c.id]?.status || "unknown",
                    )}
                    onChange={($event) => {
                      setCheck(c.id, "status", $event.target.value);
                    }}
                  >
                    <option data-s-ziweiexplanationreview="" value="unknown">
                      {"尚未核对或资料不足"}
                    </option>
                    <option data-s-ziweiexplanationreview="" value="same">
                      {"未发现差异（本人标注）"}
                    </option>
                    <option data-s-ziweiexplanationreview="" value="difference">
                      {"有需修正处（本人标注）"}
                    </option>
                    <option
                      data-s-ziweiexplanationreview=""
                      value="not-applicable"
                    >
                      {"本项不适用（本人标注）"}
                    </option>
                  </select>
                </label>
                <label data-s-ziweiexplanationreview="">
                  {c.label}
                  {"的对照说明"}
                  <textarea
                    data-s-ziweiexplanationreview=""
                    value={draft.value.checks[c.id]?.basis || ""}
                    rows="2"
                    maxlength="2000"
                    placeholder="写出对应原话、引用、差异或还缺什么；标注本身不作核定。"
                    onInput={($event) => {
                      setCheck(c.id, "basis", $event.target.value);
                    }}
                  />
                </label>
              </article>
            )}
          </For>
        </details>
        <section
          data-s-ziweiexplanationreview=""
          aria-label="解释复查当前状态"
          aria-live="polite"
          class="zer-summary"
        >
          <h5 data-s-ziweiexplanationreview="">{"目前能核对到哪一步"}</h5>
          <p data-s-ziweiexplanationreview="">{review.value.conclusion}</p>
          <Show when={review.value.issues.length}>
            <ul data-s-ziweiexplanationreview="">
              <For each={review.value.issues}>
                {(s) => <li data-s-ziweiexplanationreview="">{s}</li>}
              </For>
            </ul>
          </Show>
          <details data-s-ziweiexplanationreview="">
            <summary data-s-ziweiexplanationreview="">
              {"查看本次原话、反馈和手动核对状态"}
            </summary>
            <p data-s-ziweiexplanationreview="">
              {"当时问题："}
              {review.value.original.question || "尚未填写"}
            </p>
            <p
              data-s-ziweiexplanationreview=""
              class={["zer-quote", sx.zerQuote]}
            >
              {"原话："}
              {review.value.original.statement || "尚未填写"}
            </p>
            <p
              data-s-ziweiexplanationreview=""
              class={["zer-quote", sx.zerQuote]}
            >
              {"发生标准与期限："}
              {review.value.original.criterion || "尚未填写"}
            </p>
            <p
              data-s-ziweiexplanationreview=""
              class={["zer-quote", sx.zerQuote]}
            >
              {"现实反馈（用户说明，未独立核实）："}
              {review.value.original.outcome || "尚未填写"}
            </p>
            <p data-s-ziweiexplanationreview="">
              {"原期限识别："}
              {review.value.time.caption}
              {"。"}
              <Show when={review.value.time.hasRelative}>
                <Group>
                  {"采用当时提问参考日期 "}
                  {review.value.time.referenceDate || "未明确"}
                  {"。"}
                </Group>
              </Show>
            </p>
            <Show when={review.value.hasStatementTime}>
              <p data-s-ziweiexplanationreview="">
                {"原话时间识别："}
                {review.value.statementTime.caption}
                {"。"}
                {statementTimeText.value}
              </p>
            </Show>
            <Show when={review.value.excludedCriterion}>
              <p data-s-ziweiexplanationreview="">
                {"期限识别不包含原标准的排除条款："}
                {review.value.excludedCriterion}
              </p>
            </Show>
            <ul data-s-ziweiexplanationreview="">
              <For each={review.value.checks}>
                {(c) => (
                  <li data-s-ziweiexplanationreview="">
                    {c.label}
                    {"："}
                    {checkLabel(c.status)}
                    <Show when={c.basis}>
                      <Group>
                        {"。"}
                        {c.basis}
                      </Group>
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </details>
          <p data-s-ziweiexplanationreview="" class="zer-note">
            {review.value.boundary}
          </p>
          <p data-s-ziweiexplanationreview="" class="zer-note">
            {
              "更换问题、主题、出生候选，或离开主题页签、清空资料后，本次复查内容会清空。"
            }
          </p>
        </section>
      </section>
    </>
  );
}
