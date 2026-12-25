import { sx } from "./ZiweiSourceVersionDetails.stylex";
import { Show } from "solid-js";
import ZiweiDocumentIdentityReview from "./ZiweiDocumentIdentityReview.tsx";
import "./ZiweiSourceVersionDetails.css";
export default function ZiweiSourceVersionDetails(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <Show
        when={
          props.source &&
          (props.source.sha256 !== undefined ||
            props.source.version !== undefined)
        }
        fallback={<ZiweiDocumentIdentityReview source={props.source} />}
      >
        <details data-s-ziweisourceversiondetails="" class={["zsv", sx.zsv]}>
          <summary data-s-ziweisourceversiondetails="">
            {"核对本条引用的文件与版本"}
          </summary>
          <Show when={props.source.sha256 !== undefined}>
            <p data-s-ziweisourceversiondetails="">
              {"文件 SHA-256："}
              {props.source.sha256}
            </p>
          </Show>
          <Show when={props.source.version !== undefined}>
            <p data-s-ziweisourceversiondetails="">
              {"已登记版本："}
              {props.source.version}
            </p>
          </Show>
          <p data-s-ziweisourceversiondetails="">
            {
              "标识只用于区分当前引用的文件或已登记版本，不确认未核定的印本版次，也不证明定位或事件判法正确。"
            }
          </p>
          <ZiweiDocumentIdentityReview source={props.source} />
        </details>
      </Show>
    </>
  );
}
