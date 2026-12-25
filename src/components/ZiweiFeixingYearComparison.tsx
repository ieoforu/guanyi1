import { For, Show } from "solid-js";

import "./ZiweiFeixingYearComparison.css";
export default function ZiweiFeixingYearComparison(incoming: any = {}) {
  const props = incoming;
  const caption = (r) =>
    r.status === "held"
      ? r.hasDifferences
        ? "部分待核，已核项目有差异"
        : "资料待核"
      : r.status === "same"
        ? "所列事实一致"
        : "条件或位置有差异";

  return (
    <>
      <Show when={props.review}>
        <section
          data-s-ziweifeixingyearcomparison=""
          aria-label={props.review.ariaLabel || "飞星年度候选核对"}
          class="zfy-compare"
        >
          <h5 data-s-ziweifeixingyearcomparison="">
            {props.review.displayTitle || "飞星资料年度"}
            {" · "}
            {caption(props.review)}
          </h5>
          <For each={props.review.facets}>
            {(facet) => (
              <details data-s-ziweifeixingyearcomparison="">
                <summary data-s-ziweifeixingyearcomparison="">
                  {facet.displayTitle}
                  {" · "}
                  {caption(facet)}
                </summary>
                <For each={facet.values}>
                  {(v) => (
                    <article data-s-ziweifeixingyearcomparison="">
                      <p data-s-ziweifeixingyearcomparison="">
                        <strong data-s-ziweifeixingyearcomparison="">
                          {v.label}
                          {" · "}
                          {v.available
                            ? v.state === "not-started"
                              ? "明确尚未进入"
                              : "依据可核对"
                            : "待核"}
                        </strong>
                        {"："}
                        {v.text}
                      </p>
                      <Show when={v.checks.length}>
                        <details data-s-ziweifeixingyearcomparison="">
                          <summary data-s-ziweifeixingyearcomparison="">
                            {facet.checkTitle || "逐项年宫与飞化"}
                          </summary>
                          <For each={v.checks}>
                            {(c) => (
                              <p data-s-ziweifeixingyearcomparison="">
                                {c.text}
                              </p>
                            )}
                          </For>
                          <p data-s-ziweifeixingyearcomparison="">
                            {v.qualification}
                          </p>
                        </details>
                      </Show>
                    </article>
                  )}
                </For>
              </details>
            )}
          </For>
          <p data-s-ziweifeixingyearcomparison="">{props.review.boundary}</p>
          <For each={props.review.sources}>
            {(s) => (
              <p data-s-ziweifeixingyearcomparison="">
                {"依据："}
                <a
                  data-s-ziweifeixingyearcomparison=""
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.title}
                </a>
                {" · "}
                {s.locator}
                {"。"}
                {s.identity}
              </p>
            )}
          </For>
        </section>
      </Show>
    </>
  );
}
