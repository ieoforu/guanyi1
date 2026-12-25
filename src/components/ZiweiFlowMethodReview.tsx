import { sx } from "./ZiweiFlowMethodReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./ZiweiFlowMethodReview.css";
export default function ZiweiFlowMethodReview(incoming: any = {}) {
  const props = incoming;
  const hours = [
    "早子时",
    "丑时",
    "寅时",
    "卯时",
    "辰时",
    "巳时",
    "午时",
    "未时",
    "申时",
    "酉时",
    "戌时",
    "亥时",
    "晚子时",
  ];
  const statusText = (s) =>
    s === "different"
      ? "位置有差异"
      : s === "same"
        ? "定位相合"
        : s === "partial"
          ? "部分待核"
          : "资料待核";

  return (
    <>
      <Show when={props.review && props.review.status !== "inactive"}>
        <section
          data-s-ziweiflowmethodreview=""
          aria-label="时间体系差异与采用范围"
          class={["zfm", sx.zfm]}
        >
          <h4 data-s-ziweiflowmethodreview="">{"时间口径，先分清再合读"}</h4>
          <p data-s-ziweiflowmethodreview="">{props.review.summary}</p>
          <p data-s-ziweiflowmethodreview="" class="zfm-decision">
            {props.review.decision}
          </p>
          <details data-s-ziweiflowmethodreview="">
            <summary data-s-ziweiflowmethodreview="">
              {"逐项核对流月、流日与流时"}
            </summary>
            <p data-s-ziweiflowmethodreview="" class="zfm-note">
              {"查询日 "}
              {props.review.query.date}
              {" · "}
              {hours[props.review.query.timeIndex] || "查询时辰待核"}
              <Show when={props.review.query.effectiveDate}>
                <span data-s-ziweiflowmethodreview="">
                  {"；采用日 "}
                  {props.review.query.effectiveDate}
                </span>
              </Show>
              {"。每项均针对当前候选；年界及换日沿当前设置。"}
            </p>
            <For each={props.review.facets}>
              {(f) => (
                <section
                  data-s-ziweiflowmethodreview=""
                  aria-label={f.label + "的计算口径对照"}
                  class={["zfm-layer", sx.zfmLayer]}
                >
                  <h5 data-s-ziweiflowmethodreview="">
                    {f.label}
                    {" · "}
                    {statusText(f.status)}
                  </h5>
                  <p data-s-ziweiflowmethodreview="">{f.summary}</p>
                  <dl data-s-ziweiflowmethodreview="">
                    <For each={f.values}>
                      {(v) => (
                        <Group>
                          <dt data-s-ziweiflowmethodreview="">{v.title}</dt>
                          <dd data-s-ziweiflowmethodreview="">
                            <p data-s-ziweiflowmethodreview="">{v.text}</p>
                            <Show when={v.rule}>
                              <p
                                data-s-ziweiflowmethodreview=""
                                class="zfm-note"
                              >
                                {v.rule}
                              </p>
                            </Show>
                            <a
                              data-s-ziweiflowmethodreview=""
                              href={v.source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {v.source.title}
                            </a>
                            <Show when={v.source.pages?.length}>
                              <small data-s-ziweiflowmethodreview="">
                                {" · PDF文件页 "}
                                {v.source.pages.join("、")}
                                {"；与印本版次对应未核"}
                              </small>
                            </Show>
                            <Show when={v.source.locator}>
                              <p
                                data-s-ziweiflowmethodreview=""
                                class="zfm-note"
                              >
                                {"出处位置："}
                                {v.source.locator}
                              </p>
                            </Show>
                            <Show when={v.source.identity}>
                              <p
                                data-s-ziweiflowmethodreview=""
                                class="zfm-note"
                              >
                                {v.source.identity}
                              </p>
                            </Show>
                            <Show when={v.qualification}>
                              <p
                                data-s-ziweiflowmethodreview=""
                                class="zfm-note"
                              >
                                {v.qualification}
                              </p>
                            </Show>
                          </dd>
                        </Group>
                      )}
                    </For>
                  </dl>
                </section>
              )}
            </For>
            <p data-s-ziweiflowmethodreview="" class="zfm-note">
              {props.review.boundary}
            </p>
          </details>
        </section>
      </Show>
    </>
  );
}
