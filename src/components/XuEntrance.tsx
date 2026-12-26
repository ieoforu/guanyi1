import { createSignal, For, Show, onCleanup } from "solid-js";
import type { Example, Viewpoint } from "../perspectives";
import { paths, stories } from "../data/lifeStories.ts";
import { ArrowRight, ArrowUpRight } from "../icons";
import XuScene from "./XuScene.tsx";
import { sx } from "./Landing.stylex";
import "./XuEntrance.css";

const doors = {
  library: {
    title: "易经",
    line: "一爻之变，万象生焉。",
    cta: "进入六十四卦",
    anchor: "#hex-library",
    kind: "yi",
    description: "第 37 卦风火家人，第四爻由阴变阳，得第 13 卦天火同人。",
    heading: "从生活中读一卦",
  },
  ziwei: {
    title: "紫微斗数",
    line: "循星曜之序，观十二宫之象。",
    cta: "开始排盘",
    anchor: ".zp-form",
    kind: "ziwei",
    description: "北斗七星和南斗六星依次点亮，围绕北极星展开。",
    heading: "从一件生活实例开始",
  },
  qimen: {
    title: "奇门遁甲",
    line: "观时与势，明进退之机。",
    cta: "开始问事",
    anchor: ".qm-masthead",
    kind: "qimen",
    description: "九宫上南下北，按洛书宫位排列。",
    heading: "生活实例",
  },
} as const;
type EntranceProps = {
  page: Viewpoint;
  onExample: (to: Viewpoint, example: Example) => void;
};

export function ModuleLifeExamples(props: EntranceProps) {
  const [selected, select] = createSignal(0);
  const refs: HTMLButtonElement[] = [];
  const path = () => paths.findIndex((item) => item.key === props.page);
  function move(e: KeyboardEvent, i: number) {
    const n = stories.length;
    const target =
      e.key === "End"
        ? n - 1
        : e.key === "Home"
          ? 0
          : e.key === "ArrowLeft"
            ? (i + n - 1) % n
            : e.key === "ArrowRight"
              ? (i + 1) % n
              : -1;
    if (target === -1) return;
    e.preventDefault();
    select(target);
    refs[target].focus({ preventScroll: true });
  }
  return (
    <section class="xu-cases" aria-labelledby="xu-examples-title">
      <div class="xu-case-heading">
        <h2 id="xu-examples-title">{doors[props.page].heading}</h2>
        <div role="tablist" aria-label="选择生活实例">
          <For each={stories}>
            {(story, i) => (
              <button
                type="button"
                role="tab"
                ref={(node) => {
                  refs[i()] = node;
                }}
                id={"case-" + story.id}
                aria-selected={i() === selected() ? "true" : "false"}
                aria-controls={"reading-" + story.id}
                tabindex={selected() === i() ? 0 : -1}
                onClick={() => select(i())}
                onKeyDown={(e) => move(e, i())}
              >
                {story.label}
              </button>
            )}
          </For>
        </div>
      </div>
      <For each={stories}>
        {(story, i) => {
          const reading = () => story.readings[path()];
          return (
            <article
              role="tabpanel"
              id={"reading-" + story.id}
              aria-labelledby={"case-" + story.id}
              hidden={selected() !== i()}
            >
              <div>
                <small>{reading().caption}</small>
                <h3>
                  {story.lead}
                  {story.question}
                </h3>
                <h4>{reading().title}</h4>
                <p>{reading().copy}</p>
                <blockquote>{reading().quote}</blockquote>
              </div>
              <a
                class={sx.link}
                href={"#/" + reading().destination}
                onClick={(e) => {
                  if (
                    e.button ||
                    e.ctrlKey ||
                    e.altKey ||
                    e.metaKey ||
                    e.shiftKey
                  )
                    return;
                  e.preventDefault();
                  props.onExample(props.page, story.id);
                }}
              >
                {reading().link}
                <ArrowUpRight size={16} />
              </a>
            </article>
          );
        }}
      </For>
    </section>
  );
}

export default function XuEntrance(props: EntranceProps) {
  const door = () => doors[props.page];
  // The form is an independent lazy chunk. A tap before it mounts must
  // still land in that form, without starting a chart or resetting a draft.
  let pending: MutationObserver | undefined;
  function cancel() {
    pending?.disconnect();
    pending = undefined;
  }
  onCleanup(cancel);
  function enter(sky = false) {
    cancel();
    const selector = sky ? ".zw-sky button" : door().anchor;
    function locate() {
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) return false;
      cancel();
      if (sky) el.click();
      else {
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: "instant", block: "start" });
      }
      return true;
    }
    if (!locate()) {
      pending = new MutationObserver(locate);
      pending.observe(document.querySelector("main")!, {
        childList: true,
        subtree: true,
      });
      document
        .querySelector(".xu-cases")
        ?.scrollIntoView({ block: "end", behavior: "instant" });
    }
  }
  return (
    <>
      <section class={["xu-entrance", sx.section]} aria-labelledby="xu-station">
        <XuScene
          label={door().title}
          load={async (canvas) => {
            const kind = door().kind;
            return (await import("../three/xuModules.ts")).createModuleArt(
              canvas,
              kind,
            );
          }}
        />
        <div class="xu-heading">
          <h1 id="xu-station" class={sx.title}>
            {door().title}
          </h1>
          <p>{door().line}</p>
          <span class="xu-description">{door().description}</span>
          <div class={sx.row}>
            <button
              class={["xu-enter", sx.link]}
              type="button"
              onClick={() => enter()}
            >
              {door().cta}
              <ArrowRight size={17} />
            </button>
            <Show when={props.page === "ziwei"}>
              <button
                type="button"
                class={["xu-sky", sx.link]}
                aria-haspopup="dialog"
                onClick={() => enter(true)}
              >
                查看紫微垣
                <ArrowUpRight size={15} />
              </button>
            </Show>
          </div>
        </div>
        <Show when={props.page === "ziwei"}>
          <small class="xu-sky-note">
            传统星象示意，不表示实时天象、真实星距或排盘星曜位置。
          </small>
        </Show>
      </section>
      <ModuleLifeExamples page={props.page} onExample={props.onExample} />
      <a class={["xu-case-link", sx.link]} href="#/cases">
        去案例馆，把同一件事从三个角度看 <ArrowRight size={15} />
      </a>
    </>
  );
}
