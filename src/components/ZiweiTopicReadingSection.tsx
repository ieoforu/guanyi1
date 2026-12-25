import { sx } from "./ZiweiTopicReadingSection.stylex";
import { Show, merge } from "solid-js";
import { cell, onMount, onCleanup, nodeRef } from "../state";

import "./ZiweiTopicReadingSection.css";
export default function ZiweiTopicReadingSection(incoming: any = {}) {
  const props = merge({ active: false }, incoming);
  const heading = cell(null);
  onMount(() =>
    props.onHeading?.({
      id: props.section.id,
      element: heading.value,
    }),
  );
  onCleanup(() =>
    props.onHeading?.({
      id: props.section.id,
      element: null,
    }),
  );

  return (
    <>
      <header data-s-ziweitopicreadingsection="" class={["ztrs", sx.ztrs]}>
        <h3
          data-s-ziweitopicreadingsection=""
          ref={nodeRef(heading)}
          data-reading-section={props.section.id}
          tabindex="-1"
        >
          {props.section.title}
        </h3>
        <Show when={props.active}>
          <button
            data-s-ziweitopicreadingsection=""
            type="button"
            onClick={() => {
              props.onReturnNavigation?.();
            }}
          >
            {"返回章节导航"}
          </button>
        </Show>
      </header>
    </>
  );
}
