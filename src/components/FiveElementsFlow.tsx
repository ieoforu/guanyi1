import { sx } from "./FiveElementsFlow.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import {
  cell,
  derived,
  onMount,
  onCleanup,
  createUniqueId,
  classes,
  nodeRef,
  cssValues,
} from "../state";
import { Pause, Play } from "../icons";
import InkText from "./InkText.tsx";
import ScrollCopy from "./ScrollCopy.tsx";
import {
  elements,
  generation,
  restraint,
  cosmologySources,
} from "../data/cosmology";
import "./FiveElementsFlow.css";
export default function FiveElementsFlow(incoming: any = {}) {
  const props = incoming;
  const root = cell(null),
    step = cell(0),
    running = cell(false),
    visible = cell(false),
    pageVisible = cell(true);
  const uid = createUniqueId();
  let timer, observer, motionPreference;
  const points = elements.map((_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    return {
      x: 300 + Math.cos(a) * 204,
      y: 286 + Math.sin(a) * 204,
    };
  });
  const descriptions = {
    木生火: "木为火之资，生发的力量转为明亮。",
    火生土: "火化而归土，升腾之后，沉淀与承载。",
    土生金: "金藏于土，蕴蓄之中凝结成形。",
    金生水: "金与水相生，收敛之后，流动归藏。",
    水生木: "水润木长，归藏的力量再次萌发。",
    木克土: "木根入土，疏达与约束同时发生。",
    土克水: "土能制水，让奔流有了边界。",
    水克火: "水能制火，让升腾有所节制。",
    火克金: "火能炼金，使坚凝发生改变。",
    金克木: "金能裁木，使生长有所修整。",
  };
  const point = (a) => ({
    x: 300 + Math.cos(a) * 204,
    y: 286 + Math.sin(a) * 204,
  });
  function path(a, b, kind) {
    if (kind === "生") {
      const angle = -Math.PI / 2 + (a * Math.PI * 2) / 5,
        start = point(angle + 0.28),
        end = point(angle + (Math.PI * 2) / 5 - 0.28);
      return `M${start.x} ${start.y} A204 204 0 0 1 ${end.x} ${end.y}`;
    }
    const from = points[a],
      to = points[b],
      trim = 55 / Math.hypot(to.x - from.x, to.y - from.y);
    return `M${from.x + (to.x - from.x) * trim} ${from.y + (to.y - from.y) * trim} L${to.x - (to.x - from.x) * trim} ${to.y - (to.y - from.y) * trim}`;
  }
  const routes = [
    ...generation.map(([a, b]) => ({
      a,
      b,
      kind: "生",
    })),
    ...restraint.map(([a, b]) => ({
      a,
      b,
      kind: "克",
    })),
  ].map((r, i) => ({
    ...r,
    id: `${uid}-route-${i}`,
    path: path(r.a, r.b, r.kind),
    label:
      r.kind === "生"
        ? point(-Math.PI / 2 + ((r.a + 0.5) * Math.PI * 2) / 5)
        : {
            x: (points[r.a].x + points[r.b].x) / 2,
            y: (points[r.a].y + points[r.b].y) / 2,
          },
  }));
  const current = derived(() => {
    const a = step.value,
      sheng = generation.find(([from]) => from === a)[1],
      ke = restraint.find(([from]) => from === a)[1];
    const shengTitle = elements[a].name + "生" + elements[sheng].name,
      keTitle = elements[a].name + "克" + elements[ke].name;
    return {
      a,
      sheng,
      ke,
      shengTitle,
      keTitle,
      description: descriptions[shengTitle] + descriptions[keTitle],
    };
  });
  const animating = derived(
    () => visible.value && running.value && pageVisible.value,
  );
  function choose(i) {
    step.value = i;
    running.value = false;
  }
  function syncVisibility() {
    pageVisible.value = !document.hidden;
  }
  function syncMotion() {
    if (motionPreference.matches) running.value = false;
  }
  onMount(() => {
    motionPreference = matchMedia("(prefers-reduced-motion:reduce)");
    running.value = !motionPreference.matches;
    motionPreference.addEventListener("change", syncMotion);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    observer = new IntersectionObserver(
      ([e]) => (visible.value = e.isIntersecting),
      {
        threshold: 0.1,
      },
    );
    observer.observe(root.value);
    timer = setInterval(() => {
      if (animating.value) step.value = (step.value + 1) % 5;
    }, 4000);
  });
  onCleanup(() => {
    clearInterval(timer);
    observer?.disconnect();
    motionPreference?.removeEventListener("change", syncMotion);
    document.removeEventListener("visibilitychange", syncVisibility);
  });

  return (
    <>
      <section
        data-s-fiveelementsflow=""
        ref={nodeRef(root)}
        aria-labelledby="five-flow-title"
        class="five-flow cosmos-section"
      >
        <ScrollCopy
          class="cosmos-heading"
          scope={{ "data-s-fiveelementsflow": "" }}
          renderSlot={(slot) => (
            <Group>
              <span data-s-fiveelementsflow="" class="origin-eyebrow">
                {"FIVE PHASES / 五行流转"}
              </span>
              <h2 data-s-fiveelementsflow="" id="five-flow-title">
                <InkText
                  text={"生生不息，\\n亦有制衡。"}
                  active={slot.active}
                  speed={95}
                />
              </h2>
              <p data-s-fiveelementsflow="">{"相生以流转，相克以成衡。"}</p>
            </Group>
          )}
        />
        <div
          data-s-fiveelementsflow=""
          style={cssValues({
            "--flow-color": elements[current.value.a].color,
          })}
          class={"five-flow-art " + sx.fiveFlowArt}
        >
          <div
            data-s-fiveelementsflow=""
            aria-hidden="true"
            class={"five-aurora " + sx.fiveAurora}
          />
          <svg
            data-s-fiveelementsflow=""
            viewBox="0 0 600 580"
            role="group"
            aria-label={`五行相生相克动态图，当前${current.value.shengTitle}、${current.value.keTitle}`}
          >
            <defs data-s-fiveelementsflow="">
              <filter data-s-fiveelementsflow="" id={`${uid}-glow`}>
                <feGaussianBlur data-s-fiveelementsflow="" stdDeviation="3" />
              </filter>
              <radialGradient data-s-fiveelementsflow="" id={`${uid}-heart`}>
                <stop data-s-fiveelementsflow="" stop-color="#141b1c" />
                <stop
                  data-s-fiveelementsflow=""
                  offset="1"
                  stop-color="#080e10"
                />
              </radialGradient>
              <For each={routes}>
                {(r) => (
                  <Group>
                    <linearGradient
                      data-s-fiveelementsflow=""
                      id={`${r.id}-gradient`}
                      gradientUnits="userSpaceOnUse"
                      x1={points[r.a].x}
                      y1={points[r.a].y}
                      x2={points[r.b].x}
                      y2={points[r.b].y}
                    >
                      <stop
                        data-s-fiveelementsflow=""
                        stop-color={elements[r.a].color}
                      />
                      <stop
                        data-s-fiveelementsflow=""
                        offset="1"
                        stop-color={elements[r.b].color}
                      />
                    </linearGradient>
                    <marker
                      data-s-fiveelementsflow=""
                      id={`${r.id}-arrow`}
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto"
                    >
                      <path
                        data-s-fiveelementsflow=""
                        d="M1 1L8 5L1 9"
                        fill="none"
                        stroke={elements[r.b].color}
                        stroke-width="1.4"
                      />
                    </marker>
                  </Group>
                )}
              </For>
            </defs>
            <g data-s-fiveelementsflow="" aria-hidden="true">
              <circle
                data-s-fiveelementsflow=""
                cx="300"
                cy="286"
                r="249"
                class="phase-outer"
              />
              <circle
                data-s-fiveelementsflow=""
                cx="300"
                cy="286"
                r="148"
                class="phase-inner"
              />
              <For each={routes}>
                {(r) => (
                  <g
                    data-s-fiveelementsflow=""
                    class={classes(
                      {
                        "phase-active": step.value === r.a,
                        "phase-restraint": r.kind === "克",
                      },
                      "phase-route",
                    )}
                  >
                    <path
                      data-s-fiveelementsflow=""
                      id={r.id}
                      d={r.path}
                      stroke={`url(#${r.id}-gradient)`}
                      marker-end={`url(#${r.id}-arrow)`}
                      fill="none"
                    />
                    <path
                      data-s-fiveelementsflow=""
                      d={r.path}
                      stroke={`url(#${r.id}-gradient)`}
                      fill="none"
                      filter={`url(#${uid}-glow)`}
                      class="phase-route-bloom"
                    />
                    <Show when={animating.value}>
                      <g
                        data-s-fiveelementsflow=""
                        fill={elements[r.b].color}
                        class="phase-traveller"
                      >
                        <Show
                          when={r.kind === "生"}
                          fallback={
                            <path
                              data-s-fiveelementsflow=""
                              d="M0-3.4L3.4 0L0 3.4L-3.4 0Z"
                            />
                          }
                        >
                          <circle data-s-fiveelementsflow="" r="3" />
                        </Show>
                        <animateMotion
                          data-s-fiveelementsflow=""
                          dur={r.kind === "生" ? "4s" : "5.6s"}
                          repeatCount="indefinite"
                          begin={`${r.a * -0.8}s`}
                        >
                          <mpath
                            data-s-fiveelementsflow=""
                            {...{ href: `#${r.id}` }}
                          />
                        </animateMotion>
                      </g>
                    </Show>
                    <text
                      data-s-fiveelementsflow=""
                      x={r.label.x}
                      y={r.label.y}
                      fill={elements[r.a].color}
                    >
                      {r.kind}
                    </text>
                  </g>
                )}
              </For>
              <circle
                data-s-fiveelementsflow=""
                cx="300"
                cy="286"
                r="60"
                fill={`url(#${uid}-heart)`}
                class="phase-heart"
              />
              <g
                data-s-fiveelementsflow=""
                class={"phase-center " + sx.phaseCenter}
              >
                <text
                  data-s-fiveelementsflow=""
                  x="300"
                  y="282"
                  text-anchor="middle"
                >
                  {"五 行"}
                </text>
                <text
                  data-s-fiveelementsflow=""
                  x="300"
                  y="308"
                  text-anchor="middle"
                  class="phase-center-sub"
                >
                  {"生 · 克 · 同 流"}
                </text>
              </g>
            </g>
            <For each={elements}>
              {(e, i) => (
                <g
                  data-s-fiveelementsflow=""
                  transform={`translate(${points[i()].x},${points[i()].y})`}
                  style={cssValues({
                    color: e.color,
                  })}
                  role="button"
                  tabindex="0"
                  aria-label={`观察${e.name}的相生与相克`}
                  aria-pressed={i() === current.value.a ? "true" : "false"}
                  class={classes(
                    {
                      "phase-node-active": i() === current.value.a,
                      "phase-node-fed": i() === current.value.sheng,
                      "phase-node-balanced": i() === current.value.ke,
                    },
                    "phase-node",
                  )}
                  onClick={() => {
                    choose(i());
                  }}
                  onKeyDown={($event) => {
                    (($event) => {
                      if ($event.key !== "Enter") return;
                      $event.preventDefault();
                      {
                        choose(i());
                      }
                    })($event);
                    if ($event.key !== " ") return;
                    $event.preventDefault();
                    {
                      choose(i());
                    }
                  }}
                >
                  <circle
                    data-s-fiveelementsflow=""
                    r="44"
                    fill={e.dim}
                    fill-opacity=".48"
                  />
                  <circle
                    data-s-fiveelementsflow=""
                    r="44"
                    fill="none"
                    stroke="currentColor"
                    class={"phase-node-rim " + sx.phaseNodeRim}
                  />
                  <circle
                    data-s-fiveelementsflow=""
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    class={"phase-node-aura " + sx.phaseNodeAura}
                  />
                  <g
                    data-s-fiveelementsflow=""
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    transform="translate(0,-7)"
                  >
                    <Show
                      when={i() === 0}
                      fallback={
                        <Show
                          when={i() === 1}
                          fallback={
                            <Show
                              when={i() === 2}
                              fallback={
                                <Show
                                  when={i() === 3}
                                  fallback={
                                    <path
                                      data-s-fiveelementsflow=""
                                      d="M0-24C-5-12-20 0-18 10C-16 28 17 28 18 9C19-1 6-13 0-24Z M-11 10C-10 16-6 19-1 19"
                                    />
                                  }
                                >
                                  <path
                                    data-s-fiveelementsflow=""
                                    d="M-21-8L-11-22H11L21-8L0 22Z M-21-8H21 M-11-22L-7-8L0 22L7-8L11-22 M-7-8H7"
                                  />
                                </Show>
                              }
                            >
                              <path
                                data-s-fiveelementsflow=""
                                d="M-25 16L-9-13L4 6L11-5L26 17Z M-9-13L-5 4L-13 1 M-25 24H26"
                              />
                            </Show>
                          }
                        >
                          <path
                            data-s-fiveelementsflow=""
                            d="M0-24C5-8 21-7 18 9C16 23-7 28-17 14C-25 2-10-6-9-15C-5-10-5-4-7 1C4-2 5-14 0-24Z M0 7C8 13 6 21 0 23C-7 21-7 15 0 7Z"
                          />
                        </Show>
                      }
                    >
                      <path
                        data-s-fiveelementsflow=""
                        d="M0 23V-13 M0 7C-20 9-22-8-21-15C-7-15 0-6 0 7 M0-2C19 0 24-13 22-22C8-21 0-13 0-2"
                      />
                    </Show>
                  </g>
                  <text
                    data-s-fiveelementsflow=""
                    text-anchor="middle"
                    y="30"
                    fill="currentColor"
                  >
                    {e.name}
                  </text>
                </g>
              )}
            </For>
          </svg>
        </div>
        <div
          data-s-fiveelementsflow=""
          class={"phase-controls " + sx.phaseControls}
        >
          <div
            data-s-fiveelementsflow=""
            aria-label="外环相生，内线相克"
            class={"phase-legend " + sx.phaseLegend}
          >
            <span data-s-fiveelementsflow="">
              <i data-s-fiveelementsflow="" />
              {"外环相生"}
            </span>
            <span data-s-fiveelementsflow="">
              <i data-s-fiveelementsflow="" class="legend-restraint" />
              {"内线相克"}
            </span>
          </div>
          <button
            data-s-fiveelementsflow=""
            aria-label={running.value ? "暂停五行演示" : "播放五行演示"}
            class={"phase-pause " + sx.phasePause}
            onClick={() => {
              running.value = !running.value;
            }}
          >
            <Show
              when={running.value}
              fallback={
                <Play scope={{ "data-s-fiveelementsflow": "" }} size={14} />
              }
            >
              <Pause scope={{ "data-s-fiveelementsflow": "" }} size={14} />
            </Show>
          </button>
        </div>
        <div
          data-s-fiveelementsflow=""
          class={"phase-description " + sx.phaseDescription}
        >
          <div
            data-s-fiveelementsflow=""
            style={cssValues({
              color: elements[current.value.a].color,
            })}
          >
            <span data-s-fiveelementsflow="">{current.value.shengTitle}</span>
            <i data-s-fiveelementsflow="">{"亦"}</i>
            <span data-s-fiveelementsflow="">{current.value.keTitle}</span>
          </div>
          <p data-s-fiveelementsflow="">{current.value.description}</p>
        </div>
        <p
          data-s-fiveelementsflow=""
          class={"phase-touch-hint " + sx.phaseTouchHint}
        >
          {"轻点五行，静观生克同流。"}
        </p>
        <p data-s-fiveelementsflow="" class="cosmos-footnote">
          {"传统五行关系的意象演示 · "}
          <a
            data-s-fiveelementsflow=""
            href={cosmologySources.elements}
            target="_blank"
            rel="noopener noreferrer"
          >
            {"参读《五行大义》卷二 ↗"}
          </a>
        </p>
      </section>
    </>
  );
}
