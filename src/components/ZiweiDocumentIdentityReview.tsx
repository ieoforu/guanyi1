import { sx } from "./ZiweiDocumentIdentityReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewZiweiSourceDocumentObservations } from "../ziweiSourceDocumentObservations.js";
import "./ZiweiDocumentIdentityReview.css";
export default function ZiweiDocumentIdentityReview(incoming: any = {}) {
  const props = incoming;
  const review = derived(() =>
    reviewZiweiSourceDocumentObservations(props.source),
  );

  return (
    <>
      <Show when={review.value}>
        <details
          data-s-ziweidocumentidentityreview=""
          aria-label="文件内标注与印本身份"
          class={["zdir", sx.zdir]}
        >
          <summary data-s-ziweidocumentidentityreview="">
            {"文件内标注与印本身份"}
          </summary>
          <p data-s-ziweidocumentidentityreview="">{review.value.reason}</p>
          <Show when={review.value.status === "matched-file"}>
            <Group>
              <p data-s-ziweidocumentidentityreview="">
                {"指定文件共 "}
                {review.value.filePages}
                {" 页。以下只列已检查位置，不表示逐页核完全部附页。"}
              </p>
              <dl data-s-ziweidocumentidentityreview="">
                <For each={review.value.observations}>
                  {(row) => (
                    <Group>
                      <dt data-s-ziweidocumentidentityreview="">{row.label}</dt>
                      <dd data-s-ziweidocumentidentityreview="">
                        {row.value}
                        <small data-s-ziweidocumentidentityreview="">
                          {row.locator}
                        </small>
                        <small data-s-ziweidocumentidentityreview="">
                          {row.boundary}
                        </small>
                      </dd>
                    </Group>
                  )}
                </For>
              </dl>
              <p data-s-ziweidocumentidentityreview="">{"仍待核对："}</p>
              <ul data-s-ziweidocumentidentityreview="">
                <For each={review.value.pending}>
                  {(item) => (
                    <li data-s-ziweidocumentidentityreview="">{item}</li>
                  )}
                </For>
              </ul>
            </Group>
          </Show>
          <p data-s-ziweidocumentidentityreview="">{review.value.boundary}</p>
        </details>
      </Show>
    </>
  );
}
