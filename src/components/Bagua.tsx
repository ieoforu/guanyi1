import { For, Show } from "solid-js";
import { trigrams } from "../engine";
export default function Bagua(incoming: any = {}) {
  const props = incoming;
  const angles = [0, 315, 270, 225, 45, 90, 135, 180];

  return (
    <>
      <div aria-hidden="true" class="bagua-art">
        <svg viewBox="0 0 440 440">
          <defs>
            <radialGradient id="wash">
              <stop offset="0" stop-color="#ddd5c5" stop-opacity=".12" />
              <stop offset=".65" stop-color="#bdb29b" stop-opacity=".18" />
              <stop offset="1" stop-color="#f5f2eb" stop-opacity="0" />
            </radialGradient>
          </defs>
          <circle cx="220" cy="220" r="219" fill="url(#wash)" />
          <circle cx="220" cy="220" r="161" class="ring" />
          <circle cx="220" cy="220" r="134" class="ring fine" />
          <circle cx="220" cy="220" r="89" class="ring fine" />
          <path
            d="M220 131 A89 89 0 0 1 220 309 A44.5 44.5 0 0 1 220 220 A44.5 44.5 0 0 0 220 131"
            fill="#4e5148"
            opacity=".82"
          />
          <circle cx="220" cy="175.5" r="9" fill="#f3efe5" />
          <circle cx="220" cy="264.5" r="9" fill="#4e5148" />
          <For each={trigrams}>
            {(t, i) => (
              <g transform={`rotate(${angles[i()]} 220 220)`}>
                <For each={t.bits}>
                  {(b, j) => (
                    <g>
                      <Show
                        when={b}
                        fallback={
                          <path
                            d={`M201 ${107 - j() * 8} H215 M225 ${107 - j() * 8} H239`}
                            class="gua-stroke"
                          />
                        }
                      >
                        <path
                          d={`M201 ${107 - j() * 8} H239`}
                          class="gua-stroke"
                        />
                      </Show>
                    </g>
                  )}
                </For>
                <text x="220" y="49" text-anchor="middle" class="bagua-char">
                  {t.name}
                </text>
              </g>
            )}
          </For>
          <path
            d="M52 220H78 M362 220H388 M220 52V78 M220 362V388"
            class="ring fine"
          />
          <circle cx="220" cy="220" r="191" class="ring outer" />
        </svg>
        <span class="art-caption">{"一 阴 一 阳 之 谓 道"}</span>
      </div>
    </>
  );
}
