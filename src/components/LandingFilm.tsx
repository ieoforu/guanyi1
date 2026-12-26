import {
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  Show,
} from "solid-js";
import { hexagrams, trigrams } from "../engine.js";
import {
  chapters,
  cycleSeconds,
  sampleJourney,
  verses,
} from "../three/genesisTimeline.js";
import { Pause, Play, RotateCcw, X } from "../icons";
import { observeStage } from "./XuScene.tsx";
type Scene = ReturnType<typeof import("../three/genesisInk.js").createInkScene>;
function clock(s: number) {
  return [Math.floor(s / 60), Math.floor(s % 60)]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
export default function LandingFilm(props: {
  inline?: boolean;
  onClose?: () => void;
}) {
  return (
    <Show
      when={props.inline}
      fallback={
        <dialog aria-label="易之演化" data-lenis-prevent="">
          <Player onClose={props.onClose} />
        </dialog>
      }
    >
      <Player inline />
    </Show>
  );
}

// Both hosts draw from the original timeline. The user's intent is separate
// from temporary pauses when the tab, chapter or dialog is hidden.
function Player(props: { inline?: boolean; onClose?: () => void }) {
  let canvas!: HTMLCanvasElement;
  let previous: number | null = null;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const [scene, setScene] = createSignal<Scene>();
  const still =
    motion.matches ||
    !!(navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData;
  const [poster, setPoster] = createSignal(still);
  const [playing, setPlaying] = createSignal(!still);
  const [visible, setVisible] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  const [seconds, setSeconds] = createSignal(0);
  const [holding, hold] = createSignal(false);
  const elapsed = createMemo(() => clock(seconds()));
  const ended = () => seconds() >= cycleSeconds;
  const sample = createMemo(() =>
    sampleJourney(
      poster() ? chapters[2].seek : Math.min(seconds(), cycleSeconds - 0.001),
    ),
  );
  const chapter = () => chapters[sample().index];
  const sign = () => trigrams[sample().sign];
  function paint(
    ink: Scene,
    state: ReturnType<typeof sampleJourney>,
    resize = false,
  ) {
    try {
      if (resize) ink.resize();
      ink.draw(state);
    } catch {
      setScene(undefined);
      setPlaying(false);
      setFailed(true);
    }
  }
  createEffect(
    () => [scene(), sample()] as const,
    ([ink, state]) => {
      if (ink) paint(ink, state);
    },
  );
  createEffect(
    () => !!scene() && playing() && visible() && !holding(),
    (active) => {
      if (!active) return;
      previous = null;
      let frame = requestAnimationFrame(tick);
      function tick(now: number) {
        if (document.hidden) return;
        previous ??= now;
        if (now - previous >= 32) {
          const next = Math.min(
            cycleSeconds,
            seconds() + (now - previous) / 1000,
          );
          previous = now;
          setSeconds(next);
          if (next >= cycleSeconds) {
            setPlaying(false);
            return;
          }
        }
        frame = requestAnimationFrame(tick);
      }
      return () => cancelAnimationFrame(frame);
    },
  );
  function seek(value: number) {
    previous = null;
    setPoster(false);
    setSeconds(value);
    if (value >= cycleSeconds) setPlaying(false);
  }
  function toggle() {
    if (ended()) seek(0);
    setPoster(false);
    setPlaying((value) => !value);
  }
  onSettled(() => {
    const opener = document.activeElement;
    const dialog = canvas.closest("dialog");
    const close = () => props.onClose?.();
    let disposed = false,
      loading = false;
    function prepare() {
      if (disposed || loading) return;
      loading = true;
      void import("../three/genesisInk.js")
        .then(({ createInkScene }) => {
          if (!disposed) setScene(createInkScene(canvas, hexagrams, trigrams));
        })
        .catch(() => {
          if (!disposed) {
            setPlaying(false);
            setFailed(true);
          }
        });
    }
    const preference = () => {
      if (motion.matches) setPlaying(false);
    };
    const release = () => hold(false);
    const visibility = () => {
      if (document.hidden) release();
      if (dialog) setVisible(!document.hidden);
    };
    const observer = new ResizeObserver(() => {
      const ink = scene();
      if (!ink || !canvas.clientWidth || !canvas.clientHeight) return;
      paint(ink, sample(), true);
    });
    observer.observe(canvas);
    let unwatch: (() => void) | undefined;
    if (dialog) {
      dialog.showModal();
      dialog.addEventListener("close", close);
      visibility();
      prepare();
    } else {
      unwatch = observeStage(
        canvas.closest("section")!,
        (active) => {
          setVisible(active);
          if (active) prepare();
        },
        prepare,
      );
    }
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", preference);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      disposed = true;
      unwatch?.();
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", preference);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      if (dialog) {
        dialog.removeEventListener("close", close);
        if (dialog.open) dialog.close();
        if (opener instanceof HTMLElement && opener.isConnected)
          opener.focus({ preventScroll: true });
      }
    };
  });
  return (
    <div class="player">
      <header>
        <h2>易之演化</h2>
        <Show when={!props.inline}>
          <button
            type="button"
            class="close"
            aria-label="关闭动画"
            autofocus
            onClick={() => canvas.closest("dialog")?.close()}
          >
            <X size={23} />
          </button>
        </Show>
      </header>
      <div class="cinema">
        <canvas
          ref={(el) => {
            canvas = el;
          }}
          aria-hidden="true"
        />
      </div>
      <div class="caption" aria-live="polite">
        <h3>
          {failed()
            ? "动画加载失败"
            : sign()
              ? sign().name + " · " + sign().image
              : chapter().title}
        </h3>
        <p>
          {failed()
            ? "请刷新重试，或继续向下浏览。"
            : sign()
              ? verses[sample().sign]
              : chapter().line}
        </p>
      </div>
      <div class="controls">
        <button
          type="button"
          class="toggle"
          disabled={!scene()}
          aria-label={
            playing() ? "暂停动画" : ended() ? "重播动画" : "播放动画"
          }
          onClick={toggle}
        >
          <Show
            when={playing()}
            fallback={
              <Show when={ended()} fallback={<Play size={19} />}>
                {" "}
                <RotateCcw size={19} />{" "}
              </Show>
            }
          >
            <Pause size={19} />
          </Show>
        </button>
        <input
          type="range"
          min="0"
          max={cycleSeconds}
          step="0.1"
          disabled={!scene()}
          value={seconds()}
          aria-label="动画进度"
          aria-valuetext={elapsed() + "，共 1 分 8 秒"}
          style={{ "--position": (seconds() / cycleSeconds) * 100 + "%" }}
          onPointerDown={() => hold(true)}
          onInput={(e) => seek(e.currentTarget.valueAsNumber)}
        />
        <time>
          {elapsed()} <span>/ {clock(cycleSeconds)}</span>
        </time>
        <button
          type="button"
          class="restart"
          aria-label="从头播放"
          disabled={!scene()}
          onClick={() => {
            seek(0);
            setPlaying(true);
          }}
        >
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  );
}
