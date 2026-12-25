import type { jobPlainReview } from "../qimenJobPlainReview.js";
import { sx } from "./QimenJobPlainReview.stylex";
import { For, Show } from "solid-js";

import "./QimenJobPlainReview.css";

export default function QimenJobPlainReview(props: {
  review?: ReturnType<typeof jobPlainReview>;
}) {
  return (
    <>
      <Show when={props.review}>
        <details
          data-s-qimenjobplainreview=""
          class={["qm-job-plain-review", sx.qmJobPlainReview]}
        >
          <summary data-s-qimenjobplainreview="">{props.review.title}</summary>
          <p data-s-qimenjobplainreview="">{props.review.guide}</p>
          <Show when={props.review.decision}>
            <section
              data-s-qimenjobplainreview=""
              aria-label="支持之外的条件核对"
            >
              <h4 data-s-qimenjobplainreview="">
                {props.review.decision.title}
              </h4>
              <For each={props.review.decision.items}>
                {(item) => (
                  <article data-s-qimenjobplainreview="">
                    <h5 data-s-qimenjobplainreview="">{item.title}</h5>
                    <p data-s-qimenjobplainreview="">{item.explanation}</p>
                    <Show when={item.facts.length}>
                      <details data-s-qimenjobplainreview="">
                        <summary data-s-qimenjobplainreview="">
                          {"查看已记录的对应事实"}
                        </summary>
                        <ul data-s-qimenjobplainreview="">
                          <For each={item.facts}>
                            {(fact, n) => (
                              <li data-s-qimenjobplainreview="">{fact}</li>
                            )}
                          </For>
                        </ul>
                      </details>
                    </Show>
                  </article>
                )}
              </For>
              <p data-s-qimenjobplainreview="">
                {props.review.decision.boundary}
              </p>
            </section>
          </Show>
          <For each={props.review.paths}>
            {(path) => (
              <section data-s-qimenjobplainreview="">
                <h4 data-s-qimenjobplainreview="">{path.title}</h4>
                <Show when={path.sharedWith}>
                  <p data-s-qimenjobplainreview="">{path.note}</p>
                </Show>
                <For each={path.routes}>
                  {(route) => (
                    <section data-s-qimenjobplainreview="">
                      <h5 data-s-qimenjobplainreview="">
                        {route.title}
                        {" · "}
                        {route.status}
                      </h5>
                      <p data-s-qimenjobplainreview="">{route.meaning}</p>
                      <ol data-s-qimenjobplainreview="">
                        <For each={route.items}>
                          {(item) => (
                            <li data-s-qimenjobplainreview="">
                              <strong data-s-qimenjobplainreview="">
                                {item.label}
                              </strong>
                              <span data-s-qimenjobplainreview="">
                                {item.status}
                              </span>
                              <p data-s-qimenjobplainreview="">
                                {item.explanation}
                              </p>
                            </li>
                          )}
                        </For>
                      </ol>
                    </section>
                  )}
                </For>
              </section>
            )}
          </For>
          <p data-s-qimenjobplainreview="">{props.review.boundary}</p>
        </details>
      </Show>
    </>
  );
}
