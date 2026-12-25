import { sx } from "./ZiweiNatalMetadataReview.stylex";
import { For, Show } from "solid-js";
import { ziweiNatalMetadataText } from "../ziweiNatalMetadata.js";
import "./ZiweiNatalMetadataReview.css";
export default function ZiweiNatalMetadataReview(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <Show when={props.review}>
        <details
          data-s-ziweinatalmetadatareview=""
          aria-label="本命显示资料逐项核对"
          class={"znmr " + sx.znmr}
        >
          <summary data-s-ziweinatalmetadatareview="">
            {"本命显示资料：逐项核对"}
            <Show when={props.review.status !== "ready"}>
              <span data-s-ziweinatalmetadatareview="">{" · 部分待核"}</span>
            </Show>
          </summary>
          <p data-s-ziweinatalmetadatareview="">
            {"沿本次采用设置核对 "}
            {props.review.engine}
            {" 的显示资料。当前清单与重算参照分别列出。"}
          </p>
          <Show when={props.review.pending.length}>
            <p data-s-ziweinatalmetadatareview="" role="status">
              {"待核项目："}
              {props.review.pending.join("、")}
              {"。其余已对应字段继续分别保留。"}
            </p>
          </Show>
          <ul data-s-ziweinatalmetadatareview="">
            <For each={props.review.rows}>
              {(row) => (
                <li
                  data-s-ziweinatalmetadatareview=""
                  data-metadata-field={row.key}
                >
                  <strong data-s-ziweinatalmetadatareview="">
                    {row.label}
                    {" · "}
                    {row.status === "ready" ? "对应" : "待核"}
                  </strong>
                  <p data-s-ziweinatalmetadatareview="">
                    {"当前清单："}
                    {ziweiNatalMetadataText(row.actual)}
                  </p>
                  <p data-s-ziweinatalmetadatareview="">
                    {"重算参照："}
                    {ziweiNatalMetadataText(row.expected)}
                  </p>
                  <Show when={row.reason}>
                    <p data-s-ziweinatalmetadatareview="">{row.reason}</p>
                  </Show>
                </li>
              )}
            </For>
          </ul>
          <p data-s-ziweinatalmetadatareview="">{props.review.boundary}</p>
        </details>
      </Show>
    </>
  );
}
