import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onSettled,
  Show,
} from "solid-js";
import { Portal } from "@solidjs/web";
import { ArrowRight, Pause, Play, RotateCcw, X } from "../icons";
import { acts, filmSeconds, sampleDippers } from "../three/dipperTimeline.ts";
import { sx } from "./DipperFilm.stylex";
import "./DipperFilm.css";

type Scene = ReturnType<
  typeof import("../three/dipperScene.ts").createDipperScene
>;

const clock = (n: number) => "00:" + String(Math.floor(n)).padStart(2, "0");

export default function DipperFilm(props: {
  onClose: () => void;
  onRead: () => void;
}) {
  let dialog!: HTMLDialogElement,
    canvas!: HTMLCanvasElement,
    verse!: HTMLDivElement,
    stage!: HTMLDivElement;
  let previous: number | null = null;
  const [scene, setScene] = createSignal<Scene>();
  const [failed, setFailed] = createSignal(false);
  const [playing, setPlaying] = createSignal(true);
  const [visible, setVisible] = createSignal(!document.hidden);
  const [scrubbing, setScrubbing] = createSignal(false);
  const [time, setTime] = createSignal(0);
  const frame = createMemo(() => sampleDippers(time()));
  const chapter = createMemo(() => frame().chapter);
  const caption = createMemo(() => frame().line);
  const elapsed = createMemo(() => clock(time()));
  const ended = () => time() >= filmSeconds;

  createEffect(caption, () => {
    if (
      !verse ||
      !playing() ||
      scrubbing() ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const fade = verse.animate([{ opacity: 0.25 }, { opacity: 1 }], {
      duration: 580,
      easing: "ease-out",
    });
    return () => fade.cancel();
  });
  createEffect(
    () => [scene(), frame()] as const,
    ([sky, state]) => sky?.draw(state),
  );
  createEffect(
    () => !!scene() && visible() && playing() && !scrubbing(),
    (active) => {
      if (!active) return;
      previous = null;
      let raf = requestAnimationFrame(tick);
      function tick(now: number) {
        if (!dialog.open) return;
        previous ??= now;
        if (now - previous >= 32) {
          const next = Math.min(filmSeconds, time() + (now - previous) / 1000);
          previous = now;
          setTime(next);
          if (next >= filmSeconds) {
            setPlaying(false);
            return;
          }
        }
        raf = requestAnimationFrame(tick);
      }
      return () => cancelAnimationFrame(raf);
    },
  );

  function seek(t: number) {
    previous = null;
    setTime(t);
    if (t >= filmSeconds) setPlaying(false);
  }
  function toggle() {
    if (ended()) seek(0);
    setPlaying((v) => !v);
  }

  onSettled(() => {
    const opener = document.activeElement;
    const close = () => props.onClose();
    const visibility = () => {
      setVisible(!document.hidden);
      if (document.hidden) setScrubbing(false);
    };
    const release = () => setScrubbing(false);
    const observer = new ResizeObserver(() => {
      if (!dialog.open) return;
      const sky = scene();
      sky?.resize();
      sky?.draw(frame());
    });
    dialog.showModal();
    dialog.addEventListener("close", close);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    observer.observe(canvas);
    observer.observe(stage);
    void import("../three/dipperScene.ts")
      .then(({ createDipperScene }) => {
        if (dialog.open) setScene(createDipperScene(canvas, stage));
      })
      .catch(() => {
        if (dialog.open) {
          setFailed(true);
          setPlaying(false);
        }
      });
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      dialog.removeEventListener("close", close);
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  });
  return (
    <Portal>
      <dialog
        ref={(el) => {
          dialog = el;
        }}
        aria-label="紫微垣动画"
        class="dipper-film"
        data-lenis-prevent=""
      >
        <canvas
          ref={(el) => {
            canvas = el;
          }}
          role="img"
          aria-label="紫微垣与南北斗示意图。北极星居中，金色北斗七星在上，青色南斗六星在下。"
        />
        <header class={sx.row}>
          <div class={["dipper-mark", sx.row]}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="16" cy="16" r="11.5" stroke="currentColor" />
              <ellipse
                cx="16"
                cy="16"
                rx="16"
                ry="5"
                transform="rotate(-36 16 16)"
                stroke="currentColor"
                stroke-width=".8"
              />
              <path
                d="m16 7 1.8 7.2L25 16l-7.2 1.8L16 25l-1.8-7.2L7 16l7.2-1.8Z"
                fill="currentColor"
              />
            </svg>
            紫微垣
          </div>
          <button
            type="button"
            class={["dipper-read", sx.tap]}
            onClick={() => props.onRead()}
          >
            点读星图 <ArrowRight size={15} />
          </button>
          <button
            type="button"
            class={sx.tap}
            autofocus
            aria-label="关闭动画"
            onClick={() => dialog.close()}
          >
            <X size={22} />
          </button>
        </header>
        <div
          class="dipper-stage"
          ref={(el) => {
            stage = el;
          }}
          aria-hidden="true"
          onClick={() => {
            if (scene()) toggle();
          }}
        />
        <div class="dipper-console">
          <div
            ref={(el) => {
              verse = el;
            }}
            class="dipper-verse"
            aria-live="polite"
            aria-atomic="true"
          >
            <Show
              when={!failed()}
              fallback={
                <>
                  <h2>动画加载失败</h2>
                  <p>请关闭后重试，或点读星图。</p>
                </>
              }
            >
              <h2>{chapter().title}</h2>
              <p>{caption()}</p>
            </Show>
          </div>
          <div
            class={["dipper-acts", sx.row]}
            role="group"
            aria-label="选段播放"
          >
            <For each={acts}>
              {(act) => (
                <button
                  type="button"
                  class={sx.tap}
                  disabled={!scene()}
                  aria-current={chapter() === act ? "step" : undefined}
                  onClick={() => {
                    seek(act.at);
                    setPlaying(true);
                  }}
                >
                  {act.name}
                </button>
              )}
            </For>
          </div>
          <div class={["dipper-controls", sx.row]}>
            <button
              type="button"
              class={sx.tap}
              disabled={!scene()}
              aria-label={
                playing() ? "暂停动画" : ended() ? "重播动画" : "播放动画"
              }
              onClick={toggle}
            >
              <Show
                when={playing()}
                fallback={
                  <Show when={ended()} fallback={<Play size={20} />}>
                    <RotateCcw size={20} />
                  </Show>
                }
              >
                <Pause size={20} />
              </Show>
            </button>
            <input
              type="range"
              min="0"
              max={filmSeconds}
              step="0.1"
              value={time()}
              disabled={!scene()}
              aria-label="动画进度"
              aria-valuetext={elapsed() + "，共 " + filmSeconds + " 秒"}
              style={{ "--passed": (time() / filmSeconds) * 100 + "%" }}
              onPointerDown={() => setScrubbing(true)}
              onInput={(e) => seek(e.currentTarget.valueAsNumber)}
            />
            <time>
              {elapsed()} <span>/ {clock(filmSeconds)}</span>
            </time>
          </div>
        </div>
      </dialog>
    </Portal>
  );
}
