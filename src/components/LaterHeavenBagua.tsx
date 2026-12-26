import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js";
import { ArrowUpRight, Pause, Play } from "../icons";
import { laterHeaven, cosmologySources } from "../data/cosmology.js";
import { sx } from "./LaterHeavenBagua.stylex";
import "./LaterHeavenBagua.css";

// The eight seasonal markers are a way to read the compass. They and the
// landscape captions are separate from the quotation in the received text.
const seasons = [
  {
    term: "春分",
    line: "一声春雷，草木从土里探出头来。震在东方，取万物初动之象。",
    sky: "#103338",
    mist: "#82dfbd",
    light: "#fff1bc",
    sun: [384, 208, 58],
  },
  {
    term: "立夏",
    line: "东南风拂过田野，禾苗齐齐俯身。风无形，望一眼田间便知道它来了。",
    sky: "#17404a",
    mist: "#9fd8b3",
    light: "#ffe2a8",
    sun: [234, 209, 44],
  },
  {
    term: "夏至",
    line: "日影短，白昼长，山川的轮廓清晰可见。离在南方，取明亮之象。",
    sky: "#422334",
    mist: "#fc8351",
    light: "#ffda8b",
    sun: [325, 229, 80],
  },
  {
    term: "立秋",
    line: "大地托起沉甸甸的谷穗。坤在西南，说的是土地承载和滋养万物。",
    sky: "#32313c",
    mist: "#e6ae59",
    light: "#ffe6aa",
    sun: [413, 253, 46],
  },
  {
    term: "秋分",
    line: "秋月落在湖心，人在岸边看水。“说”在这里读作“悦”，是收获时的欢喜。",
    sky: "#20283b",
    mist: "#90a6be",
    light: "#fff2d3",
    sun: [308, 175, 72],
  },
  {
    term: "立冬",
    line: "西北风起，冷暖交接。这里的“战”，写的是阴阳两气相遇时的激荡。",
    sky: "#141c3c",
    mist: "#a5a7eb",
    light: "#fbecd0",
    sun: [253, 152, 34],
  },
  {
    term: "冬至",
    line: "长夜里，溪水沿着山谷流向低处。坎在北方，取万物归藏之象。",
    sky: "#0d2447",
    mist: "#72bce6",
    light: "#e0f5ff",
    sun: [393, 190, 52],
  },
  {
    term: "立春",
    line: "山巅还有积雪，山脚已生新芽。艮在东北，冬尽春来，终而复始。",
    sky: "#34273e",
    mist: "#e9a495",
    light: "#ffe7b1",
    sun: [221, 294, 55],
  },
];

const stations = laterHeaven.map((g, index) => {
  const angle = Math.PI + (index * Math.PI) / 4;
  return {
    ...g,
    ...seasons[index],
    x: 50 + 38.2 * Math.cos(angle),
    y: 50 + 38.2 * Math.sin(angle),
  };
});

// Draw at the displayed pixel density only when the direction or size changes.
// Independent, seeded layers keep the same view when the phone is rotated.
function paintValley(canvas: HTMLCanvasElement, index: number, size: number) {
  const c = canvas.getContext("2d");
  if (!c) return;
  canvas.width = canvas.height = size;
  c.scale(size / 640, size / 640);
  const {
    sky,
    mist,
    light,
    sun: [sx, sy, r],
  } = seasons[index];
  let seed = 4031 + index * 313;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function circle(
    x: number,
    y: number,
    radius: number,
    fill: string | CanvasGradient,
  ) {
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.fillStyle = fill;
    c.fill();
  }
  function vertical(y: number, end: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function glow(x: number, y: number, radius: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color + "b0");
    g.addColorStop(0.42, color + "40");
    g.addColorStop(1, color + "00");
    circle(x, y, radius, g);
  }
  const horizon = 415;
  c.fillStyle = vertical(0, horizon, "#040b19", sky, mist);
  c.fillRect(0, 0, 640, 640);
  glow(sx, sy, 325, mist);
  for (let i = 0; i < (index === 5 ? 1200 : 280); i++) {
    const x = 640 * rand(),
      y = rand() * (index === 5 ? Math.max(80, 400 - 0.44 * x) : 300);
    c.globalAlpha = 0.15 + 0.75 * rand();
    circle(x, y, 0.3 + 1.3 * rand() ** 4, light);
  }
  c.globalAlpha = 1;
  glow(sx, sy, r * 2.2, light);
  circle(sx, sy, r, vertical(sy - r, sy + r, "#ffffed", light, light + "88"));
  // High cloud bands catch the light along only one edge.
  for (let i = 0; i < 86; i++) {
    const x = rand() * 850 - 155,
      y = rand() * 230 + 100;
    const len = 70 + rand() * 235;
    c.fillStyle = vertical(y, y + 14, light + "22", light + "00");
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + len / 4, y - 6, x + len, y + 2);
    c.quadraticCurveTo(x + len / 3, y + 23, x, y);
    c.fill();
  }
  // Mountain profiles in diminishing atmospheric perspective.
  const profiles: number[][] = [];
  for (let layer = 0; layer < 6; layer++) {
    const floor = horizon - 68 + layer * 13;
    const ridge: number[] = [];
    const offset = rand() * 11;
    const valley = sx + Math.sin(layer * 2.6) * 65;
    const profile = (x: number) => {
      const slope = Math.min(1, Math.abs(x - valley) / 287);
      const rough =
        0.48 +
        0.15 * Math.sin(x / 61 + offset * 2) +
        0.18 * Math.sin(x / 29 + offset) +
        0.076 * Math.cos(x / 14 + offset) +
        0.033 * Math.sin(x / 6) +
        0.019 * Math.cos(x / 2.2) +
        rand() * 0.016;
      return Math.min(
        horizon,
        floor +
          16 -
          rough * (slope + 0.14) * (222 - layer * 18 + (index === 7 ? 105 : 0)),
      );
    };
    for (let x = 0; x <= 640; x++) ridge.push(profile(x));
    profiles.push(ridge);
    c.beginPath();
    c.moveTo(0, horizon);
    ridge.forEach((h, x) => c.lineTo(x, h));
    c.lineTo(640, horizon);
    c.closePath();
    c.fillStyle = vertical(Math.min(...ridge), horizon, sky, "#031317", mist);
    c.globalAlpha = 0.34 + layer * 0.125;
    c.fill();
    c.globalAlpha = 1;
    c.save();
    c.clip();
    // Fine descending contour strokes and touches of snow along the high ridges.
    for (let k = 0; k < 22; k++) {
      c.beginPath();
      for (let x = 0; x <= 640; x += 2) {
        const y = ridge[x] + k * 3.3 + Math.sin(x / 31 + k * 0.29) * k * 0.8;
        c.lineTo(x + Math.sign(valley - x) * k * 1.7, y);
      }
      c.lineWidth = k === 0 ? 2 : 1;
      c.strokeStyle =
        k === 0
          ? light + "73"
          : index >= 6 && k < 4
            ? light + "47"
            : light + "0d";
      c.stroke();
    }
    c.restore();
    if (layer >= 3) {
      c.fillStyle = "#06141998";
      for (let x = 0; x < 640; x += 2) {
        const y = ridge[x],
          h = rand() * (layer - 2) * 4;
        c.beginPath();
        c.moveTo(x, y - h);
        c.lineTo(x - h * 0.23, y + 3);
        c.lineTo(x + h * 0.23, y + 3);
        c.fill();
      }
    }
    c.fillStyle = vertical(floor - 30, floor + 18, mist + "00", mist + "3e");
    c.fillRect(0, floor - 30, 640, 48);
  }
  // Wind over field crops and the grain harvest replace the lake in early
  // summer and early autumn. The distant furrows converge at the foothills.
  const field = index === 1 || index === 3;
  if (field) {
    c.fillStyle = vertical(horizon, 610, mist, sky, "#081718");
    c.fillRect(0, horizon, 640, 235);
    for (let k = -12; k < 13; k++) {
      for (let i = 0; i < 80; i++) {
        const d = rand() ** 2,
          h = 4 + d * 25;
        const x = 315 + (k + rand()) * (15 + 63 * d),
          y = horizon + 3 + 200 * d;
        c.strokeStyle = sky + "aa";
        c.lineWidth = 0.8 + d * 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 2, y - h * 0.65, x + h * 0.7, y - h);
        c.stroke();
        c.strokeStyle = light + "89";
        c.lineWidth = 1 + d * 3;
        c.beginPath();
        c.moveTo(x + h * 0.7, y - h);
        c.lineTo(x + h, y - h * 1.08);
        c.stroke();
      }
    }
  } else {
    // Dark reflections of the nearby ridge break into horizontal ripples.
    c.fillStyle = vertical(horizon, 620, mist, sky, "#020a11");
    c.fillRect(0, horizon, 640, 235);
    c.fillStyle = sky + "75";
    for (let i = 0; i < 2000; i++) {
      const x = Math.floor(640 * rand()),
        y = horizon + rand() * 166;
      c.fillStyle =
        y < 2 * horizon - profiles[4][x] ? sky + "55" : light + "29";
      c.fillRect(x, y, rand() * 31, rand() * 1.6);
    }
    for (let i = 0; i < 255; i++) {
      const d = rand() ** 2 * 187;
      c.globalAlpha = (1 - d / 187) * rand() * 0.85;
      c.fillStyle = light;
      c.fillRect(
        sx + (rand() - 0.5) * (2 * r - d * 0.27) - 9,
        horizon + d,
        4 + rand() * 26,
        1 + rand() * 1.8,
      );
    }
    c.globalAlpha = 1;
  }
  // A small flock in the distance, or snow above the river in deep winter.
  if (index === 6) {
    for (let i = 0; i < 320; i++)
      circle(rand() * 640, rand() * 640, rand() * 2.5, light + "a0");
  } else {
    c.strokeStyle = "#061518";
    for (let i = 0; i < 5; i++) {
      const x = (sx < 320 ? 395 : 150) + i * 21,
        y = 275 + i * 6 + rand() * 18;
      const w = 5 + rand() * 9;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x - w, y - 4);
      c.quadraticCurveTo(x - 2, y - 4, x, y + 2);
      c.quadraticCurveTo(x + 3, y - 4, x + w, y - 6);
      c.stroke();
    }
  }
  if (!field) {
    // A single punt gives the mountain range a human scale.
    c.save();
    c.translate(index % 2 ? 255 : 373, 478);
    c.fillStyle = "#081316";
    c.strokeStyle = "#081316";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-39, -8);
    c.quadraticCurveTo(0, 1, 42, -9);
    c.lineTo(28, 2);
    c.lineTo(-29, 2);
    c.fill();
    c.beginPath();
    c.moveTo(-22, -5);
    c.quadraticCurveTo(-10, -25, 9, -6);
    c.fill();
    circle(16, -22, 3, "#081316");
    c.beginPath();
    c.moveTo(9, -22);
    c.lineTo(15, -27);
    c.lineTo(23, -22);
    c.lineTo(18, -22);
    c.lineTo(20, -5);
    c.lineTo(10, -5);
    c.lineTo(14, -22);
    c.fill();
    c.beginPath();
    c.moveTo(10, -27);
    c.lineTo(34, 9);
    c.stroke();
    circle(-8, -8, 2, "#ffdd87");
    glow(-8, -8, 10, "#ffb54d");
    c.restore();
  }
  // Irregular twigs and foliage frame the shoreline like a painted fan.
  const leaves = [
    mist,
    mist,
    "#db7137",
    "#d69943",
    "#dc8140",
    "#8b8ac2",
    "#c9e9f5",
    "#f6ae9a",
  ][index];
  function branch(x: number, y: number, a: number, len: number, depth: number) {
    const nx = x + Math.cos(a) * len,
      ny = y + Math.sin(a) * len;
    c.strokeStyle = "#031218";
    c.lineWidth = 0.56 + depth ** 2 * 0.46;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(nx, ny);
    c.stroke();
    if (depth > 0) {
      branch(
        nx,
        ny,
        a + 0.68 * rand() - 0.09,
        len * (0.62 + rand() * 0.23),
        depth - 1,
      );
      branch(
        nx,
        ny,
        a - 0.76 * rand(),
        len * (0.56 + rand() * 0.28),
        depth - 1,
      );
    } else {
      for (let k = 0; k < (index === 6 ? 3 : 24); k++) {
        const dx = rand() * 39 - 20,
          dy = rand() * 19 - 10;
        circle(
          nx + dx,
          ny + dy,
          1 + rand() * 4,
          dy < -6 ? leaves + "99" : "#051219eb",
        );
      }
    }
  }
  c.save();
  if (sx <= 320) {
    c.translate(640, 0);
    c.scale(-1, 1);
  }
  if (!field) {
    branch(35, 592, -1.24, 113, 6);
    branch(65, 520, -0.43, 60, 5);
  }
  c.restore();
  c.fillStyle = vertical(495, 635, "#03090f00", "#03090f");
  c.fillRect(0, 495, 640, 145);
  for (let i = 0; i < 7200; i++) {
    c.fillStyle = rand() > 0.5 ? "#fff6e01a" : "#0312181e";
    c.fillRect(640 * rand(), 640 * rand(), 1, 1);
  }
}

const motes = Array.from({ length: 24 }, (_, i) => i);
const marks = Array.from({ length: 96 }, (_, i) => i);
const interval = 7200;
export default function LaterHeavenBagua(
  props: { onLibrary?: () => void } = {},
) {
  let root!: HTMLElement,
    view!: HTMLDivElement,
    first!: HTMLCanvasElement,
    second!: HTMLCanvasElement;
  const [index, setIndex] = createSignal(0);
  const [turn, setTurn] = createSignal(0);
  const [running, setRunning] = createSignal(false);
  const [visible, setVisible] = createSignal(false);
  const [size, setSize] = createSignal(0);

  const current = createMemo(() => stations[index()]);
  let pointerStart: { x: number; y: number; id: number } | undefined;

  function advance(step: number, manual = true) {
    if (manual) setRunning(false);
    setIndex((i) => (i + step + 8) % 8);
    setTurn((v) => v + step);
  }
  function choose(n: number) {
    const steps = (n - index() + 8) % 8;
    advance(steps > 4 ? steps - 8 : steps);
  }
  function key(event: KeyboardEvent, n: number) {
    const next = {
      ArrowRight: n + 1,
      ArrowDown: n + 1,
      ArrowLeft: n + 7,
      ArrowUp: n + 7,
      Home: 0,
      End: 7,
    }[event.key];
    if (typeof next !== "number") return;
    event.preventDefault();
    choose(next % 8);
    root
      .querySelectorAll<HTMLButtonElement>(".lh-choice")
      [next % 8].focus({ preventScroll: true });
  }
  let painted = "",
    layer = 0;
  createEffect(
    () => [visible(), size(), index()] as const,
    ([shown, pixels, active]) => {
      if (!shown || !pixels || painted === pixels + "." + active) return;
      layer = layer === 1 ? 2 : 1;
      paintValley(layer === 1 ? first : second, active, pixels);
      view.dataset.at = String(layer);
      painted = pixels + "." + active;
    },
  );
  createEffect(
    () => running() && visible(),
    (play) => {
      if (!play) return;
      const timer = window.setInterval(() => advance(1, false), interval);
      return () => window.clearInterval(timer);
    },
  );
  onSettled(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      if (media.matches) setRunning(false);
    };
    setRunning(!media.matches);
    let inView = false;
    const syncView = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        syncView();
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(view);
    const sizeObserver = new ResizeObserver(([entry]) =>
      setSize(
        Math.min(
          1060,
          Math.round(
            entry.contentRect.width * Math.max(1, window.devicePixelRatio),
          ),
        ),
      ),
    );
    sizeObserver.observe(view);
    media.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncView);
    return () => {
      observer.disconnect();
      sizeObserver.disconnect();
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncView);
    };
  });

  return (
    <section
      id="atlas-bagua"
      class="later-heaven atlas-chapter"
      ref={(el) => {
        root = el;
      }}
      aria-labelledby="later-heaven-title"
      style={{ "--lh-tone": current().mist, "--lh-sky": current().sky }}
    >
      <div class={["lh-layout", sx.layout]}>
        <header class="lh-top">
          <h2 id="later-heaven-title">后天八卦</h2>
          <button
            type="button"
            class={["lh-play", sx.action]}
            aria-label={running() ? "暂停后天八卦循环" : "播放后天八卦循环"}
            onClick={() => setRunning((x) => !x)}
          >
            <Show when={running()} fallback={<Play size={15} />}>
              <Pause size={15} />
            </Show>
            {running() ? "暂停" : "播放"}
          </button>
        </header>
        <div
          class={["lh-dial", sx.dial]}
          role="group"
          aria-label="选择后天八卦，南上北下，东左西右"
        >
          <div
            class="lh-view"
            ref={(el) => {
              view = el;
            }}
            aria-hidden="true"
            data-weather={index()}
            data-flow={running() && visible() ? "on" : "off"}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              pointerStart = {
                x: event.clientX,
                y: event.clientY,
                id: event.pointerId,
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={(event) => {
              const start = pointerStart;
              if (!start || start.id !== event.pointerId) return;
              pointerStart = undefined;
              const dx = event.clientX - start.x;
              if (
                Math.abs(dx) > 30 &&
                Math.abs(dx) > Math.abs(event.clientY - start.y)
              )
                advance(dx < 0 ? 1 : -1);
            }}
            onPointerCancel={() => {
              pointerStart = undefined;
            }}
          >
            <canvas
              ref={(el) => {
                first = el;
              }}
            />
            <canvas
              ref={(el) => {
                second = el;
              }}
            />
            <svg class="lh-weather" viewBox="0 0 640 640">
              <For each={motes}>
                {(i) => (
                  <circle
                    cx={40 + ((113 * i) % 560)}
                    cy={80 + ((i * 133) % 460)}
                    r={1.5 + (i % 3)}
                    style={{
                      "animation-delay": -i * 1.63 + "s",
                      "animation-duration": 5 + (i % 3) + "s",
                    }}
                  />
                )}
              </For>
            </svg>
          </div>
          <svg
            class="lh-engraving"
            viewBox="0 0 640 640"
            aria-hidden="true"
            fill="none"
          >
            <g stroke="#d6c08c">
              <circle cx="320" cy="320" r="174" stroke-opacity=".8" />
              <circle cx="320" cy="320" r="184" stroke-opacity=".4" />
              <circle
                cx="320"
                cy="320"
                r="194"
                stroke-dasharray="1 6.62"
                stroke-opacity=".75"
                stroke-width="2"
              />
              <circle cx="320" cy="320" r="301" stroke-opacity=".35" />
              <circle cx="320" cy="320" r="317" stroke-opacity=".27" />
              <For each={marks}>
                {(i) => (
                  <g transform={"rotate(" + i * 3.75 + " 320 320)"}>
                    <path
                      d={i % 4 === 0 ? "M320 4v15" : "M320 8v7"}
                      stroke-width={i % 4 === 0 ? 1.8 : 1}
                      stroke-opacity={i % 4 === 0 ? 0.88 : 0.44}
                    />
                  </g>
                )}
              </For>
              <For each={stations}>
                {(_, i) => (
                  <g transform={"rotate(" + (i() * 45 + 22.5) + " 320 320)"}>
                    <path d="M320 20V48 M320 70V104" stroke-opacity=".34" />
                    <path
                      d="M320 52l3 6-3 6-3-6Z"
                      fill="#dec795"
                      stroke="none"
                    />
                  </g>
                )}
              </For>
            </g>
            <g
              class="lh-needle"
              style={{ transform: "rotate(" + (turn() * 45 - 90) + "deg)" }}
              stroke="var(--lh-tone)"
            >
              <path
                d="M205 42A301 301 0 0 1 435 42L394 141A194 194 0 0 0 246 141Z"
                stroke="none"
                fill="var(--lh-tone)"
                fill-opacity=".09"
              />
              <path
                d="M205 42A301 301 0 0 1 435 42M246 141A194 194 0 0 1 394 141"
                stroke-width="2.5"
              />
              <path
                d="M320 141l-6-11h12Z M320 18l-6-9 6-9 6 9Z"
                fill="var(--lh-tone)"
              />
            </g>
          </svg>
          <For each={stations}>
            {(item, i) => (
              <button
                type="button"
                class={["lh-choice", sx.choice]}
                style={{ left: item.x + "%", top: item.y + "%" }}
                aria-label={
                  item.name +
                  "为" +
                  item.image +
                  "，" +
                  item.direction +
                  "方，" +
                  item.term +
                  "，属" +
                  item.element
                }
                aria-pressed={index() === i() ? "true" : "false"}
                onClick={() => choose(i())}
                onKeyDown={(event) => key(event, i())}
              >
                <svg
                  viewBox="0 0 42 26"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="5"
                >
                  <For each={item.bits}>
                    {(bit, j) => (
                      <path
                        d={bit ? "M0 0H42" : "M0 0H17M25 0H42"}
                        transform={"translate(0," + (23 - j() * 10) + ")"}
                      />
                    )}
                  </For>
                </svg>
                <span>
                  {item.name}
                  <small>{item.direction}</small>
                </span>
              </button>
            )}
          </For>
        </div>
        <div class="lh-reading">
          <div aria-live={running() ? "off" : "polite"} aria-atomic="true">
            <div class={["lh-sign", sx.row]}>
              <h3>
                {current().name}为{current().image}
              </h3>
              <p>
                {current().term}
                <em>·</em>
                {current().direction}方<em>·</em>属{current().element}
              </p>
            </div>
            <p class="lh-line">{current().line}</p>
            <div class={["lh-verse", sx.row]}>
              <q>{current().phrase}</q>
              <a
                class={sx.action}
                href={cosmologySources.bagua}
                target="_blank"
                rel="noopener noreferrer"
              >
                《说卦传》
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
          <div class={["lh-foot", sx.row]}>
            <span>点卦画，或横滑山水换时令</span>
            <Show when={props.onLibrary}>
              <button
                class={sx.action}
                type="button"
                onClick={() => props.onLibrary?.()}
              >
                读六十四卦 <ArrowUpRight size={15} />
              </button>
            </Show>
          </div>
        </div>
      </div>
    </section>
  );
}
