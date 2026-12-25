import {
  selectValue,
  draft as mutableCell,
  derived,
  observe,
  onCleanup,
  makeEmitter,
} from "../state";
import { sx } from "./ZiweiDecisionComparison.stylex";
import { For, Show } from "solid-js";

import {
  createZiweiDecisionDraft,
  createZiweiDecisionOption,
  reviewZiweiDecisionComparison,
} from "../ziweiDecisionComparison.js";
import "./ZiweiDecisionComparison.css";
export default function ZiweiDecisionComparison(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const draft = mutableCell(createZiweiDecisionDraft());
  let optionSerial = 2,
    conditionSerial = 1;
  observe(
    () => props.question,
    () => {
      draft.value = createZiweiDecisionDraft();
      optionSerial = 2;
      conditionSerial = 1;
    },
  );
  // A declaration belongs to the wording that was checked. Keep the user's
  // basis for review, but never transfer its met/unmet status to a new condition.
  observe(
    () =>
      draft.value.constraints.map((c) => ({
        id: c.id,
        text: c.text.trim(),
      })),
    (current, previous) => {
      const before = new Map(previous.map((c) => [c.id, c.text]));
      for (const c of current)
        if (before.has(c.id) && before.get(c.id) !== c.text)
          for (const o of draft.value.options) {
            const a = o.assessments[c.id];
            if (a) {
              a.recheck = a.recheck || {
                condition: before.get(c.id),
              };
              a.status = "unknown";
            }
          }
    },
    {
      flush: "sync",
    },
  );
  const review = derived(() => reviewZiweiDecisionComparison(draft.value));
  const fields = [
    {
      key: "benefits",
      label: "已知条件与希望获得的结果",
      placeholder: "分别写清已承诺的条件与个人期待。",
    },
    {
      key: "costs",
      label: "成本与需要投入的资源",
      placeholder: "例如时间、支出、通勤、搬迁与退出成本。",
    },
    {
      key: "deadline",
      label: "期限、承诺与可调整余地",
      placeholder: "例如回复期限、开始日期、合同约束及能否延期。",
    },
    {
      key: "verification",
      label: "还要核实什么、向谁确认",
      placeholder: "例如由对方书面确认待遇、地点或实际职责。",
    },
  ];
  const statusText = (s) =>
    ({
      "condition-unmet": "有必要条件标注不符合",
      "conditions-missing": "尚未列出必要条件",
      "conditions-unconfirmed": "必要条件尚待核对",
      "conditions-reported-met": "所列必要条件均已标注符合",
    })[s] || "待整理";
  const checkText = (s) =>
    ({
      "reported-unmet": "你标注不符合",
      "reported-met": "你标注符合，并填写了依据",
      "basis-missing": "已标注符合，依据尚未填写",
      unknown: "待核实",
    })[s] || "待核实";
  observe(
    () =>
      review.value.status === "ready" &&
      review.value.options.every(
        (o) => o.named && o.fields.some((f) => f.text),
      ),
    (value) => emit("context-ready", value),
    {
      immediate: true,
    },
  );
  onCleanup(() => emit("context-ready", false));
  function setAssessment(o, id, key, value) {
    if (!o.assessments[id])
      o.assessments[id] = {
        status: "unknown",
        basis: "",
      };
    o.assessments[id][key] = value;
    if (key === "status" && ["met", "unmet"].includes(value))
      delete o.assessments[id].recheck;
  }
  function addCondition() {
    if (draft.value.constraints.length < 6)
      draft.value.constraints.push({
        id: "condition-" + ++conditionSerial,
        text: "",
      });
  }
  function removeCondition(id) {
    draft.value.constraints = draft.value.constraints.filter(
      (c) => c.id !== id,
    );
    for (const o of draft.value.options) delete o.assessments[id];
  }
  function addOption() {
    if (draft.value.options.length < 4)
      draft.value.options.push(
        createZiweiDecisionOption("option-" + ++optionSerial),
      );
  }

  return (
    <>
      <section
        data-s-ziweidecisioncomparison=""
        aria-label="现实选项逐项比较"
        class={"zdc " + sx.zdc}
      >
        <h4 data-s-ziweidecisioncomparison="">{"把现实选项放在一起比较"}</h4>
        <p data-s-ziweidecisioncomparison="">
          {
            "先写每个选择的已知条件，再核必要条件和还缺的资料。此处只使用你填写的信息。"
          }
        </p>
        <Show when={props.realContext?.trim()}>
          <details data-s-ziweidecisioncomparison="">
            <summary data-s-ziweidecisioncomparison="">
              {"对照上方补充的现实资料"}
            </summary>
            <p
              data-s-ziweidecisioncomparison=""
              class={"zdc-quote " + sx.zdcQuote}
            >
              {props.realContext}
            </p>
            <p data-s-ziweidecisioncomparison="" class="zdc-note">
              {"原文保留供对照，尚未自动归入任何选项，也未核实其中内容。"}
            </p>
          </details>
        </Show>
        <fieldset data-s-ziweidecisioncomparison="" class="zdc-conditions">
          <legend data-s-ziweidecisioncomparison="">
            {"哪些条件必须满足"}
          </legend>
          <p data-s-ziweidecisioncomparison="" class="zdc-note">
            {
              "逐条填写，例如地点、开始日期或可承受的投入。未填写的行不参与核对。"
            }
          </p>
          <For each={draft.value.constraints}>
            {(c, i) => (
              <div data-s-ziweidecisioncomparison="" class="zdc-condition">
                <label data-s-ziweidecisioncomparison="" for={"zdc-" + c.id}>
                  {"必要条件"}
                  {i() + 1}
                </label>
                <div data-s-ziweidecisioncomparison="">
                  <input
                    data-s-ziweidecisioncomparison=""
                    id={"zdc-" + c.id}
                    value={c.text}
                    maxlength="240"
                    placeholder="写清可核实的必要条件"
                    onInput={($event) => {
                      c.text = $event.currentTarget.value;
                    }}
                  />
                  <button
                    data-s-ziweidecisioncomparison=""
                    type="button"
                    aria-label={"移除必要条件" + (i() + 1)}
                    onClick={() => {
                      removeCondition(c.id);
                    }}
                  >
                    {"移除"}
                  </button>
                </div>
              </div>
            )}
          </For>
          <button
            data-s-ziweidecisioncomparison=""
            type="button"
            disabled={draft.value.constraints.length >= 6}
            onClick={addCondition}
          >
            {"添加必要条件"}
          </button>
        </fieldset>
        <Show when={review.value.duplicateNames?.length}>
          <p data-s-ziweidecisioncomparison="" role="status">
            {"有选项使用相同名称，请改成便于区分的名称。"}
          </p>
        </Show>
        <div
          data-s-ziweidecisioncomparison=""
          class={"zdc-options " + sx.zdcOptions}
        >
          <For each={draft.value.options}>
            {(o, i) => (
              <article
                data-s-ziweidecisioncomparison=""
                aria-label={"现实选项" + (i() + 1)}
              >
                <header data-s-ziweidecisioncomparison="">
                  <h5 data-s-ziweidecisioncomparison="">
                    {"选项"}
                    {i() + 1}
                  </h5>
                  <Show when={draft.value.options.length > 2}>
                    <button
                      data-s-ziweidecisioncomparison=""
                      type="button"
                      aria-label={"移除选项" + (i() + 1)}
                      onClick={() => {
                        draft.value.options = draft.value.options.filter(
                          (x) => x.id !== o.id,
                        );
                      }}
                    >
                      {"移除"}
                    </button>
                  </Show>
                </header>
                <label data-s-ziweidecisioncomparison="">
                  {"选项"}
                  {i() + 1}
                  {"名称"}
                  <input
                    data-s-ziweidecisioncomparison=""
                    value={o.name}
                    maxlength="100"
                    placeholder="例如现岗位、A公司、B公司"
                    onInput={($event) => {
                      o.name = $event.currentTarget.value;
                    }}
                  />
                </label>
                <For each={fields}>
                  {(f) => (
                    <label data-s-ziweidecisioncomparison="">
                      {f.label}
                      <textarea
                        data-s-ziweidecisioncomparison=""
                        value={o[f.key]}
                        rows="2"
                        maxlength="1600"
                        placeholder={f.placeholder}
                        onInput={($event) => {
                          o[f.key] = $event.currentTarget.value;
                        }}
                      />
                    </label>
                  )}
                </For>
                <For each={review.value.constraints}>
                  {(c) => (
                    <fieldset
                      data-s-ziweidecisioncomparison=""
                      class="zdc-check"
                    >
                      <legend data-s-ziweidecisioncomparison="">
                        {c.text}
                      </legend>
                      <Show when={o.assessments[c.id]?.recheck}>
                        <p data-s-ziweidecisioncomparison="" class="zdc-note">
                          {"必要条件已更改，请重新核对并标注。原条件："}
                          {o.assessments[c.id].recheck.condition || "未填写"}
                          {"；原依据保留供复核。"}
                        </p>
                      </Show>
                      <label data-s-ziweidecisioncomparison="">
                        {"核对状态"}
                        <select
                          data-s-ziweidecisioncomparison=""
                          ref={selectValue(
                            () => o.assessments[c.id]?.status || "unknown",
                          )}
                          onChange={($event) => {
                            setAssessment(
                              o,
                              c.id,
                              "status",
                              $event.target.value,
                            );
                          }}
                        >
                          <option
                            data-s-ziweidecisioncomparison=""
                            value="unknown"
                          >
                            {"待核实"}
                          </option>
                          <option data-s-ziweidecisioncomparison="" value="met">
                            {"符合（本人标注）"}
                          </option>
                          <option
                            data-s-ziweidecisioncomparison=""
                            value="unmet"
                          >
                            {"不符合（本人标注）"}
                          </option>
                        </select>
                      </label>
                      <label data-s-ziweidecisioncomparison="">
                        {o.assessments[c.id]?.recheck
                          ? "原填写依据（供复核）"
                          : "依据与信息来源"}
                        <textarea
                          data-s-ziweidecisioncomparison=""
                          value={o.assessments[c.id]?.basis || ""}
                          rows="2"
                          maxlength="800"
                          placeholder="写清谁提供、哪份说明或仍缺哪项确认。"
                          onInput={($event) => {
                            setAssessment(
                              o,
                              c.id,
                              "basis",
                              $event.target.value,
                            );
                          }}
                        />
                      </label>
                    </fieldset>
                  )}
                </For>
              </article>
            )}
          </For>
        </div>
        <button
          data-s-ziweidecisioncomparison=""
          type="button"
          disabled={draft.value.options.length >= 4}
          onClick={addOption}
        >
          {"添加比较选项"}
        </button>
        <section
          data-s-ziweidecisioncomparison=""
          aria-label="现实条件比较结果"
          aria-live="polite"
          class={"zdc-review " + sx.zdcReview}
        >
          <h5 data-s-ziweidecisioncomparison="">{"当前核对到哪一步"}</h5>
          <Show when={review.value.status === "held"}>
            <p data-s-ziweidecisioncomparison="">{review.value.reason}</p>
          </Show>
          <For each={review.value.options}>
            {(o) => (
              <article data-s-ziweidecisioncomparison="">
                <h6 data-s-ziweidecisioncomparison="">{o.name}</h6>
                <p data-s-ziweidecisioncomparison="">
                  {statusText(o.status)}
                  {"。"}
                </p>
                <Show when={o.status === "condition-unmet"}>
                  <p data-s-ziweidecisioncomparison="">
                    {
                      "先确认能否调整这项必要条件或选项本身；其他优势与盘面联系不能替代它。"
                    }
                  </p>
                </Show>
                <Show when={o.status === "conditions-reported-met"}>
                  <p data-s-ziweidecisioncomparison="">
                    {
                      "这只说明所列必要条件的填写状态；仍需核实资料、比较实际取舍，不能据此认定它优于其他选项。"
                    }
                  </p>
                </Show>
                <Show when={o.checks.length}>
                  <ul data-s-ziweidecisioncomparison="">
                    <For each={o.checks}>
                      {(c) => (
                        <li data-s-ziweidecisioncomparison="">
                          {c.text}
                          {"："}
                          {checkText(c.status)}
                          <Show when={c.recheck}>
                            <span data-s-ziweidecisioncomparison="">
                              {"。必要条件已更改，原条件为“"}
                              {c.recheck.condition || "未填写"}
                              {"”，请重新核对并标注"}
                            </span>
                          </Show>
                          <Show when={c.basis}>
                            <span data-s-ziweidecisioncomparison="">
                              {"。"}
                              {c.recheck ? "原依据（供复核）" : "依据"}
                              {"："}
                              {c.basis}
                            </span>
                          </Show>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
                <details data-s-ziweidecisioncomparison="">
                  <summary data-s-ziweidecisioncomparison="">
                    {"对照已填资料与空缺"}
                  </summary>
                  <dl data-s-ziweidecisioncomparison="">
                    <For each={o.fields}>
                      {(f) => (
                        <div data-s-ziweidecisioncomparison="">
                          <dt data-s-ziweidecisioncomparison="">
                            {fields.find((x) => x.key === f.key).label}
                          </dt>
                          <dd data-s-ziweidecisioncomparison="">
                            {f.text || "尚未填写"}
                          </dd>
                        </div>
                      )}
                    </For>
                  </dl>
                  <p data-s-ziweidecisioncomparison="" class="zdc-note">
                    {o.provenance}
                  </p>
                </details>
              </article>
            )}
          </For>
          <p data-s-ziweidecisioncomparison="" class="zdc-note">
            {review.value.boundary}
          </p>
        </section>
        <p data-s-ziweidecisioncomparison="" class="zdc-note">
          {
            "仅供本次问题使用；更换问题、离开主题页签或清空资料后清空，不保存、不上传。"
          }
        </p>
      </section>
    </>
  );
}
