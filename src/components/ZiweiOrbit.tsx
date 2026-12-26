import { For, Show, createSignal, createUniqueId, onSettled } from "solid-js";
import { stars, dippers } from "../data/dippers.ts";
import { sx } from "./ZiweiOrbit.stylex";
import "./ZiweiOrbit.css";

function trace(indices: readonly number[]) {
  return indices.map((i) => stars[i].x + "," + stars[i].y).join(" ");
}
// Combine the etched graduation marks into a single path.
function graduation(count: number, radius: number, step: number) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count,
      r = radius - (i % step === 0 ? 12 : i % 3 === 0 ? 6 : 3);
    const p = (n: number) =>
      Math.round(320 + n * Math.cos(a)) +
      "," +
      Math.round(320 + n * Math.sin(a));
    d += "M" + p(radius) + "L" + p(r);
  }
  return d;
}
// Stylised gates on the north polar inset. Two separate walls of eight
// and seven stars, kept visually distinct from the two highlighted Dippers.
const walls = [
  [
    [-35, -73],
    [-64, -66],
    [-71, -39],
    [-89, -16],
    [-83, 18],
    [-64, 30],
    [-55, 57],
    [-26, 73],
  ],
  [
    [39, -73],
    [62, -49],
    [84, -31],
    [79, -5],
    [86, 17],
    [56, 39],
    [31, 72],
  ],
];
const scaleMarks = graduation(240, 291, 10);
const ornament = Array.from({ length: 12 }, (_, i) => i * 30);
const dust = Array.from({ length: 4 }, (_, i) => {
  let d = "";
  for (let j = 0; j < 130; j++) {
    const n = i * 130 + j + 1,
      a = n * 2.39996,
      r = Math.sqrt((n * 79.017) % 277) * 17;
    d +=
      "M" +
      (320 + r * Math.cos(a)).toFixed(1) +
      "," +
      (320 + r * Math.sin(a)).toFixed(1) +
      "h.1";
  }
  return d;
});

export default function ZiweiOrbit(props: {
  compact?: boolean;
  labels?: boolean;
  paused?: boolean;
  selected?: number;
  onSelect?: (index: number) => void;
}) {
  let root!: HTMLDivElement;
  const id = "dipper-" + createUniqueId() + "-";
  const fill = (key: string) => "url(#" + id + key + ")";
  const [visible, setVisible] = createSignal(false);
  onSettled(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(root);
    return () => observer.disconnect();
  });
  return (
    <div
      ref={(node) => {
        root = node;
      }}
      class={[
        "zw-orbit-art",
        sx.dial,
        {
          "is-compact": props.compact,
          "is-idle": !visible() || props.paused,
          "is-playing": props.paused === false,
        },
      ]}
    >
      <svg
        class="dipper-sky"
        viewBox="0 0 640 640"
        role="img"
        aria-label="紫微垣与南北斗分区示意。中央为北极星，金色北斗七星，青色南斗六星。"
      >
        <defs>
          <For each={["north", "south", "pole"]}>
            {(kind) => (
              <radialGradient id={id + kind}>
                <stop stop-color="#fff" stop-opacity=".98" />
                <stop
                  offset=".09"
                  stop-color={kind === "south" ? "#daffff" : "#fff4cc"}
                  stop-opacity=".98"
                />
                <stop
                  offset=".23"
                  stop-color={kind === "south" ? "#70dcff" : "#ffd77e"}
                  stop-opacity=".54"
                />
                <stop
                  offset=".5"
                  stop-color={kind === "south" ? "#51bcff" : "#ffac3a"}
                  stop-opacity=".16"
                />
                <stop
                  offset="1"
                  stop-color={kind === "south" ? "#3c80eb" : "#fa761a"}
                  stop-opacity="0"
                />
              </radialGradient>
            )}
          </For>
          <radialGradient id={id + "sky"}>
            <stop stop-color="#49416c" stop-opacity=".32" />
            <stop offset=".65" stop-color="#172d4d" stop-opacity=".43" />
            <stop offset="1" stop-color="#0e1624" stop-opacity=".15" />
          </radialGradient>
          <linearGradient id={id + "brass"} x1="0" y1="0" x2="1" y2=".7">
            <stop stop-color="#94724c" />
            <stop offset=".22" stop-color="#f8d89c" />
            <stop offset=".46" stop-color="#90623d" />
            <stop offset=".78" stop-color="#f9d99e" />
            <stop offset="1" stop-color="#ab785a" />
          </linearGradient>
          <path
            id={id + "light"}
            d="M0-36 1.9-5 18-18 5-1.9 34 0 5 1.9 18 18 2 5 0 36 -2 5 -18 18 -5 2 -34 0 -5-2 -18-18 -2-5Z"
          />
        </defs>
        <circle cx="320" cy="320" r="295" fill={fill("sky")} />
        <g class="dial-etch" stroke={fill("brass")} fill="none">
          <circle cx="320" cy="320" r="305" opacity=".28" />
          <circle cx="320" cy="320" r="295" stroke-width="1.6" opacity=".78" />
          <path d={scaleMarks} opacity=".86" stroke-width="1.35" />
          <circle cx="320" cy="320" r="273" opacity=".54" />
          <circle
            cx="320"
            cy="320"
            r="214"
            opacity=".35"
            stroke-dasharray="2 8"
          />
          <circle cx="320" cy="320" r="144" opacity=".21" />
          <g class="dial-drift">
            <For each={ornament}>
              {(angle) => (
                <g transform={`rotate(${angle} 320 320)`}>
                  <path d="M320 7l5 8-5 9-5-9Z" fill="#f7d69a" opacity=".85" />
                  <path d="M298 25Q311 24 320 36Q329 24 342 25" opacity=".7" />
                  <path d="M320 47v126" stroke-width=".75" opacity=".27" />
                </g>
              )}
            </For>
          </g>
          <g transform="rotate(-26 320 320)" opacity=".5">
            <ellipse cx="320" cy="320" rx="336" ry="97" stroke-width="1.3" />
            <ellipse cx="320" cy="320" rx="336" ry="104" opacity=".52" />
            <path d="M-16 320H656" opacity=".28" stroke-dasharray="2 8" />
            <circle cx="20" cy="364" r="4" fill="#f7c87b" />
            <circle cx="620" cy="276" r="4" fill="#f7c87b" />
          </g>
          <ellipse
            cx="320"
            cy="320"
            rx="312"
            ry="163"
            transform="rotate(31 320 320)"
            opacity=".26"
          />
        </g>
        <g
          stroke="#e9f4ff"
          stroke-linecap="round"
          fill="none"
          aria-hidden="true"
        >
          <For each={dust}>
            {(path, i) => (
              <path
                d={path}
                stroke-width={1 + i() * 0.42}
                opacity={0.22 + i() * 0.09}
              />
            )}
          </For>
        </g>
        <g transform="translate(320 320)" class="pole-star">
          <circle r="96" fill={fill("pole")} opacity=".52" />
          <g fill="none" stroke="#ebc886">
            <circle r="51" stroke-dasharray="1 5" opacity=".8" />
            <circle r="64" opacity=".29" />
            <For each={walls}>
              {(wall) => (
                <g
                  class="pole-wall"
                  opacity={props.selected === stars.length ? 1 : 0.78}
                >
                  <polyline
                    points={wall.map((point) => point.join(",")).join(" ")}
                    stroke="#c7acdd"
                    stroke-width={props.selected === stars.length ? 2 : 1.2}
                  />
                  <For each={wall}>
                    {([x, y]) => (
                      <circle
                        cx={x}
                        cy={y}
                        r={props.selected === stars.length ? 4 : 2.55}
                        fill="#f2dbff"
                        stroke="none"
                      />
                    )}
                  </For>
                </g>
              )}
            </For>
            <circle r="28" opacity=".66" />
          </g>
          <use
            href={"#" + id + "light"}
            fill="#f6d794"
            transform="scale(1.7)"
          />
          <circle r="9" fill="#fffbe5" />
        </g>
        <For each={dippers}>
          {(pair) => (
            <g
              class={["dipper-lines", pair.group]}
              fill="none"
              stroke="currentColor"
              stroke-linejoin="round"
              stroke-linecap="round"
            >
              <For each={[pair.path, pair.handle]}>
                {(path) => (
                  <>
                    <polyline
                      points={trace(path)}
                      opacity=".17"
                      stroke-width="7"
                    />
                    <polyline
                      points={trace(path)}
                      opacity=".91"
                      stroke-width="2.2"
                    />
                    <polyline
                      points={trace(path)}
                      pathLength={1}
                      class="dipper-trace"
                      stroke-width="3.2"
                      stroke="white"
                      stroke-dasharray=".09 .91"
                    />
                  </>
                )}
              </For>
            </g>
          )}
        </For>
        <For each={stars}>
          {(s, i) => (
            <g
              transform={`translate(${s.x} ${s.y})`}
              class={[
                "dipper-star",
                s.group,
                { "is-active": props.selected === i() },
              ]}
              style={{ "animation-delay": -(7 - (i() % 7)) * 0.39 + "s" }}
            >
              <circle r={s.r * 6.2} fill={fill(s.group)} />
              <g class="stellar-rays">
                <use
                  href={"#" + id + "light"}
                  fill="currentColor"
                  transform={"scale(" + s.r / 6 + ")"}
                />
                <circle r={s.r} fill="#fffef4" />
              </g>
              <circle
                class="star-target"
                r="22"
                stroke="currentColor"
                stroke-width="1.4"
                fill="none"
              />
              <Show when={props.labels}>
                <text x={s.dx} y={s.dy} text-anchor="middle">
                  {s.name}
                </text>
              </Show>
            </g>
          )}
        </For>
        <Show when={!props.compact}>
          <g class="dipper-engraving" text-anchor="middle">
            <text class="north" x="139" y="313">
              北斗七星
            </text>
            <text class="south" x="500" y="337">
              南斗六星
            </text>
            <Show when={props.labels}>
              <text x="320" y="276" fill="#f2d697">
                北极星
              </text>
            </Show>
          </g>
        </Show>
      </svg>
      <Show when={props.onSelect}>
        <button
          type="button"
          class={["dipper-pin", "polar-pin", sx.point]}
          aria-label="北极星与紫微垣"
          aria-pressed={props.selected === stars.length ? "true" : "false"}
          style={{ left: "50%", top: "50%" }}
          onClick={() => props.onSelect(stars.length)}
        />
        <For each={stars}>
          {(s, i) => (
            <button
              type="button"
              class={["dipper-pin", sx.point]}
              aria-label={(i() < 7 ? "北斗七星 · " : "南斗六星 · ") + s.name}
              aria-pressed={props.selected === i() ? "true" : "false"}
              style={{ left: s.x / 6.4 + "%", top: s.y / 6.4 + "%" }}
              onClick={() => props.onSelect(i())}
            />
          )}
        </For>
      </Show>
    </div>
  );
}
