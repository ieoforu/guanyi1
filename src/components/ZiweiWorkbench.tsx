import { Show, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { PROFESSIONAL_TOPICS } from "../ziweiTopicCatalog.js";
import ZiweiOrbit from "./ZiweiOrbit.tsx";
import ZiweiReader from "./ZiweiReader.tsx";
import { sx } from "./ZiweiWorkbench.stylex";
import "./ZiweiWorkbench.css";

type WorkbenchProps = {
  onReady?: () => void;
  topic?: string;
  historySaved?: number;
  renderPerspectives?: () => JSX.Element;
};

export default function ZiweiWorkbench(props: WorkbenchProps) {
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
        <div class="zw-sky" aria-hidden="true">
          <ZiweiOrbit compact illuminate />
        </div>
      </header>
      <Show when={props.renderPerspectives}>
        <div class="zw-perspectives">{props.renderPerspectives?.()}</div>
      </Show>
      <ZiweiReader topic={topic()?.id} historySaved={props.historySaved} />
    </div>
  );
}
