import { For } from "solid-js";
// Fine engraved ridges. They become quieter toward the text on the left.
function ridge(layer: number, line: number) {
  const points = [];
  for (let i = 0; i <= 260; i++) {
    const x = i * 2;
    const rise =
      26 * Math.sin(x / 70 + layer * 2) +
      16 * Math.cos(x / 31 - layer) +
      4 * Math.sin(x / 8 + layer);
    const grain =
      2 * Math.cos(x * 0.47 + layer) +
      1.8 * Math.cos(x * 2.03) +
      2.9 * Math.sin(x * 0.28 + line * 0.14);
    const y =
      120 +
      layer * 24 +
      rise +
      grain +
      line * 3.8 +
      4 * Math.cos(x / 56 + line * 0.29);
    points.push(x + "," + y.toFixed(1));
  }
  return "M" + points.join("L");
}
export default function JournalVista() {
  return (
    <svg
      class="journal-vista"
      viewBox="0 0 520 217"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="book-moon">
          <stop stop-color="#ffe7b4" />
          <stop offset=".92" stop-color="#d7ac69" />
          <stop offset="1" stop-color="#eacd94" />
        </radialGradient>
        <radialGradient id="book-halo">
          <stop stop-color="#cc9a4c" stop-opacity=".34" />
          <stop offset="1" stop-color="#bd8539" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="book-valley" x2="0" y2="1">
          <stop stop-color="#312a20" />
          <stop offset="1" stop-color="#0a0c0d" />
        </linearGradient>
      </defs>
      <circle cx="345" cy="93" r="159" fill="url(#book-halo)" />
      <circle cx="345" cy="93" r="34" fill="url(#book-moon)" />
      <g stroke="#e4bd7e" stroke-width=".6" opacity=".65">
        <circle cx="345" cy="93" r="65" stroke-dasharray="1 4" />
        <circle cx="345" cy="93" r="90" />
        <path d="M 210,98 H475 M345 1V24" />
      </g>
      <path
        d="M254 93l2 4 4 1-4 1-2 4-1-4-4-1 4-1ZM421 39l2 5 5 1-5 1-2 5-1-5-5-1 5-1Z"
        fill="#efd6a2"
      />
      <For each={[0, 1, 2, 3]}>
        {(layer) => (
          <g>
            <path
              d={ridge(layer, 0) + "L520 250H0Z"}
              fill="url(#book-valley)"
            />
            <For each={[0, 1, 2, 3, 4, 5, 6, 7]}>
              {(n) => (
                <path
                  d={ridge(layer, n)}
                  stroke="#d8b274"
                  stroke-width={n === 0 ? 0.9 : 0.6}
                  opacity={0.68 / (1 + n * 0.66)}
                />
              )}
            </For>
          </g>
        )}
      </For>
    </svg>
  );
}
