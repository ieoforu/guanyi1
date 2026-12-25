import { sx } from "./ZiweiFlightLines.stylex";
import { For } from "solid-js";
import {
  cell,
  derived,
  observe,
  onMount,
  afterRender,
  onCleanup,
  createUniqueId,
  nodeRef,
} from "../state";
import {
  buildZiweiFlightRoutes,
  buildZiweiPeriodFlightRoutes,
} from "../ziweiFlightRoutes.js";
import "./ZiweiFlightLines.css";
export default function ZiweiFlightLines(incoming: any = {}) {
  const props = incoming;
  const root = cell(null),
    layout = cell(null),
    id = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, "");
  let observer,
    frame = 0,
    board,
    alive = false;
  function measure() {
    if (!alive || !board) return;
    const b = board.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const rects = [...board.querySelectorAll("[data-branch-index]")].map(
      (p) => {
        const r = p.getBoundingClientRect();
        return {
          branchIndex: Number(p.dataset.branchIndex),
          x: r.left - b.left,
          y: r.top - b.top,
          width: r.width,
          height: r.height,
        };
      },
    );
    const size = {
        width: b.width,
        height: b.height,
      },
      c = board.querySelector(".zp-center")?.getBoundingClientRect();
    layout.value = props.periodModel
      ? buildZiweiPeriodFlightRoutes(
          props.periodModel,
          rects,
          size,
          c
            ? {
                x: c.left - b.left,
                y: c.top - b.top,
                width: c.width,
                height: c.height,
              }
            : null,
        )
      : buildZiweiFlightRoutes(props.flights, props.branchIndex, rects, size);
  }
  function schedule() {
    if (!alive) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  }
  onMount(() => {
    alive = true;
    board = root.value?.parentElement;
    observer = new ResizeObserver(schedule);
    if (board) {
      observer.observe(board);
      for (const p of board.querySelectorAll("[data-branch-index]"))
        observer.observe(p);
    }
    schedule();
  });
  observe(
    () => [props.flights, props.branchIndex, props.periodModel],
    () => afterRender(schedule),
  );
  onCleanup(() => {
    alive = false;
    observer?.disconnect();
    cancelAnimationFrame(frame);
  });
  const routes = derived(
    () =>
      layout.value?.routes.filter((r) => props.kinds.includes(r.kind)) || [],
  );

  return (
    <>
      <svg
        data-s-ziweiflightlines=""
        ref={nodeRef(root)}
        viewBox={`0 0 ${layout.value?.width || 1} ${layout.value?.height || 1}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={
          props.periodModel
            ? props.periodModel.label + "四化连线"
            : "所选本命宫干四化连线"
        }
        class={["zp-flight-svg", sx.zpFlightSvg]}
      >
        <title data-s-ziweiflightlines="">
          {props.periodModel
            ? props.periodModel.label + "四化落宫；中宫仅为图示起点"
            : "所选本命宫干四化连线；箭头指向承化星实际落宫"}
        </title>
        <defs data-s-ziweiflightlines="">
          <For each={routes.value}>
            {(r) => (
              <marker
                data-s-ziweiflightlines=""
                id={id + "-" + r.kind}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path
                  data-s-ziweiflightlines=""
                  d="M 0 0 L 10 5 L 0 10 z"
                  fill={r.color}
                />
              </marker>
            )}
          </For>
        </defs>
        <For each={routes.value}>
          {(r) => (
            <g data-s-ziweiflightlines="" aria-label={r.label}>
              <title data-s-ziweiflightlines="">{r.label}</title>
              <path
                data-s-ziweiflightlines=""
                d={r.path}
                fill="none"
                stroke={r.color}
                stroke-width="1.8"
                stroke-dasharray={r.period ? "5 3" : undefined}
                vector-effect="non-scaling-stroke"
                marker-end={`url(#${id}-${r.kind})`}
              />
              <circle
                data-s-ziweiflightlines=""
                cx={r.start.x}
                cy={r.start.y}
                r="3"
                fill={r.color}
              />
              <text
                data-s-ziweiflightlines=""
                x={r.end.x + 5}
                y={r.end.y - 6}
                fill={r.color}
              >
                {r.badge || r.kind}
              </text>
            </g>
          )}
        </For>
      </svg>
    </>
  );
}
