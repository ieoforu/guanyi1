import { For, Show, merge } from "solid-js";
import { trigrams } from "../engine";
export default function DaoObject(incoming: any = {}) {
  const props = merge({ id: "dao" }, incoming);
  const angles = [0, 315, 270, 225, 45, 90, 135, 180];

  return (
    <>
      <svg viewBox="0 0 800 800" aria-hidden="true" class="dao-object">
        <defs>
          <radialGradient id={props.id + "face"} cx="32%" cy="20%" r="80%">
            <stop stop-color="#3b4240" />
            <stop offset=".42" stop-color="#151b1a" />
            <stop offset="1" stop-color="#060909" />
          </radialGradient>
          <linearGradient id={props.id + "edge"} x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#dde2d9" />
            <stop offset=".2" stop-color="#7c8982" />
            <stop offset=".48" stop-color="#222d29" />
            <stop offset=".7" stop-color="#a0aaa1" />
            <stop offset="1" stop-color="#18221d" />
          </linearGradient>
          <linearGradient id={props.id + "ivory"} x1="0" x2="1" y1="0" y2="1">
            <stop stop-color="#fffdf6" />
            <stop offset=".55" stop-color="#deded0" />
            <stop offset="1" stop-color="#a9b7a8" />
          </linearGradient>
          <radialGradient id={props.id + "gleam"} cx="25%" cy="5%" r="80%">
            <stop stop-color="#ffffff" stop-opacity=".18" />
            <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
          </radialGradient>
        </defs>
        <circle cx="400" cy="411" r="348" fill="#0a100d" />
        <circle cx="400" cy="400" r="348" fill={"url(#" + props.id + "edge)"} />
        <circle cx="400" cy="400" r="341" fill={"url(#" + props.id + "face)"} />
        <circle
          cx="400"
          cy="400"
          r="331"
          fill="none"
          stroke="#a3ac9b"
          stroke-opacity=".6"
        />
        <circle
          cx="400"
          cy="400"
          r="317"
          fill="none"
          stroke="#6d7a6c"
          stroke-opacity=".36"
        />
        <For each={Array.from({ length: 128 }, (_, i) => i + 1)}>
          {(k) => (
            <g transform={`rotate(${(k * 360) / 128} 400 400)`}>
              <path
                d={`M400 77 V${k % 4 === 0 ? 92 : 83}`}
                stroke="#c1c5b2"
                stroke-opacity={k % 4 === 0 ? 0.7 : 0.25}
                stroke-width={k % 4 === 0 ? 1.3 : 0.7}
              />
            </g>
          )}
        </For>
        <For each={trigrams}>
          {(t, i) => (
            <g transform={`rotate(${angles[i()]} 400 400)`}>
              <g
                transform="translate(400 157)"
                stroke="#c4c9b6"
                stroke-width="7"
                stroke-linecap="square"
              >
                <For each={[2, 1, 0]}>
                  {(j) => (
                    <g transform={`translate(0 ${(2 - j) * 17})`}>
                      <Show
                        when={t.bits[j]}
                        fallback={<path d="M-28 0H-7 M7 0H28" />}
                      >
                        <path d="M-28 0H28" />
                      </Show>
                    </g>
                  )}
                </For>
              </g>
              <text
                x="400"
                y="129"
                text-anchor="middle"
                fill="#b5c0aa"
                font-size="15"
                font-family="serif"
              >
                {t.name}
              </text>
            </g>
          )}
        </For>
        <circle
          cx="400"
          cy="400"
          r="191"
          fill="none"
          stroke="#7d8c7c"
          stroke-width=".8"
        />
        <circle
          cx="400"
          cy="400"
          r="177"
          fill="#080e0b"
          stroke="#b3beaa"
          stroke-opacity=".7"
          stroke-width="1.4"
        />
        <g transform="translate(400 400)">
          <path
            d="M0-164 A164 164 0 0 1 0 164 A82 82 0 0 1 0 0 A82 82 0 0 0 0-164"
            fill={"url(#" + props.id + "ivory)"}
          />
          <circle cx="0" cy="82" r="17" fill="#0c130e" />
          <circle cx="0" cy="-82" r="17" fill={"url(#" + props.id + "ivory)"} />
        </g>
        <circle
          cx="400"
          cy="400"
          r="340"
          fill={"url(#" + props.id + "gleam)"}
        />
      </svg>
    </>
  );
}
