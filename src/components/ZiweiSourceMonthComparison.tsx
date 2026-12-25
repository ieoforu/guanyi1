import { For, Show } from "solid-js";

import "./ZiweiSourceMonthComparison.css";
export default function ZiweiSourceMonthComparison(incoming: any = {}) {
  const props = incoming;
  const caption = (r) =>
    r.status === "held"
      ? r.hasDifferences
        ? "部分待核，已核条件或位置有差异"
        : "资料待核"
      : r.status === "same"
        ? "所列条件与位置一致"
        : "条件或位置有差异";

  return (
    <>
      <Show when={props.review}>
        <section
          data-s-ziweisourcemonthcomparison=""
          aria-label={props.review.ariaLabel || "文献流月候选核对"}
          class="zsm-review"
        >
          <h5 data-s-ziweisourcemonthcomparison="">
            {props.review.displayTitle || "指定王氏文献的流月位置"}
            {" · "}
            {caption(props.review)}
          </h5>
          <For each={props.review.values}>
            {(v) => (
              <article data-s-ziweisourcemonthcomparison="">
                <p data-s-ziweisourcemonthcomparison="">
                  <strong data-s-ziweisourcemonthcomparison="">
                    {v.label}
                    {" · "}
                    {v.available ? "依据可核对" : "待核"}
                  </strong>
                  {"："}
                  {v.text}
                </p>
                <Show when={v.checks.length}>
                  <details data-s-ziweisourcemonthcomparison="">
                    <summary data-s-ziweisourcemonthcomparison="">
                      {props.review.checkTitle || "逐项公式与位置"}
                    </summary>
                    <For each={v.checks}>
                      {(c) => (
                        <p data-s-ziweisourcemonthcomparison="">{c.text}</p>
                      )}
                    </For>
                    <p data-s-ziweisourcemonthcomparison="">
                      {v.qualification}
                    </p>
                  </details>
                </Show>
              </article>
            )}
          </For>
          <p data-s-ziweisourcemonthcomparison="" class="zsm-note">
            {props.review.boundary}
          </p>
          <p data-s-ziweisourcemonthcomparison="" class="zsm-note">
            {"来源："}
            <a
              data-s-ziweisourcemonthcomparison=""
              href={props.review.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {props.review.source.title}
            </a>
            <Show
              when={props.review.source.pages?.length}
              fallback={
                <span data-s-ziweisourcemonthcomparison="">
                  {" · "}
                  {props.review.source.locator}
                  {"。"}
                  {props.review.source.identity}
                </span>
              }
            >
              <span data-s-ziweisourcemonthcomparison="">
                {"，PDF页"}
                {props.review.source.pages.join("、")}
                {"。网络重排本与印本版次对应未核。"}
              </span>
            </Show>
          </p>
        </section>
      </Show>
    </>
  );
}
