import { sx } from "./ZiweiTopicReadingNav.stylex";
import { For } from "solid-js";
import { makeEmitter } from "../state";

import "./ZiweiTopicReadingNav.css";
export default function ZiweiTopicReadingNav(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <nav
        data-s-ziweitopicreadingnav=""
        aria-label="本题阅读章节"
        class={"ztrn " + sx.ztrn}
      >
        <h4 data-s-ziweitopicreadingnav="">{"本题阅读章节"}</h4>
        <p data-s-ziweitopicreadingnav="">
          {"可直接跳到相应内容，当前问题与排盘口径保留。"}
        </p>
        <div data-s-ziweitopicreadingnav="">
          <For each={props.sections || []}>
            {(s) => (
              <button
                data-s-ziweitopicreadingnav=""
                type="button"
                data-reading-destination={s.id}
                aria-current={props.activeKey === s.id ? "location" : undefined}
                onClick={($event) => {
                  emit("navigate", {
                    id: s.id,
                    returnElement: $event.currentTarget,
                  });
                }}
              >
                {s.title}
              </button>
            )}
          </For>
        </div>
      </nav>
    </>
  );
}
