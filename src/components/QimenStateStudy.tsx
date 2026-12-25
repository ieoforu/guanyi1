import { selectValue, cell, derived, observe, classes } from "../state";
import { sx } from "./QimenStateStudy.stylex";
import { For, Show, merge } from "solid-js";

import "./QimenStateStudy.css";
export default function QimenStateStudy(incoming: any = {}) {
  const props = merge({ roles: (() => [])() }, incoming);
  const selected = cell(1);
  observe(
    () => props.states,
    () => {
      selected.value =
        props.roles[0]?.palace || props.states?.palaces[0]?.number || 1;
    },
    {
      immediate: true,
    },
  );
  const current = derived(() =>
    props.states?.palaces.find((p) => p.number === Number(selected.value)),
  );
  const roleNames = (n) =>
    props.roles
      .filter((r) => r.palace === n)
      .map((r) => r.label)
      .join("、");

  return (
    <>
      <Show when={props.states && current.value}>
        <details data-s-qimenstatestudy="" class={"qm-states " + sx.qmStates}>
          <summary data-s-qimenstatestudy="">{"月令、星门与天干状态"}</summary>
          <p data-s-qimenstatestudy="">
            {props.states.monthGz}
            {"月 · 月支"}
            {props.states.monthBranch}
            {"属"}
            {props.states.monthElement}
            {"。"}
            {props.states.basis}
          </p>
          <For each={props.states.identities || []}>
            {(i) => (
              <article
                data-s-qimenstatestudy=""
                class="qm-state-stem qm-identity"
              >
                <h5 data-s-qimenstatestudy="">
                  {i.roleLabel}
                  {" · 真实干与定位仪"}
                </h5>
                <p data-s-qimenstatestudy="">
                  {i.palaceName}
                  {"宫 · "}
                  {i.note}
                </p>
                <div
                  data-s-qimenstatestudy=""
                  class={"qm-state-grid " + sx.qmStateGrid}
                >
                  <For
                    each={[
                      ["真实天干", i.real],
                      ["定位仪", i.position],
                    ]}
                  >
                    {([label, s]) => (
                      <article data-s-qimenstatestudy="">
                        <b data-s-qimenstatestudy="">
                          {label} {s.stem}
                          {" · "}
                          {s.element}
                        </b>
                        <p data-s-qimenstatestudy="">
                          {"五行月令"}
                          {s.monthState}
                          {"；月支"}
                          {i.monthBranch}
                          {"十二状态"}
                          {s.monthLife}
                          {"。"}
                        </p>
                        <p data-s-qimenstatestudy="">
                          {"落宫"}
                          {s.branchStates
                            .map((x) => x.branch + "：" + x.state)
                            .join("、")}
                          {"。"}
                        </p>
                      </article>
                    )}
                  </For>
                </div>
                <small data-s-qimenstatestudy="">
                  {i.sourceIds.join(" / ")}
                  <Show when={i.sourceIds.includes("SQ-JIA-EXAMPLES")}>
                    <span data-s-qimenstatestudy="">
                      {" · 甲日原例见主本244—246页"}
                    </span>
                  </Show>
                </small>
              </article>
            )}
          </For>
          <label data-s-qimenstatestudy="">
            {"选择宫位查看"}
            <select
              data-s-qimenstatestudy=""
              ref={selectValue(() => selected.value)}
              onChange={($event) => {
                selected.value = $event.currentTarget.value;
              }}
            >
              <For each={props.states.palaces}>
                {(p) => (
                  <option data-s-qimenstatestudy="" value={p.number}>
                    {p.name}
                    {"宫"}
                    {roleNames(p.number) ? " · " + roleNames(p.number) : ""}
                  </option>
                )}
              </For>
            </select>
          </label>
          <h4 data-s-qimenstatestudy="">
            {current.value.name}
            {"宫 · "}
            {current.value.element}
            <small data-s-qimenstatestudy="">
              {"本宫五行季态："}
              {current.value.elementMonthState}
              {" · 含支"}
              {current.value.branches}
            </small>
          </h4>
          <div
            data-s-qimenstatestudy=""
            class={"qm-state-grid " + sx.qmStateGrid}
          >
            <article data-s-qimenstatestudy="">
              <h5 data-s-qimenstatestudy="">{"天盘星"}</h5>
              <For
                each={[current.value.star, current.value.companion].filter(
                  Boolean,
                )}
              >
                {(star) => (
                  <div data-s-qimenstatestudy="">
                    <b data-s-qimenstatestudy="">
                      {star.name}
                      {" · "}
                      {star.element}
                    </b>
                    <dl
                      data-s-qimenstatestudy=""
                      class={classes({
                        "qm-star-three": star.elementMonthState,
                      })}
                    >
                      <div data-s-qimenstatestudy="">
                        <dt data-s-qimenstatestudy="">{"九星月令"}</dt>
                        <dd data-s-qimenstatestudy="">{star.monthState}</dd>
                      </div>
                      <div data-s-qimenstatestudy="">
                        <dt data-s-qimenstatestudy="">{"九星落宫"}</dt>
                        <dd data-s-qimenstatestudy="">{star.palaceState}</dd>
                      </div>
                      <Show when={star.elementMonthState}>
                        <div data-s-qimenstatestudy="">
                          <dt data-s-qimenstatestudy="">{"星五行季态"}</dt>
                          <dd data-s-qimenstatestudy="">
                            {star.elementMonthState}
                          </dd>
                        </div>
                      </Show>
                    </dl>
                  </div>
                )}
              </For>
              <small data-s-qimenstatestudy="">
                {"SQ-STAR · 主本106—107、146页"}
                <Show when={current.value.star.elementMonthState}>
                  <span data-s-qimenstatestudy="">
                    {"；星五行季态另列，原例见246页，不替换九星专用表。"}
                  </span>
                </Show>
              </small>
            </article>
            <article data-s-qimenstatestudy="">
              <h5 data-s-qimenstatestudy="">{"八门"}</h5>
              <b data-s-qimenstatestudy="">
                {current.value.door.name}
                {" · "}
                {current.value.door.element}
              </b>
              <dl data-s-qimenstatestudy="">
                <div data-s-qimenstatestudy="">
                  <dt data-s-qimenstatestudy="">{"五行季态"}</dt>
                  <dd data-s-qimenstatestudy="">
                    {current.value.door.elementMonthState}
                  </dd>
                </div>
                <div data-s-qimenstatestudy="">
                  <dt data-s-qimenstatestudy="">{"本节季态"}</dt>
                  <dd data-s-qimenstatestudy="">
                    {current.value.door.publishedSeasonState || "未列齐"}
                  </dd>
                </div>
              </dl>
              <p data-s-qimenstatestudy="">
                {current.value.door.relation.text}
                {"；本位月"}
                {current.value.door.nativeMonths.join("、")}
                {"，"}
                {current.value.door.nativeMonthMatched
                  ? "本月匹配"
                  : "本月未匹配"}
                {"。"}
              </p>
              <p data-s-qimenstatestudy="">{current.value.door.note}</p>
              <small data-s-qimenstatestudy="">
                {"SQ-DOOR · 主本101—104页"}
              </small>
            </article>
          </div>
          <h5 data-s-qimenstatestudy="">{"盘面天干 · 逐支十二状态"}</h5>
          <For each={current.value.stems}>
            {(s) => (
              <article data-s-qimenstatestudy="" class="qm-state-stem">
                <b data-s-qimenstatestudy="">
                  {s.stem}
                  {" · "}
                  {s.hosted ? "随禽寄干" : "天盘主干"}
                </b>
                <p data-s-qimenstatestudy="">
                  {"月支"}
                  {s.monthBranch}
                  {"："}
                  {s.monthLife}
                  {"；落宫"}
                  {s.branchStates
                    .map((x) => x.branch + "：" + x.state)
                    .join("、")}
                  {"。"}
                </p>
              </article>
            )}
          </For>
          <p data-s-qimenstatestudy="" class="qm-state-foot">
            {props.states.boundary}
          </p>
          <small data-s-qimenstatestudy="">
            {
              "SQ-STEM · 主本96—97页；KW-LIFE · 配套正文40—48页。来源版本与图文差异见下方登记。"
            }
          </small>
        </details>
      </Show>
    </>
  );
}
