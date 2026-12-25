import { sx } from "./ZiweiTransformationScopes.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./ZiweiTransformationScopes.css";
export default function ZiweiTransformationScopes(incoming: any = {}) {
  const props = incoming;
  const status = (s) =>
    s === "different"
      ? "承化星有差异"
      : s === "same"
        ? "查表承星相同"
        : s === "not-started"
          ? "尚未进入"
          : s === "partial"
            ? "部分待核"
            : "资料待核";

  return (
    <>
      <Show when={props.review}>
        <details
          data-s-ziweitransformationscopes=""
          aria-label="本题各层四化表对照"
          class={"zts " + sx.zts}
        >
          <summary data-s-ziweitransformationscopes="">
            {"四化查表：本题各层用到的天干，有何差异"}
          </summary>
          <Show
            when={props.review.reason}
            fallback={
              <Group>
                <p data-s-ziweitransformationscopes="">
                  {props.review.summary}
                </p>
                <p data-s-ziweitransformationscopes="">
                  {"当前完整配置："}
                  {props.review.activeTable}
                  <Show when={props.review.queryDate}>
                    <span data-s-ziweitransformationscopes="">
                      {"；查询日 "}
                      {props.review.queryDate}
                    </span>
                  </Show>
                  <Show when={props.review.queryHour}>
                    <span data-s-ziweitransformationscopes="">
                      {" · "}
                      {props.review.queryHour}
                    </span>
                  </Show>
                  <Show when={props.review.effectiveDate}>
                    <span data-s-ziweitransformationscopes="">
                      {"；采用日 "}
                      {props.review.effectiveDate}
                    </span>
                  </Show>
                  {"。"}
                </p>
                <p data-s-ziweitransformationscopes="" class="zts-note">
                  {props.review.boundary}
                </p>
                <p data-s-ziweitransformationscopes="">
                  {props.review.decision}
                </p>
                <For each={props.review.layers}>
                  {(layer) => (
                    <details
                      data-s-ziweitransformationscopes=""
                      aria-label={layer.label + "的四化查表"}
                    >
                      <summary data-s-ziweitransformationscopes="">
                        {layer.label}
                        <Show when={layer.stem}>
                          <span data-s-ziweitransformationscopes="">
                            {" · "}
                            {layer.stem}
                            {"干"}
                          </span>
                        </Show>
                        {" · "}
                        {status(layer.status)}
                      </summary>
                      <Show when={layer.scopeNote}>
                        <p data-s-ziweitransformationscopes="" class="zts-note">
                          {layer.scopeNote}
                        </p>
                      </Show>
                      <Show when={layer.reason}>
                        <p data-s-ziweitransformationscopes="">
                          {layer.reason}
                        </p>
                      </Show>
                      <For each={layer.rows}>
                        {(row) => (
                          <article data-s-ziweitransformationscopes="">
                            <h5 data-s-ziweitransformationscopes="">
                              {"化"}
                              {row.kind}
                              {" · "}
                              {status(row.status)}
                            </h5>
                            <dl data-s-ziweitransformationscopes="">
                              <For each={row.values}>
                                {(v) => (
                                  <Group>
                                    <dt data-s-ziweitransformationscopes="">
                                      {v.title}
                                    </dt>
                                    <dd data-s-ziweitransformationscopes="">
                                      <Show
                                        when={v.position}
                                        fallback={
                                          <p data-s-ziweitransformationscopes="">
                                            {v.reason}
                                          </p>
                                        }
                                      >
                                        <p data-s-ziweitransformationscopes="">
                                          {v.star}
                                          {"化"}
                                          {row.kind}
                                          {" → 本命"}
                                          {v.position.palace}
                                          {"（"}
                                          {v.position.ganzhi}
                                          {"）"}
                                        </p>
                                      </Show>
                                      <a
                                        data-s-ziweitransformationscopes=""
                                        href={v.source.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        {v.source.title}
                                      </a>
                                      <Show when={v.id === "wang-annotation"}>
                                        <small data-s-ziweitransformationscopes="">
                                          {" · "}
                                          {v.source.locator}
                                          {
                                            "；其余未改项沿陆氏正文保留，印次未核"
                                          }
                                        </small>
                                      </Show>
                                    </dd>
                                  </Group>
                                )}
                              </For>
                            </dl>
                          </article>
                        )}
                      </For>
                    </details>
                  )}
                </For>
              </Group>
            }
          >
            <p data-s-ziweitransformationscopes="">{props.review.reason}</p>
          </Show>
        </details>
      </Show>
    </>
  );
}
