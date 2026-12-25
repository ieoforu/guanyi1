import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiFeixingDynamicBody.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  reviewFeixingDynamicBody,
  FEIXING_SELF_PALACES,
} from "../ziweiFeixingDynamicBody.js";
import "./ZiweiFeixingDynamicBody.css";
export default function ZiweiFeixingDynamicBody(incoming: any = {}) {
  const props = incoming;
  const layer = cell("yearly"),
    finance = cell(false),
    selectedName = cell("命宫");
  observe(
    () => props.topicId,
    (id) => {
      finance.value = ["money", "home"].includes(id);
    },
    {
      immediate: true,
    },
  );
  observe(
    () => [props.candidate, props.date, props.timeIndex, layer.value],
    () => {
      selectedName.value = "命宫";
    },
  );
  const report = derived(() =>
    reviewFeixingDynamicBody(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
      {
        layer: layer.value,
        finance: finance.value,
      },
    ),
  );
  const selected = derived(() =>
    report.value.rows.find((p) => p.dynamicName === selectedName.value),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <details
        data-s-ziweifeixingdynamicbody=""
        aria-label="动盘与本命取舍条件核对"
        class={"zfb-dynamic " + sx.zfbDynamic}
      >
        <summary data-s-ziweifeixingdynamicbody="">
          {"动盘与本命：原位取舍及财务但书"}
        </summary>
        <div
          data-s-ziweifeixingdynamicbody=""
          class={"zfb-controls " + sx.zfbControls}
        >
          <label data-s-ziweifeixingdynamicbody="">
            {"本节动盘层次"}
            <select
              data-s-ziweifeixingdynamicbody=""
              ref={selectValue(() => layer.value)}
              onChange={($event) => {
                layer.value = $event.currentTarget.value;
              }}
            >
              <option data-s-ziweifeixingdynamicbody="" value="yearly">
                {"流年"}
              </option>
              <option data-s-ziweifeixingdynamicbody="" value="decadal">
                {"大限"}
              </option>
            </select>
          </label>
          <label data-s-ziweifeixingdynamicbody="">
            {"本节条文范围"}
            <select
              data-s-ziweifeixingdynamicbody=""
              ref={selectValue(() => String(finance.value))}
              onChange={($event) => {
                finance.value = $event.currentTarget.value === "true";
              }}
            >
              <option data-s-ziweifeixingdynamicbody="" value="false">
                {"通用我／他宫分类"}
              </option>
              <option data-s-ziweifeixingdynamicbody="" value="true">
                {"财务方向与例外条文"}
              </option>
            </select>
          </label>
        </div>
        <p
          data-s-ziweifeixingdynamicbody=""
          role={report.value.status === "held" ? "status" : undefined}
        >
          {report.value.reason}
        </p>
        <Show
          when={
            report.value.status === "ready" || report.value.status === "partial"
          }
        >
          <Group>
            <p data-s-ziweifeixingdynamicbody="">
              {"我宫按本命"}
              {FEIXING_SELF_PALACES.join("、")}
              {
                "分类，其余为本命他宫。动态宫名不改写本命身份；分类不表示占有权、获利或事件已成立。"
              }
            </p>
            <Show
              when={finance.value}
              fallback={
                <p data-s-ziweifeixingdynamicbody="">
                  {"本节未启用财务取舍，仅核动态位置与本命分类。"}
                </p>
              }
            >
              <p data-s-ziweifeixingdynamicbody="">
                {
                  "本节启用财务方向与但书；不把这些财务条文当作感情、考试或其他主题的专属取舍。"
                }
              </p>
            </Show>
            <label data-s-ziweifeixingdynamicbody="">
              {"选择动盘论事宫"}
              <select
                data-s-ziweifeixingdynamicbody=""
                ref={selectValue(() => selectedName.value)}
                onChange={($event) => {
                  selectedName.value = $event.currentTarget.value;
                }}
              >
                <For each={report.value.rows}>
                  {(p) => (
                    <option
                      data-s-ziweifeixingdynamicbody=""
                      value={p.dynamicName}
                    >
                      {report.value.label}
                      {p.dynamicName}
                      {" · 本命"}
                      {p.natal.name}
                    </option>
                  )}
                </For>
              </select>
            </label>
            <Show when={selected.value}>
              <h5 data-s-ziweifeixingdynamicbody="">
                {report.value.label}
                {selected.value.dynamicName}
                {" · 本命"}
                {selected.value.natal.name}
                {"（"}
                {selected.value.natal.ganzhi}
                {"）"}
              </h5>
            </Show>
            <For each={selected.value?.flights || []}>
              {(f) => (
                <article data-s-ziweifeixingdynamicbody="">
                  <h5 data-s-ziweifeixingdynamicbody="">
                    {f.edge.star}
                    {"化"}
                    {f.edge.kind}
                    {" · "}
                    {f.reading.groupLabel}
                  </h5>
                  <p data-s-ziweifeixingdynamicbody="">
                    {route(f.edge)}
                    {"；动态对应"}
                    {report.value.label}
                    {f.dynamicFrom}
                    {" → "}
                    {report.value.label}
                    {f.dynamicTo}
                    {"。"}
                  </p>
                  <p data-s-ziweifeixingdynamicbody="">{f.reading.text}</p>
                  <details data-s-ziweifeixingdynamicbody="">
                    <summary data-s-ziweifeixingdynamicbody="">
                      {"这条关系核对了哪些条件"}
                    </summary>
                    <p data-s-ziweifeixingdynamicbody="">
                      {"本命来路"}
                      {f.reading.natalFrom}
                      {"、本命落点"}
                      {f.reading.natalTo}
                      {"；采用"}
                      {finance.value ? "财务方向与例外" : "通用位置"}
                      {"范围。"}
                    </p>
                    <For each={f.reading.relatedEdges}>
                      {(e) => (
                        <p data-s-ziweifeixingdynamicbody="">
                          {"生年参考："}
                          {route(e)}
                          {"。"}
                          {f.reading.birthLuStatus === "present"
                            ? "本命交友坐此生年禄，触发但书。"
                            : "本次生年禄未坐交友；不以命禄或其他宫干禄代替。"}
                        </p>
                      )}
                    </For>
                    <Show when={f.reading.birthLuStatus === "held"}>
                      <p data-s-ziweifeixingdynamicbody="">
                        {"生年资料不足，此处保持待核，不当作例外不存在。"}
                      </p>
                    </Show>
                    <p data-s-ziweifeixingdynamicbody="">
                      {f.reading.qualification}
                    </p>
                  </details>
                </article>
              )}
            </For>
          </Group>
        </Show>
        <p data-s-ziweifeixingdynamicbody="" class="zfb-note">
          {report.value.boundary}
        </p>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingdynamicbody="" class="zfb-note">
              {"依据："}
              <a
                data-s-ziweifeixingdynamicbody=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
              {" · "}
              {s.locator}
              {"。"}
              {s.identity}
            </p>
          )}
        </For>
      </details>
    </>
  );
}
