import { sx } from "./ZiweiTrineLines.stylex";
import { For } from "solid-js";
import { cell, derived, onMount, onCleanup, classes, nodeRef } from "../state";

import "./ZiweiTrineLines.css";
export default function ZiweiTrineLines(incoming: any = {}) {
  const props = incoming;
  const overlay = cell(null);
  const points = cell({});
  let observer;
  function measure() {
    const board = overlay.value?.parentElement;
    if (!board) return;
    const bounds = overlay.value.getBoundingClientRect();
    points.value = Object.fromEntries(
      [...board.querySelectorAll("[data-branch-index]")].map((palace) => {
        const rect = palace.getBoundingClientRect();
        return [
          Number(palace.dataset.branchIndex),
          {
            x: rect.left - bounds.left + rect.width / 2,
            y: rect.top - bounds.top + rect.height / 2,
            width: rect.width,
            height: rect.height,
          },
        ];
      }),
    );
  }
  onMount(() => {
    measure();
    observer = new ResizeObserver(measure);
    const board = overlay.value.parentElement;
    observer.observe(board);
    for (const palace of board.querySelectorAll("[data-branch-index]"))
      observer.observe(palace);
  });
  onCleanup(() => observer?.disconnect());
  function innerEdge(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const scale = Math.min(
      from.width / 2 / Math.abs(dx),
      from.height / 2 / Math.abs(dy),
    );
    return {
      x: from.x + dx * scale,
      y: from.y + dy * scale,
    };
  }
  const lines = derived(() => {
    const start = points.value[props.branchIndex];
    if (!start) return [];
    return (props.related || []).flatMap((branch, index) => {
      const end = points.value[branch];
      if (!end || branch === props.branchIndex) return [];
      return [
        {
          branch,
          opposite: index === 2,
          from: innerEdge(start, end),
          to: innerEdge(end, start),
        },
      ];
    });
  });

  return (
    <>
      <svg
        data-s-ziweitrinelines=""
        ref={nodeRef(overlay)}
        role="img"
        aria-label={props.label}
        data-trine-anchor={props.branchIndex}
        class={"zt-lines " + sx.ztLines}
      >
        <For each={lines.value}>
          {(line) => (
            <g
              data-s-ziweitrinelines=""
              data-trine-branch={line.branch}
              class={classes({
                opposite: line.opposite,
              })}
            >
              <line
                data-s-ziweitrinelines=""
                x1={line.from.x}
                y1={line.from.y}
                x2={line.to.x}
                y2={line.to.y}
              />
              <circle
                data-s-ziweitrinelines=""
                cx={line.to.x}
                cy={line.to.y}
                r="3"
              />
            </g>
          )}
        </For>
      </svg>
    </>
  );
}
