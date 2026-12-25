import type { Timing } from "./qimenReportTypes";
import { sx } from "./QimenRoleVoidTiming.stylex";
import { For, Show } from "solid-js";

import "./QimenRoleVoidTiming.css";

export default function QimenRoleVoidTiming(props: {
  roleVoid?: Timing["roleVoid"];
}) {
  return (
    <>
      <Show when={props.roleVoid}>
        <details
          data-s-qimenrolevoidtiming=""
          class={["qm-role-void", sx.qmRoleVoid]}
        >
          <summary data-s-qimenrolevoidtiming="">
            {"分别核对各对象的旬空时间线索"}
          </summary>
          <p data-s-qimenrolevoidtiming="">{props.roleVoid.summary}</p>
          <For each={props.roleVoid.groups}>
            {(g) => (
              <article data-s-qimenrolevoidtiming="">
                <h4 data-s-qimenrolevoidtiming="">
                  {g.roleLabels.join("、")}
                  {" · "}
                  {g.palaceName}
                  {"宫"}
                </h4>
                <p data-s-qimenrolevoidtiming="">{g.fact}</p>
                <p data-s-qimenrolevoidtiming="">{g.note}</p>
                <For each={g.routes}>
                  {(r) => (
                    <p data-s-qimenrolevoidtiming="">
                      {r.label}
                      {"：条件候选支"}
                      {r.candidates.join("、")}
                      {"。尚未用于本题。"}
                    </p>
                  )}
                </For>
                <Show when={g.roleIds.length > 1}>
                  <small data-s-qimenrolevoidtiming="">
                    {"同宫角色共享同一位置事实，不作为多份独立依据。"}
                  </small>
                </Show>
              </article>
            )}
          </For>
          <p data-s-qimenrolevoidtiming="">{props.roleVoid.boundary}</p>
          <small data-s-qimenrolevoidtiming="">
            {props.roleVoid.source.id}
            {" · 正文"}
            {props.roleVoid.source.printedPages.join("、")}
            {"页 / PDF"}
            {props.roleVoid.source.pdfPages.join("、")}
            {"页"}
          </small>
        </details>
      </Show>
    </>
  );
}
