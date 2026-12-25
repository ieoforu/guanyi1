import type { Timing } from "./qimenReportTypes";
import { sx } from "./QimenInstrumentTiming.stylex";
import { For, Show } from "solid-js";

import "./QimenInstrumentTiming.css";

export default function QimenInstrumentTiming(props: {
  instrumentTiming?: Timing["instrumentTiming"];
}) {
  return (
    <>
      <Show when={props.instrumentTiming}>
        <details
          data-s-qimeninstrumenttiming=""
          class={["qm-instrument-timing", sx.qmInstrumentTiming]}
        >
          <summary data-s-qimeninstrumenttiming="">
            {"天盘六仪冲合 · 后续取法的条件"}
          </summary>
          <h4 data-s-qimeninstrumenttiming="">
            {"先后前提"}
            {props.instrumentTiming.prerequisite.met === true
              ? "已通过"
              : props.instrumentTiming.prerequisite.met === false
                ? "未通过"
                : "待核"}
          </h4>
          <p data-s-qimeninstrumenttiming="">
            {props.instrumentTiming.prerequisite.reason}
          </p>
          <p data-s-qimeninstrumenttiming="">
            {
              "下列只列各仪位置与条件候选，尚未选择本题对象、时间单位或实际日期。"
            }
          </p>
          <For each={props.instrumentTiming.objects}>
            {(o) => (
              <article data-s-qimeninstrumenttiming="">
                <h4 data-s-qimeninstrumenttiming="">
                  {o.xun}
                  {" · "}
                  {o.instrument}
                  {o.hosted ? "（随禽寄干）" : ""}
                </h4>
                <p data-s-qimeninstrumenttiming="">{o.fact}</p>
                <p data-s-qimeninstrumenttiming="">{o.identityNote}</p>
                <For each={o.checks.filter((c) => c.met)}>
                  {(c) => (
                    <p data-s-qimeninstrumenttiming="">
                      {"本仪"}
                      {o.branch}
                      {"与"}
                      {c.relatedBranches.join("、")}
                      {c.kind === "clash" ? "相冲" : "六合"}
                      {"，按"}
                      {c.label}
                      {"，条件候选为"}
                      {c.candidates.join("、")}
                      {"；尚未用于本题。"}
                    </p>
                  )}
                </For>
                <p data-s-qimeninstrumenttiming="">{o.starDoor.reason}</p>
              </article>
            )}
          </For>
          <p data-s-qimeninstrumenttiming="">
            {props.instrumentTiming.adoption}
          </p>
          <p data-s-qimeninstrumenttiming="">
            {props.instrumentTiming.boundary}
          </p>
          <small data-s-qimeninstrumenttiming="">
            {props.instrumentTiming.version}
            {" · "}
            {props.instrumentTiming.source.id}
            {" · 正文"}
            {props.instrumentTiming.source.printedPages.join("、")}
            {"页 / PDF"}
            {props.instrumentTiming.source.pdfPages.join("、")}
            {"页"}
          </small>
        </details>
      </Show>
    </>
  );
}
