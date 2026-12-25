import { sx } from "./ZiweiPeriodSourceMonth.stylex";
import { For, Show, merge } from "solid-js";
import ZiweiSourceVersionDetails from "./ZiweiSourceVersionDetails.tsx";
import "./ZiweiPeriodSourceMonth.css";
export default function ZiweiPeriodSourceMonth(incoming: any = {}) {
  const props = merge({ changed: false }, incoming);
  const status = (r) =>
    r.status === "same"
      ? "本段定位相合"
      : r.status === "different"
        ? "本段位置有差异"
        : r.hasDifferences
          ? "部分待核，已有差异"
          : "部分资料待核";

  return (
    <>
      <Show when={props.review}>
        <details
          data-s-ziweiperiodsourcemonth=""
          aria-label="本段三种流月定位"
          class={["zpsm", sx.zpsm]}
        >
          <summary data-s-ziweiperiodsourcemonth="">
            {"本段三种流月定位 · "}
            {status(props.review)}
          </summary>
          <Show when={props.changed}>
            <p data-s-ziweiperiodsourcemonth="">
              {
                "与上一连续段相比，至少一项来源的流月位置、公式、文件版本或待核状态变化；这项变化不一定与软件月界重合。"
              }
            </p>
          </Show>
          <p data-s-ziweiperiodsourcemonth="">{props.review.summary}</p>
          <For each={props.review.values}>
            {(v) => (
              <article data-s-ziweiperiodsourcemonth="">
                <h6 data-s-ziweiperiodsourcemonth="">
                  {v.title}
                  {" · "}
                  {v.status === "ready" ? "原位可核对" : "资料待核"}
                </h6>
                <p data-s-ziweiperiodsourcemonth="">{v.text}</p>
                <p data-s-ziweiperiodsourcemonth="">{v.rule}</p>
                <p data-s-ziweiperiodsourcemonth="">
                  <a
                    data-s-ziweiperiodsourcemonth=""
                    href={v.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {v.source.title}
                  </a>
                  <Show when={v.source.pages?.length}>
                    <span data-s-ziweiperiodsourcemonth="">
                      {" · PDF文件页 "}
                      {v.source.pages.join("、")}
                      {"；与印本版次对应未核"}
                    </span>
                  </Show>
                </p>
                <ZiweiSourceVersionDetails source={v.source} />
              </article>
            )}
          </For>
          <p data-s-ziweiperiodsourcemonth="">
            {
              "相合只表示本段流月定位相同，未核部分继续保留；这些有限公式不等同于完整作者排盘与事件判法。当前软件盘面沿原设置，跨体系事件及应期合读暂缓。"
            }
          </p>
        </details>
      </Show>
    </>
  );
}
