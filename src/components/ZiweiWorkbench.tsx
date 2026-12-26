import { Show, onSettled, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web";
import { PROFESSIONAL_TOPICS } from "../ziweiTopicCatalog.js";
import ZiweiHomePortal from "./ZiweiHomePortal.tsx";
import ZiweiOrbit from "./ZiweiOrbit.tsx";
import ZiweiReader from "./ZiweiReader.tsx";
import { sx } from "./ZiweiWorkbench.stylex";
import "./ZiweiWorkbench.css";

type WorkbenchProps = {
  question?: string;
  onQuestion?: (value: string) => void;
  onReview?: (entry: import("../practice").ReviewSeed) => void;
  onReady?: () => void;
  topic?: string;
  historySaved?: number;
  renderPerspectives?: () => JSX.Element;
};

export default function ZiweiWorkbench(props: WorkbenchProps) {
  let viewer!: HTMLDialogElement;
  const [open, setOpen] = createSignal(false);
  function closeSky() {
    viewer.close();
    setOpen(false);
  }
  const topic = () =>
    PROFESSIONAL_TOPICS.find((item) => item.id === props.topic);
  onSettled(() => {
    props.onReady?.();
  });
  return (
    <div data-page-shell="" class={["zw-page", sx.page]}>
      <header class={["zw-intro", sx.intro]}>
        <div class={sx.copy}>
          <p class={["zw-kicker", sx.eyebrow]}>
            观易　·　{topic()?.name ?? "十二宫"}
          </p>
          <h1 id="zw-title">紫微斗数</h1>
          <p class={sx.lead}>
            {topic()
              ? "排盘后，先从「" + topic().name + "」看起。"
              : "从十二宫，读懂自己的选择。"}
          </p>
        </div>
        <div class="zw-sky">
          <ZiweiOrbit compact paused={open()} />
          <button
            type="button"
            aria-label="打开紫微垣，查看北斗七星和南斗六星"
            aria-haspopup="dialog"
            onClick={() => {
              setOpen(true);
              viewer.showModal();
            }}
          >
            <span>紫微垣 ↗</span>
          </button>
        </div>
      </header>
      <dialog
        class="zw-starmap"
        aria-label="紫微垣与南北斗"
        data-lenis-prevent=""
        ref={(el) => {
          viewer = el;
        }}
        onClose={() => setOpen(false)}
      >
        <button type="button" class="zw-starmap-close" onClick={closeSky}>
          关闭星图 ×
        </button>
        <Show when={open()}>
          <ZiweiHomePortal fromWorkbench onEnter={closeSky} />
        </Show>
      </dialog>
      <Show when={props.renderPerspectives}>
        <div class="zw-perspectives">{props.renderPerspectives?.()}</div>
      </Show>
      <ZiweiReader
        topic={topic()?.id}
        historySaved={props.historySaved}
        question={props.question}
        onQuestion={props.onQuestion}
        onReview={props.onReview}
      />
    </div>
  );
}
