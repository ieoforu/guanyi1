import { sx } from "./TaijiDial.stylex";
import { merge } from "solid-js";
import { cell, onCleanup, classes, makeEmitter, nodeRef } from "../state";
import { cycleSeconds, turnSeconds } from "../three/genesisTimeline.js";
import "./TaijiDial.css";
export default function TaijiDial(incoming: any = {}) {
  const props = merge({ paused: false }, incoming);
  const emit = makeEmitter(props);
  const dial = cell(null),
    held = cell(false);
  let pointer = null,
    timer,
    angle = null,
    tap = false;
  let x0, y0, cx, cy;

  // Apply the current frame directly, without re-rendering the page every tick.
  function showTime(seconds) {
    dial.value.style.setProperty("--turn", seconds / cycleSeconds);
  }
  function direction(x, y) {
    // A finger crossing the centre has no reliable angle.
    return Math.hypot(x - cx, y - cy) < 10 ? null : Math.atan2(y - cy, x - cx);
  }
  function start(e) {
    if (pointer !== null || !e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    dial.value.setPointerCapture(pointer);
    const box = dial.value.getBoundingClientRect();
    cx = box.left + box.width / 2;
    cy = box.top + box.height / 2;
    x0 = e.clientX;
    y0 = e.clientY;
    tap = true;
    timer = setTimeout(() => {
      tap = false;
      held.value = true;
      angle = direction(x0, y0);
      emit("hold", true);
    }, 380);
  }
  function move(e) {
    if (e.pointerId !== pointer) return;
    if (!held.value) {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 12) {
        tap = false;
        clearTimeout(timer);
      }
      return;
    }
    const next = direction(e.clientX, e.clientY);
    if (angle !== null && next !== null) emit("turn", turnSeconds(angle, next));
    angle = next;
  }
  function finish(e) {
    if (e.pointerId !== pointer) return;
    clearTimeout(timer);
    pointer = null;
    if (held.value) {
      held.value = false;
      emit("hold", false);
    } else if (tap && e.type === "pointerup") emit("toggle");
  }
  onCleanup(() => clearTimeout(timer));
  props.expose?.({
    showTime,
  });
  return (
    <>
      <button
        data-s-taijidial=""
        ref={nodeRef(dial)}
        type="button"
        aria-label={props.paused ? "继续播放" : "暂停播放"}
        aria-description="长按后顺时针快进，逆时针回放，一圈为整段动画。也可用左右方向键。"
        class={classes("taiji-dial", sx.taijiDial, {
          held: held.value,
          paused: props.paused,
        })}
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
        onClick={($event) => {
          $event.preventDefault();
          {
            $event.detail === 0 && emit("toggle");
          }
        }}
        onKeyDown={($event) => {
          (($event) => {
            if ($event.key !== "ArrowLeft") return;
            $event.preventDefault();
            {
              emit("turn", -1);
            }
          })($event);
          if ($event.key !== "ArrowRight") return;
          $event.preventDefault();
          {
            emit("turn", 1);
          }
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
          <g data-s-taijidial="" class={"fish " + sx.fish}>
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
