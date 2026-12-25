import { sx } from "./LaterHeavenBagua.stylex";
import { Group } from "../ui";
import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { Pause, Play } from "../icons";
import InkText from "./InkText.tsx";
import ScrollCopy from "./ScrollCopy.tsx";
import { laterHeaven, cosmologySources } from "../data/cosmology";
import "./LaterHeavenBagua.css";
export default function LaterHeavenBagua() {
  let root!: HTMLElement;
  const [active, setActive] = createSignal(0);
  const [turn, setTurn] = createSignal(0);
  const [running, setRunning] = createSignal(true);
  const current = createMemo(() => laterHeaven[active()]);
  const points = laterHeaven.map((g, i) => {
    const a = Math.PI + (i * Math.PI) / 4;
    return {
      ...g,
      x: 300 + Math.cos(a) * 207,
      y: 300 + Math.sin(a) * 207,
    };
  });
  function choose(i: number) {
    setActive(i);
    setTurn(i);
    setRunning(false);
  }
  onSettled(() => {
    let visible = false;
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    const syncMotion = () => {
      if (motion.matches) setRunning(false);
    };
    setRunning(!motion.matches);
    motion.addEventListener("change", syncMotion);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.15 },
    );
    observer.observe(root);
    const timer = setInterval(() => {
      if (visible && running() && !document.hidden) {
        setActive((i) => (i + 1) % laterHeaven.length);
        setTurn((i) => i + 1);
      }
    }, 2200);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      motion.removeEventListener("change", syncMotion);
    };
  });

  return (
    <>
      <section
        data-s-laterheavenbagua=""
        ref={(el) => {
          root = el;
        }}
        aria-labelledby="later-heaven-title"
        style={{
          "--gua-color": current().color,
        }}
        class="later-heaven cosmos-section"
      >
        <ScrollCopy
          class="cosmos-heading"
          scope={{ "data-s-laterheavenbagua": "" }}
          renderSlot={(slot) => (
            <Group>
              <span data-s-laterheavenbagua="" class="origin-eyebrow">
                {"THE LATER HEAVEN / 后天八卦"}
              </span>
              <h2 data-s-laterheavenbagua="" id="later-heaven-title">
                <InkText
                  text={"八方有位，\\n四时有序。"}
                  active={slot.active}
                  speed={95}
                />
              </h2>
              <p data-s-laterheavenbagua="">
                {"从东方的震开始，循八方，观一轮生长收藏。"}
              </p>
            </Group>
          )}
        />
        <div data-s-laterheavenbagua="" class={["later-art", sx.laterArt]}>
          <div
            data-s-laterheavenbagua=""
            aria-hidden="true"
            class={["later-aura", sx.laterAura]}
          />
          <svg
            data-s-laterheavenbagua=""
            viewBox="0 0 600 600"
            role="img"
            aria-label={`后天八卦，南上北下，当前${current().name}卦，${current().direction}方，五行属${current().element}`}
          >
            <defs data-s-laterheavenbagua="">
              <radialGradient data-s-laterheavenbagua="" id="later-core">
                <stop
                  data-s-laterheavenbagua=""
                  stop-color="#b8aa7c"
                  stop-opacity=".12"
                />
                <stop
                  data-s-laterheavenbagua=""
                  offset="1"
                  stop-color="#080b0c"
                  stop-opacity="0"
                />
              </radialGradient>
            </defs>
            <circle
              data-s-laterheavenbagua=""
              cx="300"
              cy="300"
              r="285"
              fill="url(#later-core)"
            />
            <circle
              data-s-laterheavenbagua=""
              cx="300"
              cy="300"
              r="266"
              class="later-ring"
            />
            <circle
              data-s-laterheavenbagua=""
              cx="300"
              cy="300"
              r="150"
              class="later-ring inner"
            />
            <For each={Array.from({ length: 64 }, (_, i) => i + 1)}>
              {(i) => (
                <g
                  data-s-laterheavenbagua=""
                  transform={`rotate(${(i * 360) / 64} 300 300)`}
                >
                  <path
                    data-s-laterheavenbagua=""
                    d="M300 35V40"
                    class="later-tick"
                  />
                </g>
              )}
            </For>
            <g
              data-s-laterheavenbagua=""
              transform={`rotate(${turn() * 45 - 90} 300 300)`}
              class="later-pointer"
            >
              <path
                data-s-laterheavenbagua=""
                d="M300 165L296 176H304Z"
                fill="var(--gua-color)"
              />
              <path
                data-s-laterheavenbagua=""
                d="M300 183V219"
                stroke="var(--gua-color)"
                stroke-opacity=".45"
              />
            </g>
            <For each={points}>
              {(g, i) => (
                <g
                  data-s-laterheavenbagua=""
                  transform={`translate(${g.x},${g.y})`}
                  style={{
                    color: g.color,
                  }}
                  class={[
                    {
                      "is-lit": active() === i(),
                    },
                    "later-gua",
                  ]}
                >
                  <circle
                    data-s-laterheavenbagua=""
                    r="49"
                    fill="currentColor"
                    class={["later-node-glow", sx.laterNodeGlow]}
                  />
                  <circle
                    data-s-laterheavenbagua=""
                    r="42"
                    fill="#05090b"
                    stroke="currentColor"
                    class={["later-node-border", sx.laterNodeBorder]}
                  />
                  <For each={g.bits}>
                    {(bit, j) => (
                      <g
                        data-s-laterheavenbagua=""
                        transform={`translate(0,${12 - j() * 10})`}
                      >
                        <Show
                          when={bit}
                          fallback={
                            <path
                              data-s-laterheavenbagua=""
                              d="M-21 0H-5M5 0H21"
                            />
                          }
                        >
                          <path data-s-laterheavenbagua="" d="M-21 0H21" />
                        </Show>
                      </g>
                    )}
                  </For>
                  <text data-s-laterheavenbagua="" text-anchor="middle" y="66">
                    {g.name}
                    {" · "}
                    {g.element}
                  </text>
                  <text
                    data-s-laterheavenbagua=""
                    text-anchor="middle"
                    y="-56"
                    class="later-direction"
                  >
                    {g.direction}
                  </text>
                </g>
              )}
            </For>
            <g data-s-laterheavenbagua="" class="later-center">
              <text
                data-s-laterheavenbagua=""
                x="300"
                y="284"
                text-anchor="middle"
                fill={current().color}
              >
                {current().name}
              </text>
              <text
                data-s-laterheavenbagua=""
                x="300"
                y="320"
                text-anchor="middle"
                class="later-center-sub"
              >
                {current().image}
                {" · "}
                {current().direction}
                {" · "}
                {current().element}
              </text>
              <text
                data-s-laterheavenbagua=""
                x="300"
                y="348"
                text-anchor="middle"
                class="later-center-caption"
              >
                {current().phrase}
              </text>
            </g>
          </svg>
        </div>
        <div
          data-s-laterheavenbagua=""
          aria-label="选择后天八卦"
          class={["later-steps", sx.laterSteps]}
        >
          <For each={laterHeaven}>
            {(g, i) => (
              <button
                data-s-laterheavenbagua=""
                aria-pressed={active() === i() ? "true" : "false"}
                style={{
                  "--step-color": g.color,
                }}
                onClick={() => {
                  choose(i());
                }}
              >
                <i data-s-laterheavenbagua="" />
                {g.name}
              </button>
            )}
          </For>
          <button
            data-s-laterheavenbagua=""
            aria-label={running() ? "暂停后天八卦循环" : "播放后天八卦循环"}
            class="later-pause"
            onClick={() => {
              setRunning((value) => !value);
            }}
          >
            <Show
              when={running()}
              fallback={
                <Play scope={{ "data-s-laterheavenbagua": "" }} size={13} />
              }
            >
              <Pause scope={{ "data-s-laterheavenbagua": "" }} size={13} />
            </Show>
          </button>
        </div>
        <p data-s-laterheavenbagua="" class="cosmos-footnote">
          {"南上 · 北下 · 东左 · 西右 / 卦色依五行配色 · "}
          <a
            data-s-laterheavenbagua=""
            href={cosmologySources.bagua}
            target="_blank"
            rel="noopener noreferrer"
          >
            {"《周易·说卦传》 ↗"}
          </a>
        </p>
      </section>
    </>
  );
}
