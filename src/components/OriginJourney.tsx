import "./originJourney.css";
import { Group, transitionText } from "../ui";
import { cell, derived, onMount, onCleanup, nodeRef, bindNode } from "../state";
import CelestialOpening from "./CelestialOpening.tsx";
import TaijiDial from "./TaijiDial.tsx";
import { hexagrams, trigrams } from "../engine";
import {
  chapters,
  cycleSeconds,
  sampleJourney,
  verses,
} from "../three/genesisTimeline.js";
export default function OriginJourney(incoming: any = {}) {
  const props = incoming;
  const opening = cell(null),
    stage = cell(null),
    more = cell(null),
    canvas = cell(null);
  const dial = cell(null),
    paused = cell(false),
    turning = cell(false);
  const index = cell(0);
  const chapter = derived(() => chapters[index.value]);
  const sign = cell(-1);
  const trigram = derived(() => trigrams[sign.value]);
  let scene,
    observer,
    sizeObserver,
    media,
    frame = 0,
    previous = null,
    seconds = 0;
  let visible = false,
    dead = false;
  function scrollToPanel(panel) {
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
    paused.value = media.matches;
    render();
    syncPlayback();
    opening.value.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
    opening.value.focus({
      preventScroll: true,
    });
  }

  // Only page through the opening and the film. Once past the film, let the
  // browser scroll the whole collection naturally, including through tall panels.
  function adjacent(panel, down) {
    if (panel === opening.value) return down ? stage.value : null;
    if (panel === stage.value) return down ? more.value : opening.value;
    if (
      panel === more.value &&
      !down &&
      more.value.getBoundingClientRect().top >= -1
    )
      return stage.value;
    return null;
  }
  function panelAt(target) {
    return target.closest(".journey-opening,.journey-stage,.journey-more");
  }
  let wheelDistance = 0,
    lastWheel = 0,
    wheelTarget = null;
  function wheelPanel(e) {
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
      if (
        wheelTarget !== more.value ||
        more.value.getBoundingClientRect().top > 1
      ) {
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
  let touchStart = null;
  function startSwipe(e) {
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
  function endSwipe(e) {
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
    index.value = sample.index;
    sign.value = sample.sign;
    dial.value?.showTime(seconds);
    scene?.draw(sample);
  }
  function tick(now) {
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
      !paused.value &&
      !turning.value &&
      !document.hidden
    )
      frame = requestAnimationFrame(tick);
  }
  function resize() {
    scene?.resize();
    render();
  }
  function motionChange() {
    paused.value = media.matches;
    syncPlayback();
  }
  function toggle() {
    paused.value = !paused.value;
    syncPlayback();
  }
  function hold(active) {
    turning.value = active;
    syncPlayback();
  }
  function turn(delta) {
    seconds = (seconds + delta + cycleSeconds) % cycleSeconds;
    render();
  }
  onMount(async () => {
    media = matchMedia("(prefers-reduced-motion: reduce)");
    motionChange();
    media.addEventListener("change", motionChange);
    document.addEventListener("visibilitychange", syncPlayback);
    observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.55;
        syncPlayback();
      },
      {
        threshold: [0, 0.55],
      },
    );
    observer.observe(stage.value);
    sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas.value.parentElement);
    const { createInkScene } = await import("../three/genesisInk.js");
    if (dead) return;
    scene = createInkScene(canvas.value, hexagrams, trigrams);
    render();
    syncPlayback();
  });
  onCleanup(() => {
    dead = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    sizeObserver?.disconnect();
    media?.removeEventListener("change", motionChange);
    document.removeEventListener("visibilitychange", syncPlayback);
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
          ref={nodeRef(opening)}
          tabindex="-1"
          aria-label="观易"
          class="journey-opening"
        >
          <CelestialOpening
            onEnter={() => {
              scrollToPanel(stage.value);
            }}
          />
        </section>
        <section
          ref={nodeRef(stage)}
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
                    () => index.value + "-" + sign.value,
                    () => turning.value,
                  )}
                >
                  <p class="origin-eyebrow">
                    {"0"}
                    {index.value + 1}
                    {"　/　"}
                    {trigram.value ? "先天八卦" : chapter.value.name}
                  </p>
                  <h2>
                    {trigram.value
                      ? trigram.value.name + "为" + trigram.value.image
                      : chapter.value.title}
                  </h2>
                  <p class="journey-line">
                    {trigram.value ? verses[sign.value] : chapter.value.line}
                  </p>
                </div>
              </Group>
            </div>
            <div class="journey-art">
              <canvas ref={nodeRef(canvas)} aria-hidden="true" />
            </div>
          </div>
          <TaijiDial
            expose={(node) => bindNode(dial, node)}
            paused={paused.value}
            onToggle={toggle}
            onHold={hold}
            onTurn={turn}
          />
        </section>
        <div ref={nodeRef(more)} tabindex="-1" class="journey-more">
          <Group>
            {props.renderSlot({
              get replay() {
                return replay;
              },
            })}
          </Group>
        </div>
      </div>
    </>
  );
}
