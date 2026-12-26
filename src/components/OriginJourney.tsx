import "./originJourney.css";
import { Group, transitionText } from "../ui";
import { createEffect, createSignal, onSettled, untrack, For } from "solid-js";
import HomeSections from "./HomeSections.tsx";
import AccessMark from "./AccessMark.tsx";
import TaijiDial, { type DialHandle } from "./TaijiDial.tsx";
import { hexagrams, trigrams } from "../engine";
import {
  chapters,
  cycleSeconds,
  sampleJourney,
  verses,
} from "../three/genesisTimeline.js";
const sections = [
  ["genesis", "易之演化", "演化"],
  ["five", "五行生克", "五行"],
  ["bagua", "后天八卦", "八卦"],
  ["palaces", "奇门九宫", "九宫"],
  ["stars", "紫微垣", "紫微垣"],
] as const;
const chapterId = () =>
  sections.find(([key]) => key === location.hash.split("/")[2])?.[0] ?? "five";
export default function OriginJourney(props: {
  onNavigate: (route: string) => void;
}) {
  let stage!: HTMLElement, canvas!: HTMLCanvasElement;
  const [current, setCurrent] = createSignal<string>(chapterId());
  let dial: DialHandle;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const [paused, setPaused] = createSignal(media.matches);
  const [turning, setTurning] = createSignal(false);
  const [index, setIndex] = createSignal(0);
  const [sign, setSign] = createSignal(-1);
  const chapter = () => chapters[index()];
  const trigram = () => trigrams[sign()];
  let scene:
      | ReturnType<typeof import("../three/genesisInk.js").createInkScene>
      | undefined,
    frame = 0,
    previous: number | null = null,
    seconds = 0;
  let visible = false,
    dead = false;
  function moveTo(key: string) {
    const target = document.getElementById("atlas-" + key);
    if (!target) return;
    target.scrollIntoView({ block: "start", behavior: "instant" });
    setCurrent(key);
  }
  function navigate() {
    if (location.hash.split("/")[1] === "explore") moveTo(chapterId());
  }
  function replay() {
    seconds = 0;
    setPaused(media.matches);
    render();
    syncPlayback();
    if (chapterId() === "genesis") moveTo("genesis");
    else location.hash = "/explore/genesis";
  }
  onSettled(() => {
    const nodes = sections.map(([key]) =>
      document.getElementById("atlas-" + key),
    );
    let frame = 0;
    const scroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const midway = innerHeight * 0.45;
        const index = nodes.findLastIndex(
          (node) => node && node.getBoundingClientRect().top <= midway,
        );
        if (index >= 0) setCurrent(sections[index][0]);
      });
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("scroll", scroll, { passive: true });
    const first = requestAnimationFrame(navigate);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(first);
      cancelAnimationFrame(frame);
    };
  });
  function render() {
    const sample = sampleJourney(seconds);
    setIndex(sample.index);
    setSign(sample.sign);
    dial?.showTime(seconds);
    scene?.draw(sample);
  }
  function tick(now: number) {
    if (dead) return;
    const delta = previous === null ? 0 : now - previous;
    if (previous === null || delta >= 1000 / 60 - 1) {
      previous = now;
      seconds = (seconds + delta / 1000) % cycleSeconds;
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function syncPlayback() {
    cancelAnimationFrame(frame);
    previous = null;
    if (
      !dead &&
      visible &&
      scene &&
      !untrack(paused) &&
      !untrack(turning) &&
      !document.hidden
    )
      frame = requestAnimationFrame(tick);
  }
  function resize() {
    scene?.resize();
    render();
  }
  function motionChange() {
    setPaused(media.matches);
  }
  function turn(delta: number) {
    seconds = (seconds + delta + cycleSeconds) % cycleSeconds;
    render();
  }
  createEffect(() => paused() || turning(), syncPlayback);
  onSettled(() => {
    media.addEventListener("change", motionChange);
    document.addEventListener("visibilitychange", syncPlayback);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.55;
        syncPlayback();
      },
      {
        threshold: [0, 0.55],
      },
    );
    observer.observe(stage);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas.parentElement);
    void import("../three/genesisInk.js").then(({ createInkScene }) => {
      if (dead) return;
      scene = createInkScene(canvas, hexagrams, trigrams);
      render();
      syncPlayback();
    });
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      sizeObserver?.disconnect();
      media?.removeEventListener("change", motionChange);
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  });

  return (
    <>
      <div data-page-shell="" class="origin-page origin-v2 journey">
        <header class="atlas-head">
          <AccessMark onHome={() => props.onNavigate("home")} />
          <nav aria-label="图卷章节">
            <For each={sections}>
              {([key, title, short]) => (
                <a
                  href={key === "five" ? "#/explore" : "#/explore/" + key}
                  aria-label={title}
                  aria-current={current() === key ? "location" : undefined}
                  onClick={(e) => {
                    if (e.currentTarget.hash === location.hash) {
                      e.preventDefault();
                      moveTo(key);
                    }
                  }}
                >
                  <span>{title}</span>
                  <span>{short}</span>
                </a>
              )}
            </For>
          </nav>
          <a href="#/sources">典籍与方法 ↗</a>
        </header>
        <section
          id="atlas-genesis"
          ref={(el) => {
            stage = el;
          }}
          tabindex="-1"
          aria-label="太极生万象"
          class="journey-stage"
        >
          <div class="journey-story">
            <div class="journey-heading">
              <Group>
                <div
                  ref={transitionText(
                    "chapter",
                    () => index() + "-" + sign(),
                    () => untrack(turning),
                  )}
                >
                  <p class="origin-eyebrow">
                    {"0"}
                    {index() + 1}
                    {"　/　"}
                    {trigram() ? "先天八卦" : chapter().name}
                  </p>
                  <h2>
                    {trigram()
                      ? trigram().name + "为" + trigram().image
                      : chapter().title}
                  </h2>
                  <p class="journey-line">
                    {trigram() ? verses[sign()] : chapter().line}
                  </p>
                </div>
              </Group>
            </div>
            <div class="journey-art">
              <canvas
                ref={(el) => {
                  canvas = el;
                }}
                aria-hidden="true"
              />
            </div>
          </div>
          <TaijiDial
            ref={(node) => {
              dial = node;
            }}
            paused={paused()}
            onToggle={() => setPaused((value) => !value)}
            onHold={setTurning}
            onTurn={turn}
          />
        </section>
        <HomeSections onReplay={replay} onNavigate={props.onNavigate} />
      </div>
    </>
  );
}
