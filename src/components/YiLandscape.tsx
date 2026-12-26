import { createUniqueId, For } from "solid-js";
import Hexagram from "./HexagramCanvas.tsx";

// Keep the actual line drawing in HexagramCanvas. The two fine orbits
// vary with the upper and lower trigrams without adding any extra lines.
export default function YiLandscape(props: {
  bits: number[];
  upper: number;
  lower: number;
}) {
  const uid = "yi-" + createUniqueId();
  return (
    <div class="yi-art">
      <svg aria-hidden="true" viewBox="0 0 740 370" preserveAspectRatio="none">
        <defs>
          <radialGradient id={uid} cx=".6" cy=".425" r=".46">
            <stop stop-color="#08070d" />
            <stop offset=".37" stop-color="#1c1623" />
            <stop offset=".52" stop-color="#736077" stop-opacity=".34" />
            <stop offset="1" stop-color="#302738" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="740" height="370" fill={"url(#" + uid + ")"} />
        <g transform="translate(444 157)" stroke="#ddd1bc" fill="none">
          <circle r="89" opacity=".52" />
          <circle r="98" stroke-dasharray="1 7.1" opacity=".72" />
          <circle r="135" opacity=".21" />
          <ellipse
            rx="274"
            ry="96"
            transform={"rotate(" + (-16 + props.upper) + ")"}
            opacity=".28"
          />
          <ellipse
            rx="251"
            ry="114"
            transform={"rotate(" + (16 - props.lower) + ")"}
            opacity=".19"
          />
          <path d="M0-111l3 7-3 7-3-7Z" fill="#ede3d3" />
        </g>
        <g fill="#ede3d3">
          <For each={Array.from({ length: 80 }, (_, i) => i)}>
            {(i) => (
              <circle
                cx={100 + ((i * 197) % 628)}
                cy={26 + ((i * i * 11 + i * 7) % 305)}
                r={i % 9 === 0 ? 1.2 : 0.55}
                opacity={i % 9 === 0 ? 0.85 : 0.54}
              />
            )}
          </For>
        </g>
      </svg>
      <Hexagram bits={props.bits} size="medium" />
    </div>
  );
}
