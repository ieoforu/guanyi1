import { sx } from "./FiveElementsCanvas.stylex";
import { merge } from "solid-js";
import { cell, observe, onMount, onCleanup, nodeRef } from "../state";

import "./FiveElementsCanvas.css";
export default function FiveElementsCanvas(incoming: any = {}) {
  const props = merge({ body: "", use: "", compact: false }, incoming);
  const canvas = cell(null);
  const elements = [
    {
      name: "木",
      color: "#6fc59a",
      x: 0.5,
      y: 0.1,
    },
    {
      name: "火",
      color: "#df7661",
      x: 0.86,
      y: 0.37,
    },
    {
      name: "土",
      color: "#c7a66b",
      x: 0.72,
      y: 0.82,
    },
    {
      name: "金",
      color: "#d5d0be",
      x: 0.28,
      y: 0.82,
    },
    {
      name: "水",
      color: "#6f9fc6",
      x: 0.14,
      y: 0.37,
    },
  ];
  const controlPairs = [
    [0, 2],
    [2, 4],
    [4, 1],
    [1, 3],
    [3, 0],
  ];
  let width = 500;
  let height = 430;
  let dpr = 1;
  let frame = 0;
  let observer;
  function point(item) {
    const insetX = Math.max(26, width * 0.09);
    const insetY = Math.max(25, height * 0.09);
    return {
      x: insetX + item.x * (width - insetX * 2),
      y: insetY + item.y * (height - insetY * 2),
    };
  }
  function path(ctx, from, to, color, alpha, dash = []) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = color.replace(")", `,${alpha})`).replace("rgb", "rgba");
    ctx.lineWidth = 1;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function draw(now = performance.now()) {
    const el = canvas.value;
    if (!el) return;
    const ctx = el.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const t = now / 1000;
    const points = elements.map(point);
    const phase = (t * 0.16) % 1;

    // 相生：外圈顺行。
    for (let i = 0; i < 5; i++) {
      const from = points[i];
      const to = points[(i + 1) % 5];
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = "rgba(196,171,119,.28)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      const local = (phase * 5 - i + 5) % 5;
      if (local < 1) {
        const p = local;
        const x = from.x + (to.x - from.x) * p;
        const y = from.y + (to.y - from.y) * p;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
        glow.addColorStop(0, "rgba(242,211,151,.95)");
        glow.addColorStop(1, "rgba(242,211,151,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - 12, y - 12, 24, 24);
      }
    }

    // 相克：内五星，弱化为结构线。
    controlPairs.forEach(([a, b], i) => {
      const from = points[a];
      const to = points[b];
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = "rgba(109,127,145,.15)";
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3 + (i % 2), 7]);
      ctx.lineDashOffset = -t * 8;
      ctx.stroke();
      ctx.setLineDash([]);
    });
    elements.forEach((item, i) => {
      const p = points[i];
      const active = item.name === props.body || item.name === props.use;
      const pulse = active ? 0.5 + Math.sin(t * 2.4 + i) * 0.5 : 0;
      const radius = (props.compact ? 18 : 24) + pulse * 3;
      const glow = ctx.createRadialGradient(
        p.x,
        p.y,
        0,
        p.x,
        p.y,
        radius * 2.1,
      );
      glow.addColorStop(0, item.color + (active ? "70" : "35"));
      glow.addColorStop(1, item.color + "00");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#0c0f12";
      ctx.fill();
      ctx.strokeStyle = item.color + (active ? "ef" : "88");
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();
      ctx.fillStyle = item.color;
      ctx.font = `${active ? 600 : 400} ${props.compact ? 14 : 18}px "Noto Serif SC",serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.name, p.x, p.y + 1);
      if (active && !props.compact) {
        ctx.fillStyle = "rgba(199,188,164,.65)";
        ctx.font = "9px system-ui,sans-serif";
        ctx.fillText(
          item.name === props.body ? "体" : "用",
          p.x,
          p.y + radius + 15,
        );
      }
    });
    if (!props.compact) {
      ctx.fillStyle = "rgba(151,157,164,.55)";
      ctx.font = "10px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("外圈相生 · 内线相克", width / 2, height - 12);
    }
  }
  function resize() {
    const el = canvas.value;
    const rect = el.getBoundingClientRect();
    width = Math.max(180, rect.width);
    height = Math.max(170, rect.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    draw();
  }
  function tick(now) {
    draw(now);
    frame = requestAnimationFrame(tick);
  }
  onMount(() => {
    observer = new ResizeObserver(resize);
    observer.observe(canvas.value);
    resize();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      frame = requestAnimationFrame(tick);
  });
  observe(() => [props.body, props.use], draw);
  onCleanup(() => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
  });

  return (
    <>
      <canvas
        data-s-fiveelementscanvas=""
        ref={nodeRef(canvas)}
        role="img"
        aria-label="五行相生相克动态图：木生火、火生土、土生金、金生水、水生木；木克土、土克水、水克火、火克金、金克木"
        class={[
          "five-elements-canvas",
          sx.fiveElementsCanvas,
          {
            compact: props.compact,
          },
        ]}
      />
    </>
  );
}
