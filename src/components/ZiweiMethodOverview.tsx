import { sx } from "./ZiweiMethodOverview.stylex";
import { For, Show, merge } from "solid-js";
import { derived, makeEmitter } from "../state";

import "./ZiweiMethodOverview.css";
export default function ZiweiMethodOverview(incoming: any = {}) {
  const props = merge(
    { methods: (() => [])(), reviews: (() => [])() },
    incoming,
  );
  const emit = makeEmitter(props);
  const statusLabel = (status) =>
    ({
      "not-covered": "本题尚未接入",
      partial: "部分条件待核",
      "shared-only": "仅通用关系可核对",
      "limited-ready": "有限条件可核对",
    })[status] || "视图状态待核";
  const rows = derived(() =>
    props.methods.map((method) => {
      const reviews = props.reviews.filter((r) =>
        (method.findingIds || []).includes(r.findingId),
      );
      return {
        id: method.id,
        title: method.title,
        status: statusLabel(method.status),
        coverage: ![
          "not-covered",
          "partial",
          "shared-only",
          "limited-ready",
        ].includes(method.status)
          ? "当前条目覆盖范围待核。"
          : method.status === "not-covered"
            ? "本主题尚无本视图条目。"
            : method.onlyCommon
              ? method.sourceFindingIds?.length
                ? "目前仅通用位置关系；本主题专属组合取舍与事件规则待核。"
                : "目前仅观易衔接整理，尚无本资料独立条目。"
              : "本主题已接入有限条目，完整取舍与事件规则仍须另核。",
        flags: [
          ...(reviews.some((r) => r.referenceState === "held")
            ? ["部分引用或事实待核"]
            : []),
          ...(reviews.some((r) => r.premiseState === "held")
            ? ["必要前提仍待核"]
            : []),
          ...(reviews.some((r) => r.readingStatus === "not-started")
            ? ["尚未进入的层次另列"]
            : []),
        ],
        limitation:
          method.limitations?.[0] || "当前覆盖范围与限制须在视图内逐项核对。",
      };
    }),
  );

  return (
    <>
      <Show when={rows.value.length}>
        <nav
          data-s-ziweimethodoverview=""
          aria-label="本题资料覆盖"
          class={"zmo " + sx.zmo}
        >
          <h4 data-s-ziweimethodoverview="">{"本题资料覆盖"}</h4>
          <p data-s-ziweimethodoverview="" class="zmo-note">
            {
              "各视图分别核对当前候选与浏览日期；可核对已列条件，不表示作者体系或事件规则已齐备。实际文件与章节在各视图内分别列出。"
            }
          </p>
          <ul data-s-ziweimethodoverview="">
            <For each={rows.value}>
              {(row) => (
                <li
                  data-s-ziweimethodoverview=""
                  aria-label={row.title + "的覆盖范围"}
                >
                  <h5 data-s-ziweimethodoverview="">{row.title}</h5>
                  <p data-s-ziweimethodoverview="" class="zmo-status">
                    {"视图状态："}
                    {row.status}
                  </p>
                  <p data-s-ziweimethodoverview="">{row.coverage}</p>
                  <For each={row.flags}>
                    {(flag) => (
                      <p data-s-ziweimethodoverview="" class="zmo-flag">
                        {flag}
                      </p>
                    )}
                  </For>
                  <p data-s-ziweimethodoverview="" class="zmo-note">
                    {row.limitation}
                  </p>
                  <button
                    data-s-ziweimethodoverview=""
                    type="button"
                    data-method-id={row.id}
                    aria-label={"查看" + row.title + "的阅读与限制"}
                    onClick={($event) => {
                      emit("locate-method", {
                        id: row.id,
                        returnElement: $event.currentTarget,
                      });
                    }}
                  >
                    {"查看本视图的阅读与限制"}
                  </button>
                </li>
              )}
            </For>
          </ul>
          <p data-s-ziweimethodoverview="" class="zmo-note">
            {
              "逐条引用和必要前提在阅读中分别核对；软件年月层次与文献规则各自保留。"
            }
          </p>
        </nav>
      </Show>
    </>
  );
}
