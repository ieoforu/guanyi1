import { sx } from "./HexagramCanvas.stylex";
import { merge } from "solid-js";
import {
  cell,
  derived,
  observe,
  onMount,
  onCleanup,
  classes,
  nodeRef,
} from "../state";

import "./HexagramCanvas.css";
export default function HexagramCanvas(incoming: any = {}) {
  const props = merge({ moving: (() => [])(), size: "medium" }, incoming);
  const canvas = cell(null);
  let frame = 0;
  let observer;
  let width = 120;
  let height = 92;
  let dpr = 1;
  let started = performance.now();
  const label = derived(
    () =>
      `卦画，自下而上：${props.bits.map((bit, i) => `${bit ? "阳" : "阴"}${props.moving.includes(i) ? "动" : ""}`).join("、")}`,
  );
  function roundedLine(ctx, x1, x2, y, lineWidth, color, glow = 0) {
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
  function draw(now = performance.now()) {
    const el = canvas.value;
    if (!el) return;
    const ctx = el.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const t = (now - started) / 1000;
    const compact = props.size === "tiny" || props.size === "small";
    const pad = compact ? width * 0.12 : width * 0.1;
    const usable = height * 0.72;
    const step = usable / 5;
    const lineWidth = Math.max(2.2, Math.min(6, height * 0.055));
    const gap = Math.max(5, width * 0.12);
    props.bits.forEach((bit, index) => {
      const y = height - height * 0.14 - index * step;
      const moving = props.moving.includes(index);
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
  }
  function resize() {
    const el = canvas.value;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    width = Math.max(24, rect.width);
    height = Math.max(28, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    draw();
  }
  function tick(now) {
    draw(now);
    frame = requestAnimationFrame(tick);
  }
  function syncAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (
      props.moving.length &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      started = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  onMount(() => {
    observer = new ResizeObserver(resize);
    observer.observe(canvas.value);
    resize();
    syncAnimation();
  });
  observe(
    () => [props.bits, props.moving],
    () => {
      draw();
      syncAnimation();
    },
    {
      deep: true,
    },
  );
  onCleanup(() => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
  });

  return (
    <>
      <canvas
        data-s-hexagramcanvas=""
        ref={nodeRef(canvas)}
        role="img"
        aria-label={label.value}
        class={classes(
          "hexagram-canvas",
          sx.hexagramCanvas,
          `hexagram-canvas--${props.size}`,
        )}
      />
    </>
  );
}
