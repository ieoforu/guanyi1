import { sx } from "./CelestialOpening.stylex";
import { onSettled } from "solid-js";
import { createOpening } from "../three/celestialOpening.js";
import "./CelestialOpening.css";
export default function CelestialOpening(incoming: { onEnter: () => void }) {
  let canvas!: HTMLCanvasElement;
  onSettled(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const scene = createOpening(canvas);
    let disposed = false,
      visible = false;
    let frame = 0,
      time = 0,
      last = null;
    function tick(now: number) {
      if (disposed) return;
      if (last === null || now - last >= 32) {
        if (last !== null) time += (now - last) / 1000;
        last = now;
        scene.draw(time);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = null;
      if (!disposed && visible && !document.hidden && !motion.matches)
        frame = requestAnimationFrame(tick);
    }
    function resize() {
      scene.resize();
      scene.draw(time);
    }
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibilityObserver.observe(canvas);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      visibilityObserver?.disconnect();
      resizeObserver?.disconnect();
      motion?.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  });

  return (
    <>
      <div data-s-celestialopening="" class={["sky", sx.sky]}>
        <div data-s-celestialopening="" aria-hidden="true" class="panorama" />
        <canvas
          data-s-celestialopening=""
          ref={(el) => {
            canvas = el;
          }}
          aria-hidden="true"
        />
        <div data-s-celestialopening="" class="word gold">
          {"GUANYI"}
        </div>
        <h1 data-s-celestialopening="">
          <span data-s-celestialopening="" class="gold">
            {"观易"}
          </span>
          <i data-s-celestialopening="" aria-hidden="true">
            {"易"}
          </i>
        </h1>
        <div data-s-celestialopening="" class={["arts", sx.arts]}>
          {"紫微斗数　·　奇门　·　六爻"}
        </div>
        <div data-s-celestialopening="" class={["motto", sx.motto]}>
          <span data-s-celestialopening="" class="gold">
            {"观天察地"}
          </span>
        </div>
        <p data-s-celestialopening="" class={["line", sx.line]}>
          {"知变 · 明理 · 观己"}
        </p>
        <button
          data-s-celestialopening=""
          type="button"
          class={["sky-enter", sx.skyEnter]}
          onClick={() => {
            incoming.onEnter();
          }}
        >
          <svg
            data-s-celestialopening=""
            viewBox="0 0 520 102"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs data-s-celestialopening="">
              <linearGradient data-s-celestialopening="" id="horizon-gold">
                <stop data-s-celestialopening="" stop-color="#854720" />
                <stop
                  data-s-celestialopening=""
                  offset=".19"
                  stop-color="#f2ab48"
                />
                <stop
                  data-s-celestialopening=""
                  offset=".5"
                  stop-color="#ffebaa"
                />
                <stop
                  data-s-celestialopening=""
                  offset=".81"
                  stop-color="#f2ac49"
                />
                <stop
                  data-s-celestialopening=""
                  offset="1"
                  stop-color="#854720"
                />
              </linearGradient>
              <linearGradient data-s-celestialopening="" id="inlay-fade">
                <stop data-s-celestialopening="" stop-color="white" />
                <stop
                  data-s-celestialopening=""
                  offset=".1"
                  stop-color="white"
                />
                <stop
                  data-s-celestialopening=""
                  offset=".28"
                  stop-color="black"
                />
                <stop
                  data-s-celestialopening=""
                  offset=".72"
                  stop-color="black"
                />
                <stop
                  data-s-celestialopening=""
                  offset=".9"
                  stop-color="white"
                />
                <stop
                  data-s-celestialopening=""
                  offset="1"
                  stop-color="white"
                />
              </linearGradient>
              <mask data-s-celestialopening="" id="mountains">
                <rect
                  data-s-celestialopening=""
                  width="520"
                  height="102"
                  fill="url(#inlay-fade)"
                />
              </mask>
              <clipPath data-s-celestialopening="" id="inlay">
                <use
                  data-s-celestialopening=""
                  href="#cartouche"
                  transform="translate(10 8) scale(.962 .843)"
                />
              </clipPath>
              <path
                data-s-celestialopening=""
                id="cartouche"
                d="M44 6H476Q491 6 495 21C522 30 522 72 495 81Q491 96 476 96H44Q29 96 25 81C-2 72-2 30 25 21Q29 6 44 6Z"
              />
            </defs>
            <use
              data-s-celestialopening=""
              href="#cartouche"
              fill="url(#horizon-gold)"
              stroke="#ffc874"
              stroke-width="2.8"
            />
            <use
              data-s-celestialopening=""
              href="#cartouche"
              fill="none"
              stroke="#763613"
              stroke-width="2"
              transform="translate(5 4) scale(.981 .922)"
            />
            <use
              data-s-celestialopening=""
              href="#cartouche"
              fill="none"
              stroke="#fff0a5"
              stroke-width="1.8"
              transform="translate(8 6) scale(.969 .882)"
            />
            <g
              data-s-celestialopening=""
              clip-path="url(#inlay)"
              mask="url(#mountains)"
              opacity=".7"
              style="mix-blend-mode:multiply"
            >
              <image
                data-s-celestialopening=""
                href="../assets/dawn.webp"
                x="0"
                y="-105"
                width="164"
                height="246"
              />
              <image
                data-s-celestialopening=""
                href="../assets/dawn.webp"
                x="356"
                y="-105"
                width="164"
                height="246"
              />
            </g>
            <use
              data-s-celestialopening=""
              href="#cartouche"
              fill="url(#horizon-gold)"
              opacity=".15"
            />
          </svg>
          <span data-s-celestialopening="">{"探索易之演化"}</span>
        </button>
        <button
          data-s-celestialopening=""
          type="button"
          class={["down", sx.down]}
          onClick={() => {
            incoming.onEnter();
          }}
        >
          <svg
            data-s-celestialopening=""
            viewBox="0 0 32 27"
            aria-hidden="true"
          >
            <path
              data-s-celestialopening=""
              d="M1 1 16 12 31 1M1 12 16 23 31 12"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
          {" 向下探索 "}
        </button>
      </div>
    </>
  );
}
