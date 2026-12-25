import { createEffect, createMemo, createSignal, onSettled } from "solid-js";
import { hexagrams, trigrams } from "../engine.js";
import {
  chapters,
  cycleSeconds,
  sampleJourney,
  verses,
} from "../three/genesisTimeline.js";

type Scene = ReturnType<typeof import("../three/genesisInk.js").createInkScene>;

function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
}

export default function LandingFilm(props: { onClose: () => void }) {
  let dialog!: HTMLDialogElement, canvas!: HTMLCanvasElement;
  let previous: number | null = null;
  const [scene, setScene] = createSignal<Scene>();
  const [failed, setFailed] = createSignal(false);
  const [playing, setPlaying] = createSignal(true);
  const [visible, setVisible] = createSignal(!document.hidden);
  const [seconds, setSeconds] = createSignal(0);
  const elapsed = createMemo(() => clock(seconds()));
  const ended = () => seconds() >= cycleSeconds;
  // The journey normally loops. Keep the final caption when the player stops.
  const sample = createMemo(() =>
    sampleJourney(Math.min(seconds(), cycleSeconds - 0.001)),
  );
  const chapter = () => chapters[sample().index];
  const sign = () => trigrams[sample().sign];

  createEffect(
    () => [scene(), sample()] as const,
    ([ink, state]) => {
      ink?.draw(state);
    },
  );

  createEffect(
    () => !!scene() && playing() && visible(),
    (active) => {
      if (!active) return;
      previous = null;
      let frame = requestAnimationFrame(tick);
      function tick(now: number) {
        if (!dialog.open) return;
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
    setSeconds(value);
    if (value >= cycleSeconds) setPlaying(false);
  }

  function toggle() {
    if (ended()) seek(0);
    setPlaying((running) => !running);
  }

  onSettled(() => {
    const opener = document.activeElement;
    const visibility = () => setVisible(!document.hidden);
    const close = () => props.onClose();
    const observer = new ResizeObserver(() => {
      if (!dialog.open) return;
      const ink = scene();
      ink?.resize();
      ink?.draw(sample());
    });
    dialog.showModal();
    dialog.addEventListener("close", close);
    document.addEventListener("visibilitychange", visibility);
    observer.observe(canvas);

    void import("../three/genesisInk.js")
      .then(({ createInkScene }) => {
        if (dialog.open) setScene(createInkScene(canvas, hexagrams, trigrams));
      })
      .catch(() => {
        if (!dialog.open) return;
        setPlaying(false);
        setFailed(true);
      });

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      dialog.removeEventListener("close", close);
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  });

  return (
    <dialog
      ref={(el) => {
        dialog = el;
      }}
      aria-label="易之演化"
      data-lenis-prevent=""
    >
      <div class="player">
        <header>
          易之演化
          <button
            type="button"
            class="close"
            aria-label="关闭动画"
            autofocus
            onClick={() => dialog.close()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 4l16 16M20 4 4 20" />
            </svg>
          </button>
        </header>
        <div class="cinema">
          <canvas
            ref={(el) => {
              canvas = el;
            }}
            aria-hidden="true"
          />
        </div>
        <div class="caption">
          <h2>
            {failed()
              ? "动画加载失败"
              : sign()
                ? sign().name + " · " + sign().image
                : chapter().title}
          </h2>
          <p>
            {failed()
              ? "请关闭后重试。"
              : sign()
                ? verses[sample().sign]
                : chapter().line}
          </p>
        </div>
        <div class="controls">
          <button
            type="button"
            class="toggle"
            disabled={failed()}
            aria-label={
              playing() ? "暂停动画" : ended() ? "重播动画" : "播放动画"
            }
            onClick={toggle}
          >
            <svg aria-hidden="true">
              <use href={playing() ? "#pause" : "#play"} />
            </svg>
          </button>
          <input
            type="range"
            min="0"
            max={cycleSeconds}
            step="0.1"
            disabled={failed()}
            value={seconds()}
            aria-label="动画进度"
            aria-valuetext={elapsed() + "，共 1 分 8 秒"}
            onInput={(event) => seek(event.currentTarget.valueAsNumber)}
          />
          <time>
            {elapsed()} / {clock(cycleSeconds)}
          </time>
        </div>
      </div>
    </dialog>
  );
}
