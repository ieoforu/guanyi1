import type { Timing } from "./qimenReportTypes";
import { sx } from "./QimenTimingStudy.stylex";
import { For, Show } from "solid-js";

import QimenTimingScale from "./QimenTimingScale.tsx";
import QimenRoleVoidTiming from "./QimenRoleVoidTiming.tsx";
import QimenInstrumentTiming from "./QimenInstrumentTiming.tsx";
import QimenStarDoorTiming from "./QimenStarDoorTiming.tsx";
import "./QimenTimingStudy.css";

export default function QimenTimingStudy(props: { timing?: Timing }) {
  return (
    <>
      <Show when={props.timing?.version}>
        <details
          data-s-qimentimingstudy=""
          class={["qm-timing-study", sx.qmTimingStudy]}
        >
          <summary data-s-qimentimingstudy="">{"应期取法，核到哪一步"}</summary>
          <p data-s-qimentimingstudy="">{props.timing.conditionalSummary}</p>
          <small data-s-qimentimingstudy="">
            {props.timing.version}
            {" · SQ-TIMING · 主本147—148页"}
          </small>
          <Show when={props.timing.methodScope}>
            <section data-s-qimentimingstudy="" aria-label="应期方法范围">
              <h4 data-s-qimentimingstudy="">
                {props.timing.methodScope.title}
              </h4>
              <p data-s-qimentimingstudy="">
                {props.timing.methodScope.summary}
              </p>
              <For each={props.timing.methodScope.classes}>
                {(c) => (
                  <article data-s-qimentimingstudy="">
                    <h4 data-s-qimentimingstudy="">{c.title}</h4>
                    <p data-s-qimentimingstudy="">{c.prerequisite}</p>
                    <p data-s-qimentimingstudy="">{c.approach}</p>
                  </article>
                )}
              </For>
              <p data-s-qimentimingstudy="">
                {props.timing.methodScope.comparison}
              </p>
              <p data-s-qimentimingstudy="">
                {props.timing.methodScope.editionNote}
              </p>
              <For each={props.timing.methodScope.sourceRefs}>
                {(r) => (
                  <small data-s-qimentimingstudy="">
                    {r.sourceId}
                    {" · 正文"}
                    {r.printedPages.join("、")}
                    {"页 / PDF"}
                    {r.pdfPages.join("、")}
                    {"页"}
                  </small>
                )}
              </For>
              <p data-s-qimentimingstudy="">
                {props.timing.methodScope.boundary}
              </p>
            </section>
          </Show>
          <QimenTimingScale scale={props.timing.scale} />
          <QimenRoleVoidTiming roleVoid={props.timing.roleVoid} />
          <h4 data-s-qimentimingstudy="">{"主本转述法内部：先核本旬值符"}</h4>
          <p data-s-qimentimingstudy="">
            {props.timing.chief.xun}
            {"遁"}
            {props.timing.chief.instrument}
            {"，所带支"}
            {props.timing.chief.branch}
            {"；现落"}
            {props.timing.chief.palaceName}
            {"宫，含"}
            {props.timing.chief.branches.join("、")}
            {"。"}
          </p>
          <For each={props.timing.checks}>
            {(c) => (
              <article data-s-qimentimingstudy="">
                <h4 data-s-qimentimingstudy="">
                  {c.name}
                  {" · "}
                  {c.met ? "条件触发" : "未触发"}
                </h4>
                <p data-s-qimentimingstudy="">{c.fact}</p>
                <Show when={c.met}>
                  <p data-s-qimentimingstudy="">
                    {"若选用此法，条件候选支为"}
                    {c.candidates.join("、")}
                    {"；当前未选作本题应期。"}
                  </p>
                </Show>
              </article>
            )}
          </For>
          <QimenInstrumentTiming
            instrumentTiming={props.timing.instrumentTiming}
          />
          <QimenStarDoorTiming starDoor={props.timing.starDoorTiming} />
          <h4 data-s-qimentimingstudy="">{"仍须通过的步骤"}</h4>
          <ol data-s-qimentimingstudy="">
            <For each={props.timing.order}>
              {(x) => <li data-s-qimentimingstudy="">{x}</li>}
            </For>
          </ol>
          <For each={props.timing.gates}>
            {(g) => (
              <article data-s-qimentimingstudy="">
                <small data-s-qimentimingstudy="">{g.status}</small>
                <p data-s-qimentimingstudy="">{g.reason}</p>
              </article>
            )}
          </For>
          <details
            data-s-qimentimingstudy=""
            class={["qm-timing-deferred", sx.qmTimingDeferred]}
          >
            <summary data-s-qimentimingstudy="">{"其他方法的采用边界"}</summary>
            <For each={props.timing.deferred}>
              {(m) => (
                <article data-s-qimentimingstudy="">
                  <h4 data-s-qimentimingstudy="">{m.name}</h4>
                  <p data-s-qimentimingstudy="">{m.reason}</p>
                </article>
              )}
            </For>
          </details>
          <p data-s-qimentimingstudy="" class="qm-timing-foot">
            {props.timing.boundary}
          </p>
        </details>
      </Show>
    </>
  );
}
