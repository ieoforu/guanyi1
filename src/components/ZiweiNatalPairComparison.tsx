import {
  selectValue,
  cell,
  derived,
  observe,
  onCleanup,
  makeEmitter,
  nodeRef,
} from "../state";
import { sx } from "./ZiweiNatalPairComparison.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";

import { ziweiNatalCandidateOption } from "../ziweiNatalPairComparison.js";
import {
  createZiweiNatalPairNavigation,
  canOpenZiweiNatalPairSide,
} from "../ziweiNatalPairNavigation.js";
import "./ZiweiNatalPairComparison.css";
export default function ZiweiNatalPairComparison(incoming: any = {}) {
  const props = merge({ allowOpen: false }, incoming);
  const emit = makeEmitter(props);
  const expanded = cell(false),
    leftId = cell(""),
    rightId = cell(""),
    alignment = cell("branch"),
    state = cell("all"),
    panel = cell(null);
  observe(
    () => props.packet,
    () => {
      expanded.value = false;
      leftId.value = props.packet?.candidates?.[0]?.id || "";
      rightId.value = props.packet?.candidates?.[1]?.id || "";
      alignment.value = "branch";
      state.value = "all";
    },
    {
      immediate: true,
      flush: "sync",
    },
  );
  observe(
    [leftId, rightId, alignment],
    () => {
      state.value = "all";
    },
    {
      flush: "sync",
    },
  );
  const request = derived(() =>
    expanded.value
      ? createZiweiNatalPairNavigation(
          props.packet,
          leftId.value,
          rightId.value,
          alignment.value,
        )
      : null,
  );
  const review = derived(() => request.value?.review || null);
  const rows = derived(() =>
    (review.value?.rows || []).filter(
      (r) =>
        state.value === "all" ||
        (state.value === "changed" && r.hasDifferences) ||
        (state.value === "pending" && r.status === "held") ||
        (state.value === "same" && r.status === "same"),
    ),
  );
  function toggle(event) {
    if (event.target === panel.value) expanded.value = event.target.open;
  }
  observe(
    () => [
      props.packet,
      props.allowOpen,
      leftId.value,
      rightId.value,
      alignment.value,
      state.value,
      expanded.value,
    ],
    () => emit("clear-return"),
    {
      flush: "sync",
    },
  );
  onCleanup(() => emit("clear-return"));
  function openPalace(row, index, event) {
    if (
      !props.allowOpen ||
      !rows.value.includes(row) ||
      !canOpenZiweiNatalPairSide(request.value, index)
    )
      return;
    emit("open-palace", {
      request: request.value,
      row,
      index,
      returnElement: event?.currentTarget?.closest?.(".znp-branch") || null,
    });
  }
  const caption = (r) =>
    r.status === "held"
      ? r.hasDifferences
        ? "部分待核，已核项目有差异"
        : "有待核项目"
      : r.hasDifferences
        ? "所列项目有差异"
        : "所列项目相同";
  const changeCaption = (change) =>
    change.kind === "left-only"
      ? "仅" + review.value.sides[0].context.label + "列有"
      : change.kind === "right-only"
        ? "仅" + review.value.sides[1].context.label + "列有"
        : "两侧列有，" +
          change.changedFields.map((f) => f.name).join("、") +
          "不同";

  return (
    <>
      <details
        data-s-ziweinatalpaircomparison=""
        ref={nodeRef(panel)}
        open={expanded.value}
        aria-label="两份候选本命逐宫复查"
        class={"znp " + sx.znp}
        onToggle={toggle}
      >
        <summary data-s-ziweinatalpaircomparison="">
          {"两份候选，本命逐宫并看"}
        </summary>
        <Show when={expanded.value}>
          <Group>
            <p data-s-ziweinatalpaircomparison="">
              {
                "选两份出生候选，比较各自的本命清单。候选序号沿本次排盘顺序；主盘继续沿上方所选候选显示。"
              }
            </p>
            <label
              data-s-ziweinatalpaircomparison=""
              class={"znp-filter " + sx.znpFilter}
            >
              {"逐宫对齐方式"}
              <select
                data-s-ziweinatalpaircomparison=""
                ref={selectValue(() => alignment.value)}
                onChange={($event) => {
                  alignment.value = $event.currentTarget.value;
                }}
              >
                <option data-s-ziweinatalpaircomparison="" value="branch">
                  {"同一地支位置"}
                </option>
                <option data-s-ziweinatalpaircomparison="" value="palace">
                  {"同一本命宫名"}
                </option>
              </select>
            </label>
            <p data-s-ziweinatalpaircomparison="" class="znp-note">
              {alignment.value === "palace"
                ? "按本命宫名对齐，各侧分别取该宫的实际地支；两侧位置可以不同。"
                : "按同一地支对齐，核对该物理位置在两候选中的宫名与星曜变化。"}
            </p>
            <Show when={props.allowOpen}>
              <p data-s-ziweinatalpaircomparison="">
                {"展开条目后，可把本侧已核的本命宫位打开到主盘，继续查看细读。"}
              </p>
            </Show>
            <div data-s-ziweinatalpaircomparison="" class="znp-selects">
              <label data-s-ziweinatalpaircomparison="">
                {"左侧候选"}
                <select
                  data-s-ziweinatalpaircomparison=""
                  ref={selectValue(() => leftId.value)}
                  onChange={($event) => {
                    leftId.value = $event.currentTarget.value;
                  }}
                >
                  <For each={props.packet?.candidates || []}>
                    {(c, i) => (
                      <option
                        data-s-ziweinatalpaircomparison=""
                        value={c.id}
                        disabled={c.id === rightId.value}
                      >
                        {ziweiNatalCandidateOption(
                          c,
                          i(),
                          props.packet.splitMinute,
                        )}
                      </option>
                    )}
                  </For>
                </select>
              </label>
              <label data-s-ziweinatalpaircomparison="">
                {"右侧候选"}
                <select
                  data-s-ziweinatalpaircomparison=""
                  ref={selectValue(() => rightId.value)}
                  onChange={($event) => {
                    rightId.value = $event.currentTarget.value;
                  }}
                >
                  <For each={props.packet?.candidates || []}>
                    {(c, i) => (
                      <option
                        data-s-ziweinatalpaircomparison=""
                        value={c.id}
                        disabled={c.id === leftId.value}
                      >
                        {ziweiNatalCandidateOption(
                          c,
                          i(),
                          props.packet.splitMinute,
                        )}
                      </option>
                    )}
                  </For>
                </select>
              </label>
            </div>
            <Show
              when={review.value?.status === "held"}
              fallback={
                <Show when={review.value}>
                  <Group>
                    <div data-s-ziweinatalpaircomparison="" class="znp-sides">
                      <For each={review.value.sides}>
                        {(side, i) => (
                          <article
                            data-s-ziweinatalpaircomparison=""
                            aria-label={(i() ? "右" : "左") + "侧候选采用资料"}
                          >
                            <h4 data-s-ziweinatalpaircomparison="">
                              {i() ? "右" : "左"}
                              {"侧 · "}
                              {side.context.label}
                            </h4>
                            <p data-s-ziweinatalpaircomparison="">
                              {side.context.basis}
                              {" · "}
                              {side.context.hour}
                              {" · "}
                              {side.context.policy}
                            </p>
                            <dl data-s-ziweinatalpaircomparison="">
                              <div data-s-ziweinatalpaircomparison="">
                                <dt data-s-ziweinatalpaircomparison="">
                                  {"原钟表记录"}
                                </dt>
                                <dd data-s-ziweinatalpaircomparison="">
                                  {side.context.recordRange}
                                  {" · "}
                                  {side.context.offset}
                                </dd>
                              </div>
                              <div data-s-ziweinatalpaircomparison="">
                                <dt data-s-ziweinatalpaircomparison="">
                                  {"本盘采用时间"}
                                </dt>
                                <dd data-s-ziweinatalpaircomparison="">
                                  {side.context.calculationTime}
                                </dd>
                              </div>
                              <div data-s-ziweinatalpaircomparison="">
                                <dt data-s-ziweinatalpaircomparison="">
                                  {"本盘采用农历日"}
                                </dt>
                                <dd data-s-ziweinatalpaircomparison="">
                                  {side.lunarDate || "资料待核"}
                                </dd>
                              </div>
                            </dl>
                            <Show when={side.reason}>
                              <p data-s-ziweinatalpaircomparison="">
                                {"本侧前提待核："}
                                {side.reason}
                              </p>
                            </Show>
                            <details data-s-ziweinatalpaircomparison="">
                              <summary data-s-ziweinatalpaircomparison="">
                                {"核对本侧采用设置与四化表"}
                              </summary>
                              <dl data-s-ziweinatalpaircomparison="">
                                <For each={side.settings}>
                                  {(s) => (
                                    <div data-s-ziweinatalpaircomparison="">
                                      <dt data-s-ziweinatalpaircomparison="">
                                        {s.name}
                                      </dt>
                                      <dd data-s-ziweinatalpaircomparison="">
                                        {s.value}
                                      </dd>
                                    </div>
                                  )}
                                </For>
                              </dl>
                              <p data-s-ziweinatalpaircomparison="">
                                {
                                  "下列各干依次列禄、权、科、忌承化星；沿本侧实际采用表。"
                                }
                              </p>
                              <ul data-s-ziweinatalpaircomparison="">
                                <For each={side.table}>
                                  {(row) => (
                                    <li data-s-ziweinatalpaircomparison="">
                                      {row.stem}
                                      {"："}
                                      {row.text}
                                    </li>
                                  )}
                                </For>
                              </ul>
                            </details>
                          </article>
                        )}
                      </For>
                    </div>
                    <h4 data-s-ziweinatalpaircomparison="">
                      {"先核命身宫与命身主"}
                    </h4>
                    <dl
                      data-s-ziweinatalpaircomparison=""
                      class={"znp-summary " + sx.znpSummary}
                    >
                      <For each={review.value.summary}>
                        {(f) => (
                          <div data-s-ziweinatalpaircomparison="">
                            <dt data-s-ziweinatalpaircomparison="">
                              {f.name}
                              {" · "}
                              {caption(f)}
                            </dt>
                            <For each={f.values}>
                              {(v, i) => (
                                <dd data-s-ziweinatalpaircomparison="">
                                  {review.value.sides[i()].context.label}
                                  {"："}
                                  {v.text}
                                </dd>
                              )}
                            </For>
                          </div>
                        )}
                      </For>
                    </dl>
                    <p data-s-ziweinatalpaircomparison="">
                      {review.value.software}
                      {" · 逐宫列出12个"}
                      {alignment.value === "palace" ? "本命宫名" : "地支"}
                      {"。已核项目有差异 "}
                      {review.value.rows.filter((r) => r.hasDifferences).length}
                      {" 处；有待核项目 "}
                      {
                        review.value.rows.filter((r) => r.status === "held")
                          .length
                      }
                      {" 处，两者可同时存在。"}
                    </p>
                    <label
                      data-s-ziweinatalpaircomparison=""
                      class={"znp-filter " + sx.znpFilter}
                    >
                      {"逐宫显示"}
                      <select
                        data-s-ziweinatalpaircomparison=""
                        ref={selectValue(() => state.value)}
                        onChange={($event) => {
                          state.value = $event.currentTarget.value;
                        }}
                      >
                        <option data-s-ziweinatalpaircomparison="" value="all">
                          {"全部"}
                          {alignment.value === "palace" ? "宫名" : "地支"}
                        </option>
                        <option
                          data-s-ziweinatalpaircomparison=""
                          value="changed"
                        >
                          {"已核项目有差异"}
                        </option>
                        <option
                          data-s-ziweinatalpaircomparison=""
                          value="pending"
                        >
                          {"含待核项目"}
                        </option>
                        <option data-s-ziweinatalpaircomparison="" value="same">
                          {"所列项目相同"}
                        </option>
                      </select>
                    </label>
                    <Show when={!rows.value.length}>
                      <p data-s-ziweinatalpaircomparison="" role="status">
                        {"当前筛选下没有"}
                        {alignment.value === "palace" ? "宫名" : "地支"}
                        {"条目；可切换“全部"}
                        {alignment.value === "palace" ? "宫名" : "地支"}
                        {"”复查。"}
                      </p>
                    </Show>
                    <For each={rows.value}>
                      {(row) => (
                        <details
                          data-s-ziweinatalpaircomparison=""
                          aria-label={row.label + "的两候选本命复查"}
                          class="znp-branch"
                        >
                          <summary data-s-ziweinatalpaircomparison="">
                            {row.label}
                            {" · "}
                            {caption(row)}
                          </summary>
                          <Show when={alignment.value === "palace"}>
                            <div
                              data-s-ziweinatalpaircomparison=""
                              class="znp-values"
                            >
                              <For each={row.locations}>
                                {(loc, i) => (
                                  <p data-s-ziweinatalpaircomparison="">
                                    <b data-s-ziweinatalpaircomparison="">
                                      {review.value.sides[i()].context.label}
                                    </b>
                                    {loc.available
                                      ? loc.palaceName +
                                        "（" +
                                        loc.ganzhi +
                                        "）"
                                      : "本侧原位待核"}
                                  </p>
                                )}
                              </For>
                            </div>
                          </Show>
                          <Show when={props.allowOpen}>
                            <div
                              data-s-ziweinatalpaircomparison=""
                              class={"znp-actions " + sx.znpActions}
                            >
                              <For each={review.value.sides}>
                                {(side, i) => (
                                  <button
                                    data-s-ziweinatalpaircomparison=""
                                    type="button"
                                    disabled={
                                      !canOpenZiweiNatalPairSide(
                                        request.value,
                                        i(),
                                      )
                                    }
                                    onClick={($event) => {
                                      openPalace(row, i(), $event);
                                    }}
                                  >
                                    {side.context.label}
                                    {" · "}
                                    {row.label}
                                    {alignment.value === "palace" &&
                                    row.locations[i()]?.available
                                      ? "（" +
                                        row.locations[i()].branch +
                                        "宫）"
                                      : ""}
                                    {canOpenZiweiNatalPairSide(
                                      request.value,
                                      i(),
                                    )
                                      ? "：打开主盘细读"
                                      : "：本命资料待核"}
                                  </button>
                                )}
                              </For>
                            </div>
                          </Show>
                          <For each={row.facets}>
                            {(f) => (
                              <section data-s-ziweinatalpaircomparison="">
                                <h5 data-s-ziweinatalpaircomparison="">
                                  {f.name}
                                  {" · "}
                                  {caption(f)}
                                </h5>
                                <div
                                  data-s-ziweinatalpaircomparison=""
                                  class="znp-values"
                                >
                                  <For each={f.values}>
                                    {(v, i) => (
                                      <p data-s-ziweinatalpaircomparison="">
                                        <b data-s-ziweinatalpaircomparison="">
                                          {
                                            review.value.sides[i()].context
                                              .label
                                          }
                                        </b>
                                        {v.text}
                                      </p>
                                    )}
                                  </For>
                                </div>
                                <Show
                                  when={
                                    f.starChanges?.status === "ready" &&
                                    f.starChanges.rows.length
                                  }
                                  fallback={
                                    <Show
                                      when={f.starChanges?.status === "held"}
                                    >
                                      <p
                                        data-s-ziweinatalpaircomparison=""
                                        class="znp-note"
                                      >
                                        {
                                          "逐星差异暂不列出：两侧本项清单尚未齐备核实，不能把缺失资料当作未列星曜。"
                                        }
                                      </p>
                                    </Show>
                                  }
                                >
                                  <details
                                    data-s-ziweinatalpaircomparison=""
                                    aria-label={
                                      row.label + "的" + f.name + "变化明细"
                                    }
                                    class="znp-star-changes"
                                  >
                                    <summary data-s-ziweinatalpaircomparison="">
                                      {"逐星核对差异 · "}
                                      {f.starChanges.rows.length}
                                      {"项"}
                                    </summary>
                                    <p
                                      data-s-ziweinatalpaircomparison=""
                                      class="znp-note"
                                    >
                                      {
                                        "这里只比较上方两份已核清单。仅一侧列有表示当前对照宫位的清单不同，不表示星曜从全盘消失；庙旺、生年四化标记分别列出。"
                                      }
                                    </p>
                                    <ul data-s-ziweinatalpaircomparison="">
                                      <For each={f.starChanges.rows}>
                                        {(change) => (
                                          <li data-s-ziweinatalpaircomparison="">
                                            <h6 data-s-ziweinatalpaircomparison="">
                                              {change.name}
                                              {" · "}
                                              {changeCaption(change)}
                                            </h6>
                                            <div
                                              data-s-ziweinatalpaircomparison=""
                                              class="znp-values"
                                            >
                                              <For each={change.values}>
                                                {(v, i) => (
                                                  <p data-s-ziweinatalpaircomparison="">
                                                    <b data-s-ziweinatalpaircomparison="">
                                                      {
                                                        review.value.sides[i()]
                                                          .context.label
                                                      }
                                                    </b>
                                                    {v.text}
                                                    <Show
                                                      when={
                                                        change.kind ===
                                                        "markers"
                                                      }
                                                    >
                                                      <Group>
                                                        <For
                                                          each={
                                                            change.changedFields
                                                          }
                                                        >
                                                          {(field) => (
                                                            <span
                                                              data-s-ziweinatalpaircomparison=""
                                                              class={
                                                                "znp-marker " +
                                                                sx.znpMarker
                                                              }
                                                            >
                                                              {field.name}
                                                              {"："}
                                                              {v.markers[
                                                                field.key
                                                              ] ||
                                                                "本清单未标注"}
                                                            </span>
                                                          )}
                                                        </For>
                                                      </Group>
                                                    </Show>
                                                  </p>
                                                )}
                                              </For>
                                            </div>
                                          </li>
                                        )}
                                      </For>
                                    </ul>
                                  </details>
                                </Show>
                              </section>
                            )}
                          </For>
                        </details>
                      )}
                    </For>
                    <p data-s-ziweinatalpaircomparison="" class="znp-note">
                      {review.value.boundary}
                      {
                        "原钟表记录起止按本次候选采样范围展示，不表示逐秒核查。这里的来因标记与十二神名称只核固定软件清单。"
                      }
                    </p>
                  </Group>
                </Show>
              }
            >
              <p data-s-ziweinatalpaircomparison="" role="status">
                {review.value.reason}
              </p>
            </Show>
          </Group>
        </Show>
      </details>
    </>
  );
}
