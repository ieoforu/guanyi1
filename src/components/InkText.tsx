import { sx } from "./InkText.stylex";
import { Show, merge } from "solid-js";
import {
  cell,
  derived,
  observe,
  onMount,
  onCleanup,
  makeEmitter,
  nodeRef,
} from "../state";

import "./InkText.css";
export default function InkText(incoming: any = {}) {
  const props = merge(
    { text: "", speed: 95, delay: 0, replay: false, active: undefined },
    incoming,
  );
  const emit = makeEmitter(props);
  const root = cell(null),
    shown = cell(""),
    done = cell(false);
  const fullText = derived(() => props.text.replace(/\\n/g, "\n"));
  let observer,
    timer,
    running = false,
    mounted = false;
  function reset() {
    clearTimeout(timer);
    running = false;
    shown.value = "";
    done.value = false;
  }
  function reveal() {
    if (running || done.value) return;
    running = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.value = fullText.value;
      done.value = true;
      emit("complete");
      return;
    }
    const chars = Array.from(String(fullText.value));
    let i = 0;
    const step = () => {
      shown.value = chars.slice(0, ++i).join("");
      if (i < chars.length)
        timer = setTimeout(
          step,
          /[，。；]/.test(chars[i - 1]) ? props.speed * 3 : props.speed,
        );
      else {
        done.value = true;
        emit("complete");
      }
    };
    timer = setTimeout(step, props.delay);
  }
  observe(
    () => props.active,
    (value) => {
      if (!mounted || value === undefined) return;
      value ? reveal() : reset();
    },
  );
  onMount(() => {
    mounted = true;
    if (props.active !== undefined) {
      if (props.active) reveal();
      return;
    }
    observer = new IntersectionObserver(
      (entries) => {
        const inside = entries.some((e) => e.isIntersecting);
        if (inside) {
          reveal();
          if (!props.replay) observer.disconnect();
        } else if (props.replay) reset();
      },
      {
        threshold: 0.35,
      },
    );
    observer.observe(root.value);
  });
  onCleanup(() => {
    observer?.disconnect();
    clearTimeout(timer);
  });

  return (
    <>
      <span
        data-s-inktext=""
        ref={nodeRef(root)}
        aria-label={fullText.value}
        class={"ink-text " + sx.inkText}
      >
        <span data-s-inktext="" aria-hidden="true" class="ink-reserve">
          {fullText.value}
        </span>
        <span data-s-inktext="" aria-hidden="true" class="ink-written">
          {shown.value}
          <Show when={!done.value}>
            <i data-s-inktext="" class={"ink-caret " + sx.inkCaret} />
          </Show>
        </span>
      </span>
    </>
  );
}
