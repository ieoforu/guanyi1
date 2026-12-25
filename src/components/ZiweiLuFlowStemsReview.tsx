import { sx } from "./ZiweiLuFlowStemsReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewLuFlowStems } from "../ziweiLuFlowStems.js";
import "./ZiweiLuFlowStemsReview.css";
export default function ZiweiLuFlowStemsReview(incoming: any = {}) {
  const props = incoming;
  const r = derived(() =>
    reviewLuFlowStems(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
    ),
  );

  return (
    <>
      <details
        data-s-ziweiluflowstemsreview=""
        aria-label="流月五虎与流时五鼠核对"
        class={"zlf " + sx.zlf}
      >
        <summary data-s-ziweiluflowstemsreview="">
          {"月干与时干，按五虎五鼠另算一次"}
        </summary>
        <p data-s-ziweiluflowstemsreview="">{r.value.source.distinction}</p>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweiluflowstemsreview="">
                {"查询采用日"}
                {r.value.effectiveDate}
                {" · "}
                {r.value.dayGanzhi}
                {"日。"}
                {r.value.yearNote}
              </p>
              <For each={r.value.rows}>
                {(row) => (
                  <article data-s-ziweiluflowstemsreview="">
                    <h5 data-s-ziweiluflowstemsreview="">{row.name}</h5>
                    <Show
                      when={row.status === "held"}
                      fallback={
                        <p data-s-ziweiluflowstemsreview="">
                          {"本节公式："}
                          {row.reference}
                          <br data-s-ziweiluflowstemsreview="" />
                          {"当前软件："}
                          {row.software}
                          <br data-s-ziweiluflowstemsreview="" />
                          {row.agrees
                            ? "干支对应一致"
                            : "干支存在差异，分别保留"}
                        </p>
                      }
                    >
                      <p data-s-ziweiluflowstemsreview="" role="status">
                        {row.reason || "软件干支资料不足，暂不判定一致或不同。"}
                      </p>
                    </Show>
                    <p data-s-ziweiluflowstemsreview="">{row.rule}</p>
                  </article>
                )}
              </For>
              <p data-s-ziweiluflowstemsreview="">{r.value.boundary}</p>
            </Group>
          }
        >
          <p data-s-ziweiluflowstemsreview="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <p data-s-ziweiluflowstemsreview="">
          {"来源："}
          <a
            data-s-ziweiluflowstemsreview=""
            href={r.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {r.value.source.title}
          </a>
          {"，"}
          {r.value.source.locator}
          {"。"}
          {r.value.source.identity}
        </p>
      </details>
    </>
  );
}
