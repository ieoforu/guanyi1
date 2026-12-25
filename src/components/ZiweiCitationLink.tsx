import { Show } from "solid-js";
import { derived } from "../state";
import { ziweiSourceSafeUrl } from "../ziweiSourceIdentity.js";
import "./ZiweiCitationLink.css";
export default function ZiweiCitationLink(incoming: any = {}) {
  const props = incoming;
  const url = derived(() => ziweiSourceSafeUrl(props.source));
  const title = derived(() =>
    typeof props.source?.title === "string" && props.source.title.trim()
      ? props.source.title
      : "出处待核",
  );

  return (
    <>
      <Show
        when={url.value}
        fallback={
          <span data-s-ziweicitationlink="">
            {title.value}
            {"（链接待核）"}
          </span>
        }
      >
        <a
          data-s-ziweicitationlink=""
          href={url.value}
          target="_blank"
          rel="noopener noreferrer"
        >
          {title.value}
        </a>
      </Show>
    </>
  );
}
