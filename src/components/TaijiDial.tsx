import { sx } from "./TaijiDial.stylex";
import { createSignal, onCleanup } from "solid-js";
import { cycleSeconds, turnSeconds } from "../three/genesisTimeline.js";
import "./TaijiDial.css";
export type DialHandle = { showTime: (seconds: number) => void };
type DialProps = {
  paused: boolean;
  ref: (dial: DialHandle) => void;
  onHold: (active: boolean) => void;
  onTurn: (delta: number) => void;
  onToggle: () => void;
};
export default function TaijiDial(incoming: DialProps) {
  let dial!: HTMLButtonElement;
  const [held, setHeld] = createSignal(false);
  let pointer: number | null = null,
    timer: ReturnType<typeof setTimeout>,
    angle: number | null = null,
    tap = false;
  let x0: number, y0: number, cx: number, cy: number;

  // Apply the current frame directly, without re-rendering the page every tick.
  function showTime(seconds: number) {
    dial.style.setProperty("--turn", String(seconds / cycleSeconds));
  }
  function direction(x: number, y: number) {
    // A finger crossing the centre has no reliable angle.
    return Math.hypot(x - cx, y - cy) < 10 ? null : Math.atan2(y - cy, x - cx);
  }
  function start(e: PointerEvent) {
    if (pointer !== null || !e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    dial.setPointerCapture(pointer);
    const box = dial.getBoundingClientRect();
    cx = box.left + box.width / 2;
    cy = box.top + box.height / 2;
    x0 = e.clientX;
    y0 = e.clientY;
    tap = true;
    timer = setTimeout(() => {
      tap = false;
      setHeld(true);
      angle = direction(x0, y0);
      incoming.onHold(true);
    }, 380);
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    if (!held()) {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 12) {
        tap = false;
        clearTimeout(timer);
      }
      return;
    }
    const next = direction(e.clientX, e.clientY);
    if (angle !== null && next !== null)
      incoming.onTurn(turnSeconds(angle, next));
    angle = next;
  }
  function finish(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    clearTimeout(timer);
    pointer = null;
    if (held()) {
      setHeld(false);
      incoming.onHold(false);
    } else if (tap && e.type === "pointerup") incoming.onToggle();
  }
  onCleanup(() => clearTimeout(timer));
  incoming.ref({
    showTime,
  });
  return (
    <>
      <button
        data-s-taijidial=""
        ref={(el) => {
          dial = el;
        }}
        type="button"
        aria-label={incoming.paused ? "继续播放" : "暂停播放"}
        aria-description="长按后顺时针快进，逆时针回放，一圈为整段动画。也可用左右方向键。"
        class={[
          "taiji-dial",
          sx.taijiDial,
          {
            held: held(),
            paused: incoming.paused,
          },
        ]}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onContextMenu={($event) => {
          $event.preventDefault();
        }}
        onTouchStart={($event) => {
          $event.stopPropagation();
        }}
        onTouchEnd={($event) => {
          $event.stopPropagation();
        }}
        onClick={(event) => {
          event.preventDefault();
          if (event.detail === 0) incoming.onToggle();
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          incoming.onTurn(event.key === "ArrowLeft" ? -1 : 1);
        }}
      >
        <svg data-s-taijidial="" viewBox="0 0 100 100" aria-hidden="true">
          <defs data-s-taijidial="">
            <linearGradient data-s-taijidial="" id="dial-gold" x2=".8" y2="1">
              <stop data-s-taijidial="" stop-color="#fff3c9" />
              <stop data-s-taijidial="" offset=".55" stop-color="#dbb475" />
              <stop data-s-taijidial="" offset="1" stop-color="#997040" />
            </linearGradient>
          </defs>
          <circle
            data-s-taijidial=""
            cx="50"
            cy="50"
            r="46"
            fill="#0e0c09"
            stroke="#745634"
            stroke-width="1.5"
          />
          <circle
            data-s-taijidial=""
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="#ecc98b"
            stroke-width="2.5"
            pathLength="1"
            stroke-dasharray="1"
            transform="rotate(-90 50 50)"
            class="elapsed"
          />
          <g data-s-taijidial="" class={["fish", sx.fish]}>
            <circle
              data-s-taijidial=""
              cx="50"
              cy="50"
              r="34"
              fill="#100e0d"
              stroke="#d4ae70"
              stroke-width="2"
            />
            <path
              data-s-taijidial=""
              d="M50 16a34 34 0 0 0 0 68a17 17 0 0 1 0-34a17 17 0 0 0 0-34"
              fill="url(#dial-gold)"
            />
            <circle
              data-s-taijidial=""
              cx="50"
              cy="33"
              r="5.5"
              fill="#100e0d"
            />
            <circle
              data-s-taijidial=""
              cx="50"
              cy="67"
              r="5.5"
              fill="#eac483"
            />
            <circle data-s-taijidial="" cx="50" cy="4" r="3" fill="#ffdf9b" />
          </g>
        </svg>
      </button>
    </>
  );
}
