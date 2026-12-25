import { sx } from "./HexagramCanvas.stylex";
import { createEffect, createMemo } from "solid-js";

import "./HexagramCanvas.css";
type HexagramProps = {
  bits: readonly number[];
  moving?: readonly number[];
  size?: "tiny" | "small" | "medium" | "large";
};
export default function HexagramCanvas(props: HexagramProps) {
  let canvas!: HTMLCanvasElement;
  const view = createMemo(() => ({
    bits: [...props.bits],
    moving: [...(props.moving ?? [])],
    size: props.size ?? "medium",
  }));
  const label = createMemo(() => {
    const { bits, moving } = view();
    return `卦画，自下而上：${bits.map((bit, i) => `${bit ? "阳" : "阴"}${moving.includes(i) ? "动" : ""}`).join("、")}`;
  });
  function roundedLine(
    ctx: CanvasRenderingContext2D,
    x1: number,
    x2: number,
    y: number,
    lineWidth: number,
    color: string,
    glow = 0,
  ) {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  createEffect(view, ({ bits, moving: movingLines, size }) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 120,
      height = 92,
      dpr = 1,
      frame = 0;
    const started = performance.now();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const draw = (now = performance.now()) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const t = (now - started) / 1000;
      const compact = size === "tiny" || size === "small";
      const pad = compact ? width * 0.12 : width * 0.1;
      const usable = height * 0.72;
      const step = usable / 5;
      const lineWidth = Math.max(2.2, Math.min(6, height * 0.055));
      const gap = Math.max(5, width * 0.12);
      bits.forEach((bit, index) => {
        const y = height - height * 0.14 - index * step;
        const moving = movingLines.includes(index);
        const pulse = moving ? 0.5 + Math.sin(t * 3.2 + index) * 0.5 : 0;
        const color = moving
          ? `rgba(239,195,117,${0.82 + pulse * 0.18})`
          : "rgba(199,182,142,.94)";
        const glow = moving ? 5 + pulse * 8 : 0;
        if (bit) roundedLine(ctx, pad, width - pad, y, lineWidth, color, glow);
        else {
          roundedLine(ctx, pad, width / 2 - gap / 2, y, lineWidth, color, glow);
          roundedLine(
            ctx,
            width / 2 + gap / 2,
            width - pad,
            y,
            lineWidth,
            color,
            glow,
          );
        }
        if (moving && !compact) {
          ctx.beginPath();
          ctx.arc(width - pad + 10, y, 2.2 + pulse * 1.2, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      });
    };
    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(24, rect.width);
      height = Math.max(28, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw();
    }
    function tick(now: number) {
      draw(now);
      frame = requestAnimationFrame(tick);
    }
    function syncAnimation() {
      cancelAnimationFrame(frame);
      if (movingLines.length && !motion.matches)
        frame = requestAnimationFrame(tick);
      else draw();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if (movingLines.length) {
      syncAnimation();
      motion.addEventListener("change", syncAnimation);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", syncAnimation);
    };
  });

  return (
    <>
      <canvas
        data-s-hexagramcanvas=""
        ref={(el) => {
          canvas = el;
        }}
        role="img"
        aria-label={label()}
        class={[
          "hexagram-canvas",
          sx.hexagramCanvas,
          `hexagram-canvas--${view().size}`,
        ]}
      />
    </>
  );
}
