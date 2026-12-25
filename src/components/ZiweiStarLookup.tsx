import { selectValue, cell, derived, observe, makeEmitter } from "../state";
import { sx } from "./ZiweiStarLookup.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  filterZiweiStarLookup,
  ZIWEI_STAR_LOOKUP_CATEGORIES,
} from "../ziweiStarLookup.js";
import "./ZiweiStarLookup.css";
export default function ZiweiStarLookup(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const query = cell(""),
    kind = cell("all");
  const matches = derived(() =>
    filterZiweiStarLookup(props.model, query.value, kind.value),
  );
  observe(
    () => props.model,
    () => {
      query.value = "";
      kind.value = "all";
    },
    {
      flush: "sync",
    },
  );
  observe([query, kind, () => props.model], () => emit("clear-reading"), {
    flush: "sync",
  });
  function readStar(row, event) {
    if (!matches.value.includes(row) || row.status !== "ready") return;
    emit("read-star", {
      row,
      returnElement: event?.currentTarget || null,
    });
  }

  return (
    <>
      <details
        data-s-ziweistarlookup=""
        aria-label="查星与本命原位定位"
        class={"zsl " + sx.zsl}
      >
        <summary data-s-ziweistarlookup="">{"查星：回到本命原位"}</summary>
        <p data-s-ziweistarlookup="">
          {
            "按当前候选的本命星曜与十二神清单查找；同名记录按类别和宫位分别列出。"
          }
        </p>
        <p data-s-ziweistarlookup="">
          {"支持软件名录中的简繁星名和部分字查找，结果保留本次清单原名。"}
        </p>
        <div data-s-ziweistarlookup="" class={"zsl-controls " + sx.zslControls}>
          <label data-s-ziweistarlookup="">
            {"输入星名"}
            <input
              data-s-ziweistarlookup=""
              value={query.value}
              type="search"
              maxlength="32"
              autocomplete="off"
              placeholder="如紫微，或输入部分星名"
              onInput={($event) => {
                query.value = $event.currentTarget.value;
              }}
            />
          </label>
          <label data-s-ziweistarlookup="">
            {"清单类别"}
            <select
              data-s-ziweistarlookup=""
              ref={selectValue(() => kind.value)}
              onChange={($event) => {
                kind.value = $event.currentTarget.value;
              }}
            >
              <option data-s-ziweistarlookup="" value="all">
                {"全部类别"}
              </option>
              <For each={ZIWEI_STAR_LOOKUP_CATEGORIES}>
                {(category) => (
                  <option data-s-ziweistarlookup="" value={category.id}>
                    {category.label}
                  </option>
                )}
              </For>
            </select>
          </label>
          <Show when={query.value}>
            <button
              data-s-ziweistarlookup=""
              type="button"
              onClick={() => {
                query.value = "";
              }}
            >
              {"清空查找"}
            </button>
          </Show>
        </div>
        <Show
          when={!query.value.trim()}
          fallback={
            <p data-s-ziweistarlookup="" role="status">
              {"找到 "}
              {matches.value.length}
              {" 条匹配记录。"}
              <Show when={!matches.value.length}>
                <Group>{"可换用部分星名，或选择全部类别。"}</Group>
              </Show>
            </p>
          }
        >
          <p data-s-ziweistarlookup="">
            {
              "输入星名后，可定位所在宫位，或直接展开该星的本命条目；看完可返回原查找结果。"
            }
          </p>
        </Show>
        <Show when={matches.value.some((r) => r.listType === "cycle")}>
          <p data-s-ziweistarlookup="">
            {"十二神记录按当前软件清单列位，名称与各家条文的对应另核。"}
          </p>
        </Show>
        <Show when={matches.value.length}>
          <ul data-s-ziweistarlookup="">
            <For each={matches.value}>
              {(r) => (
                <li data-s-ziweistarlookup="">
                  <strong data-s-ziweistarlookup="">{r.name}</strong>
                  <p data-s-ziweistarlookup="">
                    {r.kindLabel}
                    {r.listType === "cycle" ? "（软件清单）" : ""}
                    {" · 本命清单："}
                    {r.palace}
                    {"（"}
                    {r.ganzhi || r.branch}
                    {"）"}
                    <Show when={r.brightness}>
                      <Group>
                        {" · "}
                        {r.brightness}
                      </Group>
                    </Show>
                    <Show when={r.mutagen}>
                      <Group>
                        {" · 生年化"}
                        {r.mutagen}
                      </Group>
                    </Show>
                  </p>
                  <Show when={r.sameNameCount > 1}>
                    <p data-s-ziweistarlookup="">
                      {"本次清单有 "}
                      {r.sameNameCount}
                      {" 条同名记录，逐处核对。"}
                    </p>
                  </Show>
                  <Show when={r.reason}>
                    <p data-s-ziweistarlookup="">
                      {"待核："}
                      {r.reason}
                    </p>
                  </Show>
                  <button
                    data-s-ziweistarlookup=""
                    type="button"
                    disabled={r.status !== "ready"}
                    onClick={() => {
                      emit("select-star", r);
                    }}
                  >
                    {"定位到本命"}
                    {r.palace}
                    <Show when={r.listType === "cycle"}>
                      <Group>
                        {"的"}
                        {r.kindLabel}
                        {"栏目"}
                      </Group>
                    </Show>
                  </button>
                  <button
                    data-s-ziweistarlookup=""
                    type="button"
                    disabled={r.status !== "ready"}
                    onClick={($event) => {
                      readStar(r, $event);
                    }}
                  >
                    {"查看"}
                    {r.name}
                    {"的本命条目"}
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <Show when={props.model?.issues?.length}>
          <details data-s-ziweistarlookup="">
            <summary data-s-ziweistarlookup="">{"清单待核项"}</summary>
            <For each={props.model.issues}>
              {(issue) => <p data-s-ziweistarlookup="">{issue}</p>}
            </For>
            <p data-s-ziweistarlookup="">
              {"当前匹配结果只来自已提供的清单。"}
            </p>
          </details>
        </Show>
      </details>
    </>
  );
}
