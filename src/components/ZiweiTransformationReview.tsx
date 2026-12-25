import { sx } from "./ZiweiTransformationReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { classes } from "../state";

import "./ZiweiTransformationReview.css";
export default function ZiweiTransformationReview(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <section
        data-s-ziweitransformationreview=""
        aria-labelledby="z-transform-title"
        class={"z-transform-review " + sx.zTransformReview}
      >
        <h4 data-s-ziweitransformationreview="" id="z-transform-title">
          {"生年四化 · 资料对照"}
        </h4>
        <p data-s-ziweitransformationreview="">
          {"当前候选采用"}
          {props.review.yearStem}
          {
            "年干。四化是附在星曜上的标记；这里分别展示两份资料，不把它们合成一张盘。"
          }
        </p>
        <Show
          when={props.review.status === "held"}
          fallback={
            <Group>
              <For each={props.review.rows}>
                {(row) => (
                  <div
                    data-s-ziweitransformationreview=""
                    class="z-transform-row"
                  >
                    <header data-s-ziweitransformationreview="">
                      <b data-s-ziweitransformationreview="">{row.label}</b>
                      <span data-s-ziweitransformationreview="">
                        {row.meaning}
                      </span>
                      <small
                        data-s-ziweitransformationreview=""
                        class={classes({
                          "has-difference": !row.agrees,
                        })}
                      >
                        {row.agrees ? "两表相同" : "资料有分歧"}
                      </small>
                    </header>
                    <dl data-s-ziweitransformationreview="">
                      <div
                        data-s-ziweitransformationreview=""
                        class={classes({
                          "is-current":
                            row.reproduction.branchIndex === props.branchIndex,
                        })}
                      >
                        <dt data-s-ziweitransformationreview="">
                          {"所用重排本"}
                        </dt>
                        <dd data-s-ziweitransformationreview="">
                          {row.reproduction.name}
                          {" · "}
                          {row.reproduction.palace}
                          <small data-s-ziweitransformationreview="">
                            {row.reproduction.branch}
                            {"位"}
                            {row.reproduction.branchIndex === props.branchIndex
                              ? " · 当前宫位"
                              : ""}
                          </small>
                        </dd>
                      </div>
                      <div
                        data-s-ziweitransformationreview=""
                        class={classes({
                          "is-current":
                            row.software.branchIndex === props.branchIndex,
                        })}
                      >
                        <dt data-s-ziweitransformationreview="">
                          {"软件默认表"}
                        </dt>
                        <dd data-s-ziweitransformationreview="">
                          {row.software.name}
                          {" · "}
                          {row.software.palace}
                          <small data-s-ziweitransformationreview="">
                            {row.software.branch}
                            {"位"}
                            {row.software.branchIndex === props.branchIndex
                              ? " · 当前宫位"
                              : ""}
                          </small>
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}
              </For>
              <p data-s-ziweitransformationreview="" class="z-transform-note">
                {
                  "四化名称是传统象意。化权不直接等于晋升，化忌也不直接等于坏事；这里没有据此生成个人结论。"
                }
              </p>
            </Group>
          }
        >
          <p data-s-ziweitransformationreview="" role="status">
            {props.review.reason}
          </p>
        </Show>
        <p data-s-ziweitransformationreview="" class="z-transform-note">
          {props.review.scope}
        </p>
        <p data-s-ziweitransformationreview="" class="z-transform-source">
          {"依据："}
          {props.review.sources.reproduction.title}
          {"，"}
          {props.review.sources.reproduction.locator}
          {" 对照 "}
          {props.review.sources.software.title}
          {"，"}
          {props.review.sources.software.locator}
        </p>
      </section>
    </>
  );
}
