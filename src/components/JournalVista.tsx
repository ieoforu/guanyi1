import { For } from "solid-js";

// Fine lines like the edges of an open book. The journal stays still even
// when the rest of the site has motion enabled.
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
        <radialGradient id="journal-halo">
          <stop stop-color="#f4d6bf" stop-opacity=".38" />
          <stop offset=".24" stop-color="#a189b9" stop-opacity=".18" />
          <stop offset="1" stop-color="#3c2b56" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="journal-foil" x2="1" y2=".35">
          <stop stop-color="#c7b3ed" stop-opacity=".19" />
          <stop offset=".49" stop-color="#e7c8b7" />
          <stop offset=".76" stop-color="#8d7da5" />
          <stop offset="1" stop-color="#ede3d3" />
        </linearGradient>
      </defs>
      <ellipse cx="318" cy="123" rx="193" ry="120" fill="url(#journal-halo)" />
      <g stroke="url(#journal-foil)" stroke-width=".75">
        <For each={Array.from({ length: 24 }, (_, i) => i)}>
          {(i) => (
            <path
              d={`M20 ${98 + i * 4} C155 ${-16 + i * 6} 236 ${191 - i * 1.8} 318 123 S422 ${14 + i * 4} 541 ${70 + i * 5}`}
              opacity={0.85 - i * 0.027}
            />
          )}
        </For>
      </g>
      <circle cx="318" cy="123" r="2.6" fill="#ede3d3" />
      <g fill="#ede3d3" opacity=".58">
        <For each={Array.from({ length: 48 }, (_, i) => i)}>
          {(i) => (
            <circle
              cx={112 + ((i * 151) % 393)}
              cy={26 + ((i * i * 17) % 160)}
              r={i % 9 === 0 ? 1.1 : 0.5}
            />
          )}
        </For>
      </g>
    </svg>
  );
}
