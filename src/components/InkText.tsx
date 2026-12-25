import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { sx } from "./InkText.stylex";
import "./InkText.css";

type InkTextProps = {
  text: string;
  speed?: number;
  delay?: number;
  replay?: boolean;
  active?: boolean;
  onComplete?: () => void;
};

export default function InkText(incoming: InkTextProps) {
  let root!: HTMLSpanElement;
  const [inside, setInside] = createSignal(false);
  const [shown, setShown] = createSignal("");
  const [done, setDone] = createSignal(false);
  const fullText = createMemo(() => incoming.text.replace(/\\n/g, "\n"));

  // Sections driven by ScrollTrigger already supply visibility.
  createEffect(
    () => ({
      automatic: incoming.active === undefined,
      replay: incoming.replay,
    }),
    ({ automatic, replay }) => {
      if (!automatic) return;
      setInside(false);
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          if (visible || replay) setInside(visible);
          if (visible && !replay) observer.disconnect();
        },
        { threshold: 0.35 },
      );
      observer.observe(root);
      return () => observer.disconnect();
    },
  );
  createEffect(
    () => ({
      text: fullText(),
      active: incoming.active ?? inside(),
      speed: incoming.speed ?? 95,
      delay: incoming.delay ?? 0,
    }),
    ({ text, active, speed, delay }) => {
      setShown("");
      setDone(false);
      if (!active) return;
      let timer: ReturnType<typeof setTimeout>;
      const media = matchMedia("(prefers-reduced-motion: reduce)");
      const chars = Array.from(text);
      let i = 0;
      function finish() {
        clearTimeout(timer);
        media.removeEventListener("change", finish);
        setShown(text);
        setDone(true);
        incoming.onComplete?.();
      }
      function step() {
        if (++i >= chars.length) return finish();
        setShown(chars.slice(0, i).join(""));
        timer = setTimeout(
          step,
          /[，。；]/.test(chars[i - 1]) ? speed * 3 : speed,
        );
      }
      if (media.matches) {
        finish();
        return;
      }
      media.addEventListener("change", finish);
      timer = setTimeout(step, delay);
      return () => {
        clearTimeout(timer);
        media.removeEventListener("change", finish);
      };
    },
  );
  return (
    <span
      data-s-inktext=""
      ref={(el) => {
        root = el;
      }}
      aria-label={fullText()}
      class={["ink-text", sx.inkText]}
    >
      <span data-s-inktext="" aria-hidden="true" class="ink-reserve">
        {fullText()}
      </span>
      <span data-s-inktext="" aria-hidden="true" class="ink-written">
        {shown()}
        <Show when={!done()}>
          <i data-s-inktext="" class={["ink-caret", sx.inkCaret]} />
        </Show>
      </span>
    </span>
  );
}
