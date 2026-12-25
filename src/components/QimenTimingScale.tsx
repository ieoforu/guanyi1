import type { Timing } from "./qimenReportTypes";
import { sx } from "./QimenTimingScale.stylex";
import { For, Show } from "solid-js";

import "./QimenTimingScale.css";

export default function QimenTimingScale(props: { scale?: Timing["scale"] }) {
  return (
    <>
      <Show when={props.scale}>
        <section
          data-s-qimentimingscale=""
          aria-label="应期单位方向依据"
          class={["qm-timing-scale", sx.qmTimingScale]}
        >
          <h4 data-s-qimentimingscale="">{"远近快慢，只核到方向"}</h4>
          <p data-s-qimentimingscale="">{props.scale.summary}</p>
          <For each={props.scale.objects}>
            {(o) => (
              <article data-s-qimentimingscale="">
                <small data-s-qimentimingscale="">{o.status}</small>
                <h5 data-s-qimentimingscale="">
                  {o.role}
                  {" · "}
                  {o.palaceName}
                </h5>
                <p data-s-qimentimingscale="">
                  {o.fact}
                  {"。"}
                </p>
                <p data-s-qimentimingscale="">
                  {"原书方向分组："}
                  {o.possibleUnits.join("、")}
                  {"；尚未选为本题单位。"}
                </p>
                <Show when={o.opposition.length}>
                  <p data-s-qimentimingscale="">
                    {"与"}
                    {props.scale.structures
                      .filter((s) => o.opposition.includes(s.id))
                      .map((s) => s.fact)
                      .join("、")}
                    {"的方向并存，不以其中一项覆盖另一项。"}
                  </p>
                </Show>
              </article>
            )}
          </For>
          <For each={props.scale.structures}>
            {(s) => (
              <p data-s-qimentimingscale="">
                {"全盘结构："}
                {s.fact}
                {"；"}
                {s.label}
                {"。"}
              </p>
            )}
          </For>
          <Show when={props.scale.palaceGroups.some((p) => p.roles.length > 1)}>
            <p data-s-qimentimingscale="" class="qm-scale-note">
              {"同宫角色："}
              {props.scale.palaceGroups
                .filter((p) => p.roles.length > 1)
                .map((p) => p.palaceName + " · " + p.roles.join("、"))
                .join("；")}
              {"。身份分别保留，不作为多份独立快慢依据。"}
            </p>
          </Show>
          <p data-s-qimentimingscale="" class="qm-scale-note">
            {props.scale.boundary}
          </p>
          <small data-s-qimentimingscale="">
            {props.scale.source.id}
            {" · 正文"}
            {props.scale.source.printedPages.join("、")}
            {"页 / PDF"}
            {props.scale.source.pdfPages.join("、")}
            {"页"}
          </small>
        </section>
      </Show>
    </>
  );
}
