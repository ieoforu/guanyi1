import "./originJourney.css";
import { Group, transitionText } from "../ui";
import { createEffect, createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import CelestialOpening from "./CelestialOpening.tsx";
import TaijiDial, { type DialHandle } from "./TaijiDial.tsx";
import { hexagrams, trigrams } from "../engine";
import {
  chapters,
  cycleSeconds,
  sampleJourney,
  verses,
} from "../three/genesisTimeline.js";
type JourneyProps = {
  renderSlot: (slot: { replay: () => void }) => JSX.Element;
};
export default function OriginJourney(incoming: JourneyProps) {
  let opening!: HTMLElement,
    stage!: HTMLElement,
    more!: HTMLDivElement,
    canvas!: HTMLCanvasElement;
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
  function scrollToPanel(panel: HTMLElement) {
    panel.scrollIntoView({
      block: "start",
      behavior: media.matches ? "instant" : "smooth",
    });
    panel.focus({
      preventScroll: true,
    });
  }
  function replay() {
    seconds = 0;
    setPaused(media.matches);
    render();
    syncPlayback();
    opening.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
    opening.focus({
      preventScroll: true,
    });
  }

  // Only page through the opening and the film. Once past the film, let the
  // browser scroll the whole collection naturally, including through tall panels.
  function adjacent(panel: HTMLElement | null, down: boolean) {
    if (panel === opening) return down ? stage : null;
    if (panel === stage) return down ? more : opening;
    if (panel === more && !down && more.getBoundingClientRect().top >= -1)
      return stage;
    return null;
  }
  function panelAt(target: EventTarget | null) {
    if (!(target instanceof Element)) return null;
    return target.closest<HTMLElement>(
      ".journey-opening,.journey-stage,.journey-more",
    );
  }
  let wheelDistance = 0,
    lastWheel = 0,
    wheelTarget: HTMLElement | null = null;
  function wheelPanel(e: WheelEvent) {
    if (
      e.ctrlKey ||
      e.defaultPrevented ||
      Math.abs(e.deltaY) <= Math.abs(e.deltaX)
    )
      return;
    const now = performance.now();
    if (now - lastWheel > 180 || wheelDistance * e.deltaY < 0) {
      wheelDistance = 0;
      wheelTarget = null;
    }
    lastWheel = now;
    if (wheelTarget) {
      // Absorb trackpad momentum between panels, but allow free scrolling below.
      if (wheelTarget !== more || more.getBoundingClientRect().top > 1) {
        e.preventDefault();
        return;
      }
      wheelDistance = 0;
      wheelTarget = null;
    }
    const target = adjacent(panelAt(e.target), e.deltaY > 0);
    if (!target) return;
    e.preventDefault();
    wheelDistance +=
      e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(wheelDistance) < 32) return;
    wheelTarget = target;
    scrollToPanel(target);
  }
  // Select the destination at touch start, before native panning moves a panel.
  let touchStart: {
    point: Touch;
    down: HTMLElement | null;
    up: HTMLElement | null;
  } | null = null;
  function startSwipe(e: TouchEvent) {
    const panel = panelAt(e.target);
    touchStart =
      e.touches.length === 1
        ? {
            point: e.touches[0],
            down: adjacent(panel, true),
            up: adjacent(panel, false),
          }
        : null;
  }
  function endSwipe(e: TouchEvent) {
    if (!touchStart || e.touches.length || window.visualViewport?.scale > 1)
      return;
    const { point, down, up } = touchStart;
    touchStart = null;
    const end = e.changedTouches[0];
    const dy = point.clientY - end.clientY;
    const dx = point.clientX - end.clientX;
    const target = dy > 0 ? down : up;
    if (!target || Math.abs(dy) < 48 || Math.abs(dx) >= Math.abs(dy)) return;
    requestAnimationFrame(() => {
      if (!dead) scrollToPanel(target);
    });
  }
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
      !paused() &&
      !turning() &&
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
      <div
        data-page-shell=""
        class="origin-page origin-v2 journey"
        onWheel={wheelPanel}
        onTouchStart={startSwipe}
        onTouchEnd={endSwipe}
      >
        <section
          ref={(el) => {
            opening = el;
          }}
          tabindex="-1"
          aria-label="观易"
          class="journey-opening"
        >
          <CelestialOpening
            onEnter={() => {
              scrollToPanel(stage);
            }}
          />
        </section>
        <section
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
                    () => turning(),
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
        <div
          ref={(el) => {
            more = el;
          }}
          tabindex="-1"
          class="journey-more"
        >
          <Group>{incoming.renderSlot({ replay })}</Group>
        </div>
      </div>
    </>
  );
}
