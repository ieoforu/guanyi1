import { sx } from "./ZiweiTimeBasisCoverage.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewZiweiTimeBasisCoverage } from "../ziweiRangeCoverage.js";
import { BASIS_LABELS } from "../ziweiProfessionalChart.js";
import ZiweiRangeCoverage from "./ZiweiRangeCoverage.tsx";
import "./ZiweiTimeBasisCoverage.css";
export default function ZiweiTimeBasisCoverage(incoming: any = {}) {
  const props = incoming;
  const review = derived(() =>
    reviewZiweiTimeBasisCoverage(props.input, props.groups),
  );
  const covered = derived(() =>
    review.value.rows
      .filter((r) => r.status === "ready")
      .map((r) => BASIS_LABELS[r.basis])
      .join("、"),
  );
  const unavailable = derived(() =>
    review.value.rows.filter((r) => r.status === "held"),
  );

  return (
    <>
      <Show when={review.value.status !== "not-requested"}>
        <section
          data-s-ziweitimebasiscoverage=""
          aria-label="四种基准的原钟表范围复查"
          class={"ztbc " + sx.ztbc}
        >
          <h5 data-s-ziweitimebasiscoverage="">{"先核对共同的原钟表范围"}</h5>
          <p data-s-ziweitimebasiscoverage="">
            {
              "这里核对的是原始记录的采样点及记录偏移，发生在四种排盘时间基准换算之前。候选盘数量和换日分支另行比较。"
            }
          </p>
          <Show
            when={review.value.coverage}
            fallback={
              <p data-s-ziweitimebasiscoverage="" role="status">
                {review.value.reason}
              </p>
            }
          >
            <Group>
              <p data-s-ziweitimebasiscoverage="">
                {"已对应同一覆盖明细："}
                {covered.value}
                {"。"}
              </p>
              <ZiweiRangeCoverage
                packet={{
                  rangeCoverage: review.value.coverage,
                }}
              />
            </Group>
          </Show>
          <Show when={unavailable.value.length}>
            <p data-s-ziweitimebasiscoverage="">
              {"有 "}
              {unavailable.value.length}
              {" 种基准的覆盖尚待核；计算条件不足不代表钟表时刻不存在。"}
            </p>
          </Show>
          <Show when={unavailable.value.length}>
            <ul data-s-ziweitimebasiscoverage="">
              <For each={unavailable.value}>
                {(r) => (
                  <li data-s-ziweitimebasiscoverage="">
                    {BASIS_LABELS[r.basis]}
                    {"："}
                    {r.reason}
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <Show when={review.value.conflict}>
            <details data-s-ziweitimebasiscoverage="">
              <summary data-s-ziweitimebasiscoverage="">
                {"逐基准查看尚未合并的明细"}
              </summary>
              <For each={review.value.rows.filter((r) => r.coverage)}>
                {(r) => (
                  <section data-s-ziweitimebasiscoverage="">
                    <h6 data-s-ziweitimebasiscoverage="">
                      {BASIS_LABELS[r.basis]}
                    </h6>
                    <ZiweiRangeCoverage
                      packet={{
                        rangeCoverage: r.coverage,
                      }}
                    />
                  </section>
                )}
              </For>
            </details>
          </Show>
        </section>
      </Show>
    </>
  );
}
