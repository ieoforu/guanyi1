import { createUniqueId, For } from "solid-js";
import Hexagram from "./HexagramCanvas.tsx";

// Each layer has a separate contour and ink wash. The small variations
// in the distant ridges are seeded by the two trigrams.
function ridge(y: number, height: number, seed: number) {
  const path = [];
  for (let x = 0; x <= 744; x += 3) {
    const t = x / 744;
    const valley = 0.31 + Math.min(1, Math.abs(t - 0.59) * 3);
    const r =
      0.6 +
      0.19 * Math.sin(x / 47 + seed) +
      0.16 * Math.sin(x / 20.4 + seed * 2) +
      0.06 * Math.cos(x / 8.3 + seed) +
      0.032 * Math.sin(x + seed);
    path.push(x + " " + (y - height * valley * r).toFixed(1));
  }
  return "M" + path.join("L") + "V" + y + "H0Z";
}

export default function YiLandscape(props: {
  bits: number[];
  upper: number;
  lower: number;
}) {
  const uid = "yi-" + createUniqueId();
  const paint = (name: string) => "url(#" + uid + name + ")";
  return (
    <div class="yi-art">
      <svg aria-hidden="true" viewBox="0 0 740 370" preserveAspectRatio="none">
        <defs>
          <radialGradient id={uid + "light"} cx=".61" cy=".52" r=".49">
            <stop stop-color="#a2ddc2" stop-opacity=".6" />
            <stop offset=".43" stop-color="#479b8c" stop-opacity=".31" />
            <stop offset="1" stop-color="#15312f" stop-opacity="0" />
          </radialGradient>
          <linearGradient id={uid + "mist"} x2="0" y2="1">
            <stop stop-color="#559083" stop-opacity=".65" />
            <stop offset="1" stop-color="#86c0aa" stop-opacity=".04" />
          </linearGradient>
          <linearGradient id={uid + "slope"} x2=".18" y2="1">
            <stop stop-color="#184d48" />
            <stop offset=".93" stop-color="#102d2a" stop-opacity=".18" />
          </linearGradient>
          <linearGradient id={uid + "water"} x2="0" y2="1">
            <stop stop-color="#628e7a" stop-opacity=".4" />
            <stop offset=".92" stop-color="#103836" stop-opacity="0" />
          </linearGradient>
          <radialGradient id={uid + "moon"} cx=".54" cy=".46" r=".53">
            <stop stop-color="#122b2c" />
            <stop offset=".8" stop-color="#1e4342" />
            <stop offset="1" stop-color="#557a69" />
          </radialGradient>
        </defs>
        <rect width="740" height="370" fill={paint("light")} />
        <g fill="#ddf4dd" opacity=".68">
          <For each={Array.from({ length: 62 }, (_, i) => i)}>
            {(i) => (
              <circle
                cx={100 + ((i * 197) % 628)}
                cy={26 + ((i * i * 11 + i * 7) % 204)}
                r={i % 9 === 0 ? 1.15 : 0.5}
              />
            )}
          </For>
        </g>
        <g stroke="#d1d7ab" fill="none" stroke-width=".8">
          <circle cx="444" cy="157" r="137" opacity=".2" />
          <circle
            cx="444"
            cy="157"
            r="111"
            opacity=".56"
            stroke-dasharray="1 6.75"
          />
          <circle cx="444" cy="157" r="88" opacity=".55" />
          <circle cx="444" cy="157" r="76" fill={paint("moon")} opacity=".95" />
          <path d="M300 157h23m242 0h23M444 13v18" opacity=".64" />
          <path d="M444 38l3.6 8-3.6 8-3.6-8Z" fill="#d5cea0" />
        </g>
        <path
          d={ridge(259, 117, props.upper)}
          fill={paint("mist")}
          stroke="#91bda6"
          stroke-opacity=".24"
          stroke-width=".65"
        />
        <path d={ridge(272, 93, props.lower + 2)} fill={paint("slope")} />
        <path
          d={ridge(279, 69, props.upper + props.lower + 4)}
          fill={paint("slope")}
        />
        <path d="M0 278H740V370H0Z" fill={paint("water")} />
        <g stroke="#c3d4b9" stroke-width=".8">
          <For each={Array.from({ length: 49 }, (_, i) => i)}>
            {(i) => (
              <path
                d={`M${402 + ((i * 67) % 82) - ((i * 13) % 37)} ${279 + i * 1.51}h${((i * 23) % 56) + 3}`}
                opacity={0.4 - i * 0.007}
              />
            )}
          </For>
        </g>
        <path
          d="M0 295q73-11 133-57t107-2q33 22 97 33l43 9-68 1 31 9-150 15-193 11zM740 169q-37 74-103 85l-49 19-31 6 99 6-28 7 112 14z"
          fill="#092522"
        />
        <path
          d="M0 240q135-8 241 47l71 18-82 4 20 7-250 40zM740 254l-88 28-61 22 39 5-89 14 199 33z"
          fill="#071716"
        />
        <g
          stroke="#89b8a7"
          opacity=".66"
          fill="none"
          stroke-width="1.2"
          stroke-linecap="round"
        >
          <path d="M244 117q7-3 14 2q4-9 14-10m5-14q5-1 10 4q5-6 12-5m-67 44q6 0 9 4q3-6 10-6" />
        </g>
        <g fill="#051714" transform="translate(518,295)">
          <path d="M-26-4q18 5 48-1l-6 7h-34Z" />
          <path d="M-10-3q3-11 17-5l6 5ZM-15-3l-1-8 3-3 2 4-1 7Z" />
          <circle cx="-14" cy="-15" r="1.9" />
          <path d="M-28 2l19-16" stroke="#061612" />
        </g>
      </svg>
      <Hexagram bits={props.bits} size="medium" />
    </div>
  );
}
