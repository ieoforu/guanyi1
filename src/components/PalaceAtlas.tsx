import { For, Show, createSignal, createUniqueId } from "solid-js";
import { laterHeaven } from "../data/cosmology.js";
import { ArrowUpRight } from "../icons";
import { sx } from "./PalaceAtlas.stylex";
import "./PalaceAtlas.css";

// Keep this illustration independent of the full calendar and chart engine.
// A render test checks its positions against the production Qimen grid.
const digits = "〇一二三四五六七八九";
const directions = ["南", "西南", "西", "西北", "北", "东北", "东", "东南"];
const palaces = [4, 9, 2, 3, 5, 7, 8, 1, 6].map((n, index) => {
  const name = "〇坎坤震巽中乾兑艮离"[n];
  const gua = laterHeaven.find((g) => g.name === name);
  const direction = gua?.direction ?? "中央";
  return {
    n,
    name: name + digits[n],
    direction,
    element: gua?.element ?? "土",
    image: gua?.image,
    bits: gua?.bits,
    angle: directions.indexOf(direction) * 45,
    index,
  };
});

// White for odd, dark for even. Corner pairs form the traditional outer
// rectangles, with the odd groups along the axes and five at the centre.
const patterns = [
  [],
  [[0, 0]],
  [
    [-20, 0],
    [20, 0],
  ],
  [
    [0, -32],
    [0, 0],
    [0, 32],
  ],
  [
    [-21, -21],
    [21, -21],
    [21, 21],
    [-21, 21],
  ],
  [
    [-27, -27],
    [0, 0],
    [27, 27],
    [27, -27],
    [-27, 27],
  ],
  [
    [-33, -17],
    [0, -17],
    [33, -17],
    [33, 17],
    [0, 17],
    [-33, 17],
  ],
  [
    [-17, -39],
    [-17, -13],
    [-17, 13],
    [-17, 39],
    [17, 26],
    [17, 0],
    [17, -26],
  ],
  [
    [-31, -31],
    [0, -31],
    [31, -31],
    [31, 0],
    [31, 31],
    [0, 31],
    [-31, 31],
    [-31, 0],
  ],
  [
    [-38, -26],
    [0, -26],
    [38, -26],
    [-38, 0],
    [0, 0],
    [38, 0],
    [-38, 26],
    [0, 26],
    [38, 26],
  ],
];
function NumberDots(props: { n: number }) {
  const n = props.n;
  return (
    <g class="pa-dots">
      <path
        d={
          n === 5
            ? "M-27-27L27 27 M-27 27L27-27"
            : n === 9
              ? "M-38-26H38 M-38 0H38 M-38 26H38"
              : n === 7
                ? "M-17-39V39 M17-26V26"
                : "M" + patterns[n].join("L") + (n > 3 ? "Z" : "")
        }
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
      />
      <For each={patterns[n]}>
        {([x, y]) => (
          <circle
            cx={x}
            cy={y}
            r="9.5"
            fill={n % 2 ? "#fff2cf" : "#0a1014"}
            stroke={n % 2 ? "#fff4d5" : "currentColor"}
            stroke-width="2.7"
          />
        )}
      </For>
    </g>
  );
}

// Combine the 144 engraved ticks in two paths, including the longer mark
// every 7.5 degrees. Compass bearings increase clockwise from south.
function ticks(major: boolean) {
  return Array.from({ length: 144 }, (_, i) => {
    if ((i % 3 === 0) !== major) return "";
    const a = (i * Math.PI) / 72;
    const point = (r: number) =>
      [(r * Math.sin(a)).toFixed(2), (-r * Math.cos(a)).toFixed(2)].join(",");
    return "M" + point(302) + "L" + point(major ? 289 : 296);
  }).join("");
}
const majorTicks = ticks(true),
  minorTicks = ticks(false);

// Only the two indices turn, so the south-up reading never rotates away.
function Dial(props: {
  angle: number;
  center: boolean;
  direction: string;
  opposite: string;
  onDirection: (index: number) => void;
}) {
  const id = "pa-" + createUniqueId();
  const ink = (key: string) => "url(#" + id + key + ")";
  function selectBearing(event: MouseEvent & { currentTarget: SVGSVGElement }) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    const sector = (Math.round((Math.atan2(x, -y) * 4) / Math.PI) + 8) % 8;
    props.onDirection(
      palaces.find((p) => p.direction === directions[sector]).index,
    );
  }
  return (
    <svg
      class="pa-dial"
      onClick={selectBearing}
      viewBox="-330 -330 660 660"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id={id + "bronze"} x1=".15" x2=".9" y1="0" y2="1">
          <stop stop-color="#f6da9f" />
          <stop offset=".18" stop-color="#99643a" />
          <stop offset=".38" stop-color="#d7af6c" />
          <stop offset=".64" stop-color="#775234" />
          <stop offset=".85" stop-color="#e6bb74" />
          <stop offset="1" stop-color="#75512d" />
        </linearGradient>
        <linearGradient id={id + "lacquer"} x1="0" x2="1" y1="0" y2="1">
          <stop stop-color="#1a2223" />
          <stop offset=".38" stop-color="#10171b" />
          <stop offset=".76" stop-color="#090f11" />
          <stop offset="1" stop-color="#181e20" />
        </linearGradient>
        <radialGradient id={id + "rim"}>
          <stop stop-color="#121719" />
          <stop offset=".7" stop-color="#111618" />
          <stop offset=".88" stop-color="#221f1a" />
          <stop offset=".93" stop-color="#0c1113" />
          <stop offset="1" stop-color="#392c1c" />
        </radialGradient>
        <radialGradient id={id + "light"}>
          <stop stop-color="#fff4c7" />
          <stop offset=".17" stop-color="#ffc66d" stop-opacity=".73" />
          <stop offset="1" stop-color="#ffa839" stop-opacity="0" />
        </radialGradient>
        <g id={id + "cloud"} stroke="#b89258" stroke-width="1.4">
          <path
            d="M-157 0H-75c20 0 24-25 6-25-13 0-13 16-4 16h12
          c12 0 17-12 29-12s15 9 26 9h30 M-122 7h55c15 0 32-13 45-12
          M-103-9h16c10-42 64-32 63-9 M-36-21c-10-20-37-16-44 0"
          />
          <path
            d="M-50 8H64c16 0 12-17 1-17s-18 10-28 10H-3
          M26-13c6-30 52-33 58-8 11 0 12 11 24 11h26
          M87 0h78 M111 7h24 M15-19h17c6 0 9-10 21-10s15 10 24 10"
          />
        </g>
      </defs>
      <circle
        r="312"
        fill={ink("rim")}
        stroke={ink("bronze")}
        stroke-width="3"
      />
      <circle r="305" stroke="#b58d5c" stroke-opacity=".52" />
      <circle r="284" stroke={ink("bronze")} stroke-width="1.6" />
      <circle
        r="277"
        stroke="#9d8254"
        stroke-opacity=".62"
        stroke-dasharray="1 6"
      />
      <path d={majorTicks} stroke="#efc585" stroke-width="2" opacity=".95" />
      <path d={minorTicks} stroke="#efc585" stroke-width="1.2" opacity=".48" />
      <For each={[0, 90, 180, 270]}>
        {(a) => (
          <g transform={"rotate(" + a + ")"}>
            <use
              href={"#" + id + "cloud"}
              transform="translate(0 -199) scale(.78 .9)"
              opacity=".78"
            />
            <path
              d="M-105-241Q-76-262-31-255 M105-241Q76-262 31-255"
              stroke={ink("bronze")}
            />
            <path
              d="M-47-256l-8-3-8 4 8 2z M47-256l8-3 8 4-8 2z"
              fill="#baa271"
            />
          </g>
        )}
      </For>
      <For each={directions.filter((d) => d.length === 1)}>
        {(d, i) => (
          <g transform={"rotate(" + i() * 90 + ")"}>
            <g transform={"translate(0 -252) rotate(" + -i() * 90 + ")"}>
              <text
                x="0"
                y="10"
                text-anchor="middle"
                font-size="30"
                font-family="var(--gy-song)"
                fill={
                  props.direction === d
                    ? "#ffdd9c"
                    : props.opposite === d
                      ? "#a1d5cc"
                      : "#ccad7d"
                }
              >
                {d}
              </text>
            </g>
          </g>
        )}
      </For>
      <rect
        x="-185"
        y="-185"
        width="370"
        height="370"
        fill={ink("lacquer")}
        stroke={ink("bronze")}
        stroke-width="2.5"
      />
      <path
        d="M-180-180H180V180H-180Z M-60-180V180 M60-180V180 M-180-60H180 M-180 60H180"
        stroke={ink("bronze")}
        stroke-width="1.5"
        opacity=".84"
      />
      <For each={[0, 90, 180, 270]}>
        {(a) => (
          <g transform={"rotate(" + a + ")"}>
            <path
              d="M-187-132v-55h55 M-193-135v-32h-9v10h17 M-135-193h-32v-9h10v17"
              stroke="#ffe2a9"
              stroke-width="2"
            />
            <path d="M60 52l8 8-8 8-8-8z" fill="#0c1114" stroke="#ddb476" />
            <circle cx="60" cy="60" r="2.5" fill="#ddb476" />
          </g>
        )}
      </For>
      <g
        class="pa-index"
        style={{
          transform: "rotate(" + props.angle + "deg)",
          opacity: props.center ? 0 : 1,
        }}
      >
        <circle cy="-305" r="32" fill={ink("light")} />
        <path d="M0-326l12 14-12 25-12-25z" fill="#ffda8e" stroke="#fff2c6" />
        <path d="M0-326v39l-12-25z" fill="#b48344" />
        <path d="M0 324l10-13-10-22-10 22z" fill="#71a49c" stroke="#c6ede2" />
      </g>
    </svg>
  );
}

export default function PalaceAtlas(props: { onQimen: () => void }) {
  const [dots, setDots] = createSignal(false);
  const [active, setActive] = createSignal(1);
  const [angle, setAngle] = createSignal(0);
  const current = () => palaces[active()];
  const other = () => palaces[8 - active()];
  const center = () => active() === 4;
  const buttons: HTMLButtonElement[] = [];

  function choose(index: number) {
    setActive(index);
    const next = palaces[index];
    if (next.n !== 5)
      setAngle(
        (prev) => prev + (((next.angle - (prev % 360) + 540) % 360) - 180),
      );
  }

  function move(event: KeyboardEvent, index: number) {
    let target = index;
    switch (event.key) {
      case "ArrowLeft":
        if (index % 3 > 0) target--;
        break;
      case "ArrowRight":
        if (index % 3 < 2) target++;
        break;
      case "ArrowUp":
        if (index > 2) target -= 3;
        break;
      case "ArrowDown":
        if (index < 6) target += 3;
        break;
      default:
        return;
    }
    event.preventDefault();
    choose(target);
    buttons[target].focus({ preventScroll: true });
  }
  return (
    <section
      id="atlas-palaces"
      class="palace-atlas atlas-chapter"
      aria-labelledby="pa-title"
    >
      <div class={["pa-body", sx.body]}>
        <header class="pa-heading">
          <h2 id="pa-title">奇门九宫</h2>
          <p>
            {dots()
              ? "白点为阳，黑点为阴。轻点数一数。"
              : "南在上，北在下。轻点盘中任一宫。"}
          </p>
          <div
            class={["pa-modes", sx.modes]}
            role="group"
            aria-label="切换九宫图示"
          >
            <button
              type="button"
              class={sx.mode}
              aria-pressed={!dots() ? "true" : "false"}
              onClick={() => setDots(false)}
            >
              <svg
                viewBox="0 0 20 20"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path d="M1 1H19V19H1Z M7 1V19 M13 1V19 M1 7H19 M1 13H19" />
              </svg>
              九宫方位
            </button>
            <button
              type="button"
              class={sx.mode}
              aria-pressed={dots() ? "true" : "false"}
              onClick={() => setDots(true)}
            >
              <svg
                viewBox="0 0 20 20"
                width="18"
                height="18"
                stroke="currentColor"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M3 3L17 17 M3 17L17 3" />
                <circle cx="10" cy="10" r="2.5" />
                <circle cx="3" cy="3" r="2" />
                <circle cx="3" cy="17" r="2" />
                <circle cx="17" cy="3" r="2" />
                <circle cx="17" cy="17" r="2" />
              </svg>
              洛书点数
            </button>
          </div>
        </header>
        <div class="pa-instrument" data-view={dots() ? "dots" : "palaces"}>
          <Dial
            onDirection={choose}
            angle={angle()}
            center={center()}
            direction={current().direction}
            opposite={other().direction}
          />
          <div
            class={sx.squares}
            role="group"
            aria-label="九宫盘，南上北下，可用方向键选宫"
          >
            <For each={palaces}>
              {(p) => (
                <button
                  type="button"
                  class="pa-cell"
                  ref={(el) => {
                    buttons[p.index] = el;
                  }}
                  aria-label={
                    p.name +
                    "宫，" +
                    p.direction +
                    "，" +
                    (dots() ? digits[p.n] + "点" : "属" + p.element)
                  }
                  aria-pressed={active() === p.index ? "true" : "false"}
                  data-opposite={
                    !center() && other() === p ? "true" : undefined
                  }
                  onClick={() => choose(p.index)}
                  onKeyDown={(e) => move(e, p.index)}
                >
                  <svg viewBox="-60 -60 120 120" aria-hidden="true">
                    <g class="pa-symbol">
                      <Show
                        when={p.bits}
                        fallback={
                          <g fill="none" stroke="currentColor" stroke-width="2">
                            <circle cy="-19" r="16" />
                            <path d="M-9-19l9-9 9 9-9 9z" fill="currentColor" />
                          </g>
                        }
                      >
                        <For each={p.bits}>
                          {(bit, i) => (
                            <path
                              stroke="currentColor"
                              stroke-width="7.2"
                              fill="none"
                              transform={"translate(0 " + (-5 - 14 * i()) + ")"}
                              d={bit ? "M-27 0H27" : "M-27 0H-4 M4 0H27"}
                            />
                          )}
                        </For>
                      </Show>
                      <text
                        y="41"
                        text-anchor="middle"
                        fill="currentColor"
                        font-size="35"
                        font-family="var(--gy-song)"
                      >
                        {p.name}
                      </text>
                    </g>
                    <NumberDots n={p.n} />
                  </svg>
                </button>
              )}
            </For>
          </div>
        </div>
        <div class="pa-legend">
          <div aria-live="polite" aria-atomic="true">
            <div class={sx.row}>
              <h3>{current().name}宫</h3>
              <span class="pa-meta">
                {dots()
                  ? digits[current().n] +
                    "点 · " +
                    (current().n % 2 ? "奇数为阳" : "偶数为阴")
                  : current().direction + "　·　五行属" + current().element}
              </span>
            </div>
            <p>
              {dots()
                ? center()
                  ? "横、竖、斜三数相加，皆为十五。"
                  : digits[current().n] +
                    "、五、" +
                    digits[other().n] +
                    "三数相加，恰为十五。"
                : center()
                  ? "中宫居正中，八卦分列四周。"
                  : current().name[0] +
                    "为" +
                    current().image +
                    "，与" +
                    other().direction +
                    "方的" +
                    other().name +
                    "宫相对。"}
            </p>
          </div>
          <div class={["pa-actions", sx.row]}>
            <button
              type="button"
              class={sx.action}
              onClick={() => choose(center() ? 1 : 8 - active())}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path d="M3 11a6.5 6.5 0 0111-6l1 1M15 7a6.5 6.5 0 01-11 6l-1-1 M15 2v4h-4M3 16v-4h4" />
              </svg>
              {center() ? "回到离九宫" : "切换对宫"}
            </button>
            <button
              type="button"
              class={sx.action}
              onClick={() => props.onQimen()}
            >
              进入奇门遁甲 <ArrowUpRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
