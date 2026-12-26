import { createEffect, createSignal, onSettled, Show, untrack } from "solid-js";
import { Pause, Play } from "../icons";
import "./XuScene.css";

export interface XuArt {
  draw: (seconds: number, still: boolean) => void;
  dispose: () => void;
}

// Only the closest eligible chapter drives an animation loop. Measurements
// happen on scroll/resize, independently of the frame clock.
interface Stage {
  element: HTMLElement;
  activate: (active: boolean) => void;
}
const stages = new Set<Stage>();
let pending = 0;
let dialogs: MutationObserver | undefined;
function chooseStage() {
  pending = 0;
  let best: Stage | undefined,
    distance = Infinity;
  if (
    !document.hidden &&
    !document.querySelector("dialog[open], .mobile-navigation")
  ) {
    for (const entry of stages) {
      const { top, bottom, height } = entry.element.getBoundingClientRect();
      const visible = Math.min(window.innerHeight, bottom) - Math.max(0, top);
      if (!height || visible < 0.55 * Math.min(height, window.innerHeight))
        continue;
      const d = Math.abs((top + bottom - window.innerHeight) / 2);
      if (d < distance) {
        distance = d;
        best = entry;
      }
    }
  }
  for (const entry of stages) entry.activate(best === entry);
}
function queueStage() {
  if (!pending) pending = requestAnimationFrame(chooseStage);
}
function visibility() {
  if (document.hidden) {
    cancelAnimationFrame(pending);
    chooseStage();
  } else queueStage();
}

export function observeStage(
  element: HTMLElement,
  activate: Stage["activate"],
  prepare: () => void,
) {
  const entry = { element, activate };
  if (!stages.size) {
    window.addEventListener("scroll", queueStage, { passive: true });
    window.addEventListener("resize", queueStage);
    document.addEventListener("visibilitychange", visibility);
    dialogs = new MutationObserver((records) => {
      if (
        records.some(
          (r) =>
            r.type === "attributes" ||
            [...r.addedNodes, ...r.removedNodes].some(
              (n) =>
                n instanceof Element && n.matches("dialog, .mobile-navigation"),
            ),
        )
      )
        queueStage();
    });
    dialogs.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open"],
    });
  }
  stages.add(entry);
  const lazy = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        lazy.disconnect();
        prepare();
      }
      queueStage();
    },
    { rootMargin: "200px 0px" },
  );
  lazy.observe(element);
  queueStage();
  return () => {
    lazy.disconnect();
    stages.delete(entry);
    if (!stages.size) {
      dialogs?.disconnect();
      dialogs = undefined;
      window.removeEventListener("scroll", queueStage);
      window.removeEventListener("resize", queueStage);
      document.removeEventListener("visibilitychange", visibility);
      cancelAnimationFrame(pending);
      pending = 0;
    } else queueStage();
  };
}

export default function XuScene(props: {
  label: string;
  load: (canvas: HTMLCanvasElement) => Promise<XuArt>;
  changeKey?: number | string;
  poster?: boolean;
}) {
  let canvas!: HTMLCanvasElement, box!: HTMLDivElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const [paused, pause] = createSignal(
    motion.matches ||
      !!(navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData,
  );
  const [ready, setReady] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  let redraw = () => {};
  createEffect(
    () => [props.changeKey, paused()] as const,
    () => untrack(redraw),
  );
  onSettled(() => {
    let scene: XuArt | undefined,
      preparing = false,
      destroyed = false,
      active = false;
    let time = 0,
      raf = 0,
      last: number | undefined,
      due = 0,
      drawn = false;
    let quality = 1,
      slow = 0,
      frames = 0;
    const load = untrack(() => props.load);
    function resize() {
      const { width: w, height: h } = box.getBoundingClientRect();
      if (!w || !h) return;
      const dpr =
        Math.min(
          window.devicePixelRatio || 1,
          w <= 760 ? 1.5 : 2,
          Math.sqrt(2300000 / (w * h)),
        ) * quality;
      const width = Math.round(w * dpr),
        height = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        drawn = false;
      }
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = undefined;
    }
    function fail() {
      if (destroyed) return;
      setFailed(true);
      stop();
      setReady(false);
      scene?.dispose();
      scene = undefined;
    }
    function draw() {
      if (!scene || destroyed) return;
      try {
        scene.draw(time, paused() && time === 0);
        drawn = true;
      } catch {
        fail();
      }
    }
    function tick(now: number) {
      raf = 0;
      if (!active || paused() || !scene || destroyed || document.hidden) return;
      const dt = last === undefined ? 0 : now - last;
      // Anchor the cap to a running deadline. A late display frame must not
      // force the next on-time frame to be skipped on a 60/90/120 Hz phone.
      const interval = 1000 / (window.innerWidth <= 760 ? 30 : 60);
      if (!dt || now + 1 >= due) {
        due = !dt || now - due > interval ? now + interval : due + interval;
        time += Math.min(dt, 90) / 1000;
        last = now;
        if (dt > interval * 1.32) slow++;
        if (++frames >= 30) {
          if (slow > 10 && quality > 0.7) {
            quality *= 0.8;
            resize();
          }
          frames = slow = 0;
        }
        draw();
      }
      if (scene) raf = requestAnimationFrame(tick);
    }
    function sync() {
      if (!scene) return;
      if (!active || paused()) stop();
      else if (!raf) raf = requestAnimationFrame(tick);
      if (!drawn && !document.hidden) draw();
    }
    function prepare() {
      if (preparing || destroyed || (props.poster && paused())) return;
      preparing = true;
      resize();
      void load(canvas)
        .then((art) => {
          if (destroyed) {
            art.dispose();
            return;
          }
          scene = art;
          sync();
          if (scene) setReady(true);
        })
        .catch(fail);
    }
    const unwatch = observeStage(
      box,
      (v) => {
        active = v;
        if (v) prepare();
        sync();
      },
      prepare,
    );
    const observer = new ResizeObserver(() => {
      if (scene) {
        resize();
        sync();
      }
      queueStage();
    });
    observer.observe(box);
    const preference = () => pause(motion.matches);
    motion.addEventListener("change", preference);
    redraw = () => {
      if (active && !scene) prepare();
      drawn = false;
      sync();
    };
    return () => {
      destroyed = true;
      stop();
      unwatch();
      observer.disconnect();
      motion.removeEventListener("change", preference);
      scene?.dispose();
      redraw = () => {};
    };
  });
  return (
    <div
      class="xu-scene"
      ref={(el) => {
        box = el;
      }}
      data-ready={ready() ? "true" : "false"}
    >
      <canvas
        aria-hidden="true"
        ref={(el) => {
          canvas = el;
        }}
      />
      <Show when={ready() || (props.poster && paused() && !failed())}>
        <button
          type="button"
          class="xu-motion"
          aria-label={(paused() ? "播放" : "暂停") + props.label + "动画"}
          onClick={() => pause((v) => !v)}
        >
          <Show when={paused()} fallback={<Pause size={16} />}>
            <Play size={16} />
          </Show>
        </button>
      </Show>
    </div>
  );
}
