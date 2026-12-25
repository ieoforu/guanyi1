import { sx } from "./ZiweiTrineLines.stylex";
import { For, createSignal, createMemo, onSettled } from "solid-js";

import "./ZiweiTrineLines.css";
type PalaceBounds = { x: number; y: number; width: number; height: number };
type TrineProps = {
  branchIndex: number;
  related: readonly number[];
  label: string;
};
export default function ZiweiTrineLines(props: TrineProps) {
  let overlay!: SVGSVGElement;
  const [points, setPoints] = createSignal<Record<number, PalaceBounds>>({});
  onSettled(() => {
    const board = overlay.parentElement;
    if (!board) return;
    const palaces = () =>
      board.querySelectorAll<HTMLElement>("[data-branch-index]");
    function measure() {
      const bounds = overlay.getBoundingClientRect();
      const next: Record<number, PalaceBounds> = {};
      for (const palace of palaces()) {
        const rect = palace.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        next[Number(palace.dataset.branchIndex)] = {
          x: rect.left - bounds.left + rect.width / 2,
          y: rect.top - bounds.top + rect.height / 2,
          width: rect.width,
          height: rect.height,
        };
      }
      setPoints(next);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(board);
    for (const palace of palaces()) observer.observe(palace);
    return () => observer.disconnect();
  });
  function innerEdge(from: PalaceBounds, to: PalaceBounds) {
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
  const lines = createMemo(() => {
    const measured = points();
    const start = measured[props.branchIndex];
    if (!start) return [];
    return (props.related || []).flatMap((branch, index) => {
      const end = measured[branch];
      if (!end || (end.x === start.x && end.y === start.y)) return [];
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
        ref={(el) => {
          overlay = el;
        }}
        role="img"
        aria-label={props.label}
        data-trine-anchor={props.branchIndex}
        class={["zt-lines", sx.ztLines]}
      >
        <For each={lines()}>
          {(line) => (
            <g
              data-s-ziweitrinelines=""
              data-trine-branch={line.branch}
              class={{
                opposite: line.opposite,
              }}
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
