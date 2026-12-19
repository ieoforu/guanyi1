<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { ArrowDown, ArrowUpRight, ChevronRight } from "lucide-vue-next";
import { scrollTo } from "../motion";

const emit = defineEmits(["explore", "cast"]);
const root = ref(null);
const canvas = ref(null);
const phase = ref(0);
const reduced = ref(false);
let dispose = () => {};

const TAU = Math.PI * 2;
const chapters = [
  { n: "00", label: "混沌", at: 0 },
  { n: "01", label: "太极", at: 0.2 },
  { n: "02", label: "四象", at: 0.42 },
  { n: "03", label: "八卦", at: 0.64 },
  { n: "04", label: "万物", at: 0.86 },
];
const trigrams = [
  { name: "乾", bits: [1, 1, 1] },
  { name: "兑", bits: [1, 1, 0] },
  { name: "离", bits: [1, 0, 1] },
  { name: "震", bits: [1, 0, 0] },
  { name: "巽", bits: [0, 1, 1] },
  { name: "坎", bits: [0, 1, 0] },
  { name: "艮", bits: [0, 0, 1] },
  { name: "坤", bits: [0, 0, 0] },
];

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (start, end, value) => {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};
const stageOpacity = (p, start, fullyVisible, fadeStart, fadeEnd) =>
  smooth(start, fullyVisible, p) * (1 - smooth(fadeStart, fadeEnd, p));

function jumpTo(index) {
  const el = root.value;
  if (!el) return;
  const travel = Math.max(1, el.offsetHeight - innerHeight);
  scrollTo(el.offsetTop + chapters[index].at * travel, {
    offset: 0,
    duration: 1.65,
  });
}

onMounted(() => {
  const el = root.value;
  const surface = canvas.value;
  const ctx = surface.getContext("2d", { alpha: false });
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let top = 0;
  let travel = 1;
  let progress = 0;
  let frame = 0;
  let lastFrame = 0;
  let visible = true;
  let active = true;
  const introStarted = performance.now();

  const stars = Array.from({ length: 260 }, (_, index) => ({
    x: ((index * 73.31) % 997) / 997,
    y: ((index * 197.17) % 991) / 991,
    size: 0.35 + ((index * 13) % 13) / 10,
    depth: 0.2 + ((index * 37) % 80) / 100,
    phase: ((index * 137.508) % 360) * (Math.PI / 180),
  }));
  const qi = Array.from({ length: 220 }, (_, index) => ({
    angle: ((index * 137.508) % 360) * (Math.PI / 180),
    radius: 0.2 + ((index * 47) % 100) / 125,
    drift: 0.4 + ((index * 23) % 60) / 100,
    size: 0.45 + ((index * 19) % 11) / 10,
    tone: index % 3,
  }));

  function glow(x, y, radius, color, alpha) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(${color},${alpha})`);
    gradient.addColorStop(0.38, `rgba(${color},${alpha * 0.28})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawTaiji(x, y, radius, rotation, alpha = 1) {
    if (alpha <= 0.001) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = "rgba(222,189,126,.72)";
    ctx.shadowBlur = radius * 0.16;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = "#090b0d";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
    ctx.arc(0, radius / 2, radius / 2, Math.PI / 2, Math.PI * 1.5);
    ctx.arc(0, -radius / 2, radius / 2, Math.PI / 2, -Math.PI / 2, true);
    const light = ctx.createLinearGradient(-radius, -radius, radius, radius);
    light.addColorStop(0, "#efe3c6");
    light.addColorStop(0.55, "#c7ab76");
    light.addColorStop(1, "#8a7049");
    ctx.fillStyle = light;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, radius / 2, radius * 0.105, 0, TAU);
    ctx.fillStyle = "#080a0c";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -radius / 2, radius * 0.105, 0, TAU);
    ctx.fillStyle = "#e5d5b2";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, radius + 1, 0, TAU);
    ctx.strokeStyle = "rgba(235,210,161,.36)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  function drawTrigram(x, y, size, item, alpha, rotation) {
    if (alpha <= 0.001) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "rgba(229,202,148,.96)";
    ctx.shadowColor = "rgba(221,180,104,.8)";
    ctx.shadowBlur = 9 * alpha;
    ctx.lineWidth = Math.max(1.2, size * 0.07);
    ctx.lineCap = "round";
    item.bits.forEach((bit, index) => {
      const yy = (index - 1) * size * 0.28;
      ctx.beginPath();
      if (bit) {
        ctx.moveTo(-size / 2, yy);
        ctx.lineTo(size / 2, yy);
      } else {
        ctx.moveTo(-size / 2, yy);
        ctx.lineTo(-size * 0.12, yy);
        ctx.moveTo(size * 0.12, yy);
        ctx.lineTo(size / 2, yy);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawWorld(alpha, time) {
    if (alpha <= 0.001) return;
    const horizon = height * 0.69;
    ctx.save();
    ctx.globalAlpha = alpha;

    const dawn = ctx.createLinearGradient(0, height * 0.42, 0, height);
    dawn.addColorStop(0, "rgba(183,139,74,0)");
    dawn.addColorStop(0.46, "rgba(158,112,59,.12)");
    dawn.addColorStop(1, "rgba(16,23,24,.72)");
    ctx.fillStyle = dawn;
    ctx.fillRect(0, height * 0.34, width, height * 0.66);

    glow(
      width * 0.77,
      height * 0.28,
      Math.min(width, height) * 0.18,
      "208,156,79",
      0.18,
    );
    ctx.beginPath();
    ctx.arc(
      width * 0.77,
      height * 0.28,
      Math.min(width, height) * 0.025,
      0,
      TAU,
    );
    ctx.fillStyle = "rgba(221,183,111,.78)";
    ctx.fill();

    const layers = [
      { base: horizon + 10, color: "rgba(44,48,44,.58)", scale: 0.2 },
      { base: horizon + 48, color: "rgba(25,31,30,.84)", scale: 0.28 },
      { base: horizon + 96, color: "#101718", scale: 0.35 },
    ];
    layers.forEach((layer, layerIndex) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, layer.base);
      for (let x = 0; x <= width + 20; x += Math.max(38, width / 18)) {
        const wave =
          Math.sin(x * 0.011 + layerIndex * 1.7) * height * 0.035 +
          Math.sin(x * 0.027 + 1.1) * height * 0.018;
        const peak =
          (0.45 + 0.55 * Math.sin(x * 0.006 + layerIndex)) *
          height *
          layer.scale;
        ctx.lineTo(x, layer.base - peak - wave);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();
    });

    ctx.beginPath();
    ctx.moveTo(width * 0.48, height);
    ctx.bezierCurveTo(
      width * 0.43,
      height * 0.87,
      width * 0.62,
      height * 0.79,
      width * 0.57,
      horizon,
    );
    ctx.bezierCurveTo(
      width * 0.69,
      height * 0.79,
      width * 0.65,
      height * 0.9,
      width * 0.74,
      height,
    );
    const river = ctx.createLinearGradient(0, horizon, 0, height);
    river.addColorStop(0, "rgba(177,153,105,.1)");
    river.addColorStop(1, "rgba(90,116,125,.34)");
    ctx.fillStyle = river;
    ctx.fill();

    ctx.strokeStyle = "rgba(198,184,146,.23)";
    ctx.lineWidth = 0.7;
    for (let index = 0; index < 5; index++) {
      const bx = width * (0.14 + index * 0.18);
      const by = horizon + 42 + (index % 2) * 28;
      ctx.beginPath();
      ctx.moveTo(bx, by + 44);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx - 14, by + 20);
      ctx.moveTo(bx, by + 8);
      ctx.lineTo(bx + 17, by + 26);
      ctx.stroke();
    }
    for (let index = 0; index < 3; index++) {
      const bx =
        width * 0.19 + index * 19 + Math.sin(time * 0.00035 + index) * 4;
      const by = height * 0.43 + index * 8;
      ctx.beginPath();
      ctx.arc(bx, by, 8, Math.PI * 1.08, Math.PI * 1.92);
      ctx.arc(bx + 16, by, 8, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#030405";
    ctx.fillRect(0, 0, width, height);

    const intro = smooth(0, 1, (time - introStarted) / 4300);
    const p = Math.max(progress, intro * 0.22);
    const mobile = width < 760;
    const t = reduced.value ? 0 : time * 0.001;
    const centerX = width * (mobile ? 0.5 : 0.66);
    const centerY = height * (mobile ? 0.44 : 0.5);
    const baseRadius = Math.min(
      width * (mobile ? 0.21 : 0.115),
      height * (mobile ? 0.13 : 0.18),
    );
    const starReveal = smooth(0.01, 0.15, p);

    const sky = ctx.createRadialGradient(
      centerX,
      centerY,
      0,
      centerX,
      centerY,
      Math.max(width, height) * 0.72,
    );
    sky.addColorStop(0, `rgba(48,39,29,${0.14 * starReveal})`);
    sky.addColorStop(0.48, "rgba(8,10,12,.62)");
    sky.addColorStop(1, "#030405");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    for (const star of stars) {
      const flicker =
        0.58 + Math.sin(t * (0.35 + star.depth) + star.phase) * 0.3;
      const expansion = 1 + smooth(0.72, 0.96, p) * star.depth * 0.14;
      const sx = centerX + (star.x * width - centerX) * expansion;
      const sy = centerY + (star.y * height - centerY) * expansion;
      ctx.beginPath();
      ctx.arc(sx, sy, star.size * (mobile ? 0.72 : 1), 0, TAU);
      ctx.fillStyle = `rgba(211,199,169,${starReveal * star.depth * flicker * 0.42})`;
      ctx.fill();
    }

    const gathering = 1 - smooth(0.19, 0.3, p);
    for (const particle of qi) {
      const angle = particle.angle + t * 0.05 * particle.drift;
      const spiral =
        particle.radius * Math.max(width, height) * 0.45 * gathering;
      const x = centerX + Math.cos(angle) * spiral;
      const y = centerY + Math.sin(angle) * spiral * 0.56;
      ctx.beginPath();
      ctx.arc(x, y, particle.size, 0, TAU);
      const color =
        particle.tone === 0
          ? "226,196,139"
          : particle.tone === 1
            ? "123,139,151"
            : "238,226,203";
      ctx.fillStyle = `rgba(${color},${smooth(0.02, 0.14, p) * gathering * 0.42})`;
      ctx.fill();
    }

    const revealTaiji = smooth(0.08, 0.21, p);
    const split = smooth(0.27, 0.36, p);
    const rejoin = smooth(0.55, 0.67, p);
    glow(centerX, centerY, baseRadius * 3.2, "171,128,70", 0.08 * revealTaiji);
    drawTaiji(
      centerX,
      centerY,
      baseRadius * (0.44 + revealTaiji * 0.56),
      t * 0.09 + p * 1.8,
      revealTaiji * (1 - split * 0.82) + rejoin * 0.88,
    );

    const dualAlpha = split * (1 - smooth(0.43, 0.52, p));
    const dualDistance = baseRadius * (1.1 + split * 2.35);
    [
      { sign: -1, name: "阴", color: "102,123,142" },
      { sign: 1, name: "阳", color: "213,174,103" },
    ].forEach((orb) => {
      const x = centerX + orb.sign * dualDistance;
      const y = centerY + Math.sin(t * 0.32 + orb.sign) * baseRadius * 0.12;
      glow(x, y, baseRadius * 1.4, orb.color, 0.16 * dualAlpha);
      ctx.beginPath();
      ctx.arc(x, y, baseRadius * 0.43, 0, TAU);
      ctx.strokeStyle = `rgba(${orb.color},${0.78 * dualAlpha})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = `rgba(221,211,190,${0.72 * dualAlpha})`;
      ctx.font = `${Math.max(11, baseRadius * 0.18)}px "Noto Serif SC", serif`;
      ctx.textAlign = "center";
      ctx.fillText(orb.name, x, y + 4);
    });

    const fourAlpha = smooth(0.38, 0.48, p) * (1 - smooth(0.58, 0.67, p));
    const fourNames = ["太阳", "少阴", "太阴", "少阳"];
    for (let index = 0; index < 4; index++) {
      const angle = -Math.PI / 2 + index * (Math.PI / 2) + t * 0.018;
      const distance = baseRadius * (2.25 + smooth(0.38, 0.5, p));
      const x = centerX + Math.cos(angle) * distance;
      const y = centerY + Math.sin(angle) * distance;
      const warm = index === 0 || index === 3;
      const color = warm ? "215,176,104" : "103,132,153";
      glow(x, y, baseRadius * 0.9, color, 0.13 * fourAlpha);
      ctx.beginPath();
      ctx.arc(x, y, baseRadius * 0.29, 0, TAU);
      ctx.strokeStyle = `rgba(${color},${0.68 * fourAlpha})`;
      ctx.stroke();
      ctx.fillStyle = `rgba(220,211,193,${0.7 * fourAlpha})`;
      ctx.font = `${Math.max(9, baseRadius * 0.13)}px "Noto Serif SC", serif`;
      ctx.textAlign = "center";
      ctx.fillText(fourNames[index], x, y + 3);
    }

    const baguaAlpha = smooth(0.54, 0.68, p);
    const ringRadius =
      baseRadius * (mobile ? 2.75 : 3.35) * (1 + smooth(0.72, 0.94, p) * 0.25);
    if (baguaAlpha > 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, ringRadius, 0, TAU);
      ctx.strokeStyle = `rgba(195,166,110,${baguaAlpha * 0.16})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
      trigrams.forEach((item, index) => {
        const itemAlpha = smooth(0.55 + index * 0.017, 0.62 + index * 0.017, p);
        const angle = -Math.PI / 2 + index * (TAU / 8) + t * 0.009;
        const x = centerX + Math.cos(angle) * ringRadius;
        const y = centerY + Math.sin(angle) * ringRadius;
        drawTrigram(
          x,
          y,
          baseRadius * (mobile ? 0.42 : 0.48),
          item,
          itemAlpha,
          angle + Math.PI / 2,
        );
        ctx.fillStyle = `rgba(190,174,141,${itemAlpha * 0.62})`;
        ctx.font = `${Math.max(8, baseRadius * 0.12)}px "Noto Serif SC", serif`;
        ctx.textAlign = "center";
        ctx.fillText(
          item.name,
          centerX + Math.cos(angle) * ringRadius * 1.16,
          centerY + Math.sin(angle) * ringRadius * 1.16 + 3,
        );
      });
    }

    const world = smooth(0.77, 0.94, p);
    const flash = stageOpacity(p, 0.73, 0.78, 0.82, 0.9);
    glow(
      centerX,
      centerY,
      baseRadius * (2.2 + flash * 5),
      "223,177,91",
      0.2 * flash,
    );
    drawWorld(world, time);

    if (!mobile) {
      const copyScrim = ctx.createLinearGradient(0, 0, width * 0.58, 0);
      copyScrim.addColorStop(0, "rgba(3,4,5,.98)");
      copyScrim.addColorStop(0.52, "rgba(3,4,5,.76)");
      copyScrim.addColorStop(1, "rgba(3,4,5,0)");
      ctx.fillStyle = copyScrim;
      ctx.fillRect(0, 0, width * 0.58, height);
    }

    const vignette = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.18,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(0.72, "rgba(0,0,0,.12)");
    vignette.addColorStop(1, "rgba(0,0,0,.68)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  function update() {
    if (reduced.value) progress = 0.94;
    else progress = clamp((scrollY - top) / travel);
    phase.value =
      progress < 0.18
        ? 0
        : progress < 0.38
          ? 1
          : progress < 0.59
            ? 2
            : progress < 0.8
              ? 3
              : 4;
    el.style.setProperty("--genesis-progress", progress.toFixed(4));
    el.style.setProperty(
      "--void-opacity",
      (1 - smooth(0.14, 0.2, progress)).toFixed(3),
    );
    el.style.setProperty(
      "--taiji-opacity",
      stageOpacity(progress, 0.15, 0.2, 0.34, 0.4).toFixed(3),
    );
    el.style.setProperty(
      "--four-opacity",
      stageOpacity(progress, 0.36, 0.42, 0.55, 0.61).toFixed(3),
    );
    el.style.setProperty(
      "--bagua-opacity",
      stageOpacity(progress, 0.57, 0.64, 0.77, 0.83).toFixed(3),
    );
    el.style.setProperty(
      "--world-opacity",
      smooth(0.8, 0.88, progress).toFixed(3),
    );
    if (reduced.value) draw(performance.now());
  }

  function resize() {
    width = el.clientWidth;
    height = innerHeight;
    top = el.getBoundingClientRect().top + scrollY;
    travel = Math.max(1, el.offsetHeight - height);
    dpr = Math.min(devicePixelRatio || 1, width < 760 ? 1.5 : 1.75);
    surface.width = Math.round(width * dpr);
    surface.height = Math.round(height * dpr);
    surface.style.width = `${width}px`;
    surface.style.height = `${height}px`;
    update();
    draw(performance.now());
  }

  function tick(time) {
    if (!active) return;
    frame = requestAnimationFrame(tick);
    if (
      !visible ||
      document.hidden ||
      reduced.value ||
      time - lastFrame < (width < 760 ? 30 : 16)
    )
      return;
    lastFrame = time;
    draw(time);
  }

  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const handleMedia = () => {
    reduced.value = media.matches;
    update();
  };
  reduced.value = media.matches;
  media.addEventListener("change", handleMedia);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(el);
  const visibilityObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) draw(performance.now());
    },
    { rootMargin: "100px" },
  );
  visibilityObserver.observe(el);

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  resize();
  frame = requestAnimationFrame(tick);

  dispose = () => {
    active = false;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    media.removeEventListener("change", handleMedia);
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", resize);
  };
});

onUnmounted(() => dispose());
</script>

<template>
  <section ref="root" class="genesis-journey" aria-label="太极生万物的滚动动画">
    <div class="genesis-stage">
      <canvas ref="canvas" class="genesis-canvas" aria-hidden="true"></canvas>
      <div class="genesis-grain" aria-hidden="true"></div>

      <article
        class="genesis-copy genesis-void"
        :inert="!reduced && phase !== 0"
        :aria-hidden="!reduced && phase !== 0"
      >
        <span>00 · 混沌初开</span>
        <h1>天地未形，<br /><em>万籁俱寂。</em></h1>
        <p>黑暗不是空无。第一缕气息正在虚无中相遇，阴与阳尚未分名。</p>
        <div class="genesis-actions">
          <button @click="emit('explore')">
            进入六十四卦 <ArrowUpRight :size="16" />
          </button>
          <button @click="emit('cast')">
            起一卦 <ChevronRight :size="15" />
          </button>
        </div>
      </article>

      <article
        class="genesis-copy genesis-taiji"
        :inert="!reduced && phase !== 1"
        :aria-hidden="!reduced && phase !== 1"
      >
        <span>01 · 无极而太极</span>
        <h2>一气旋生，<br /><em>阴阳始判。</em></h2>
        <p>黑白二气彼此追逐，却从未真正分离。相反相成，变化由此发生。</p>
      </article>

      <article
        class="genesis-copy genesis-four"
        :inert="!reduced && phase !== 2"
        :aria-hidden="!reduced && phase !== 2"
      >
        <span>02 · 两仪生四象</span>
        <h2>阴阳再分，<br /><em>四时有序。</em></h2>
        <p>太阳、少阴、太阴、少阳向四方展开，如昼夜递嬗，如寒暑往来。</p>
      </article>

      <article
        class="genesis-copy genesis-bagua"
        :inert="!reduced && phase !== 3"
        :aria-hidden="!reduced && phase !== 3"
      >
        <span>03 · 四象生八卦</span>
        <h2>八方定位，<br /><em>万变有象。</em></h2>
        <p>
          乾坤定天地，震巽起动入，坎离见险明，艮兑成止悦。八卦相重，遂成六十四卦。
        </p>
      </article>

      <article
        class="genesis-copy genesis-world"
        :inert="!reduced && phase !== 4"
        :aria-hidden="!reduced && phase !== 4"
      >
        <span>04 · 八卦生万物</span>
        <h2>山川既列，<br /><em>万物并生。</em></h2>
        <p>
          日月星辰、江河草木，都在阴阳往复中显现。六十四卦，正是观察万变的六十四扇门。
        </p>
        <button class="genesis-down" @click="emit('explore')">
          从乾卦开始观变 <ArrowDown :size="16" />
        </button>
      </article>

      <nav class="genesis-nav" aria-label="动画章节">
        <button
          v-for="(item, index) in chapters"
          :key="item.n"
          :class="{ active: phase === index }"
          :aria-label="`滚动至${item.label}`"
          @click="jumpTo(index)"
        >
          <i></i><span>{{ item.n }} {{ item.label }}</span>
        </button>
      </nav>
      <div class="genesis-footer" aria-hidden="true">
        <span><i></i> SCROLL · 观其生化</span>
        <b>太极 · 两仪 · 四象 · 八卦 · 万物</b>
        <strong>{{ String(phase + 1).padStart(2, "0") }} / 05</strong>
      </div>
    </div>
  </section>
</template>

<style scoped>
.genesis-journey {
  position: relative;
  height: 540svh;
  min-height: 3900px;
  background: #030405;
  --void-opacity: 1;
  --taiji-opacity: 0;
  --four-opacity: 0;
  --bagua-opacity: 0;
  --world-opacity: 0;
}
.genesis-stage {
  position: sticky;
  top: 0;
  height: 100svh;
  min-height: 620px;
  overflow: hidden;
  background: #030405;
}
.genesis-canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.genesis-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.19;
  mix-blend-mode: soft-light;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.22'/%3E%3C/svg%3E");
}
.genesis-copy {
  position: absolute;
  z-index: 2;
  left: max(7vw, 56px);
  top: 50%;
  width: min(510px, 39vw);
  transform: translateY(calc(-50% + 32px));
  pointer-events: none;
  color: #dcd5c7;
  transition:
    opacity 0.14s linear,
    transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.genesis-copy > span {
  display: flex;
  align-items: center;
  gap: 14px;
  color: #a4875b;
  font-size: 8px;
  letter-spacing: 3px;
  text-transform: uppercase;
}
.genesis-copy > span:before {
  content: "";
  width: 38px;
  height: 1px;
  background: linear-gradient(90deg, #b29261, transparent);
}
.genesis-copy h1,
.genesis-copy h2 {
  margin: 25px 0 24px;
  font-family: "Noto Serif SC", serif;
  font-weight: 500;
  font-size: clamp(52px, 6.5vw, 96px);
  line-height: 1.24;
  letter-spacing: -4px;
  color: #e5dfd3;
}
.genesis-copy h2 {
  font-size: clamp(43px, 5.2vw, 76px);
}
.genesis-copy em {
  font-style: normal;
  color: #9b8058;
}
.genesis-copy p {
  max-width: 440px;
  color: #858e98;
  font-size: 12px;
  line-height: 2.15;
  letter-spacing: 0.2px;
}
.genesis-void {
  opacity: var(--void-opacity);
  transform: translateY(calc(-50% + (1 - var(--void-opacity)) * 34px));
  pointer-events: auto;
  animation: genesis-copy-in 2.3s both;
}
.genesis-taiji {
  opacity: var(--taiji-opacity);
  transform: translateY(calc(-50% + (1 - var(--taiji-opacity)) * 34px));
}
.genesis-four {
  opacity: var(--four-opacity);
  transform: translateY(calc(-50% + (1 - var(--four-opacity)) * 34px));
}
.genesis-bagua {
  opacity: var(--bagua-opacity);
  transform: translateY(calc(-50% + (1 - var(--bagua-opacity)) * 34px));
}
.genesis-world {
  opacity: var(--world-opacity);
  transform: translateY(calc(-50% + (1 - var(--world-opacity)) * 34px));
}
.genesis-actions {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-top: 34px;
}
.genesis-actions button,
.genesis-down {
  display: inline-flex;
  align-items: center;
  gap: 15px;
  min-height: 43px;
  border: 1px solid #a98a5860;
  border-radius: 999px;
  padding: 11px 20px;
  color: #c9b896;
  background: #99774212;
  font-size: 10px;
  letter-spacing: 1px;
  pointer-events: auto;
  transition: 0.35s ease;
}
.genesis-actions button + button {
  border-color: transparent;
  background: transparent;
  color: #8b939b;
  padding-inline: 0;
}
.genesis-actions button:hover,
.genesis-down:hover {
  color: #f0dfbd;
  border-color: #c4a56c;
  transform: translateY(-2px);
}
.genesis-down {
  margin-top: 30px;
  background: #07090ab8;
}
.genesis-nav {
  position: absolute;
  z-index: 3;
  right: 30px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 15px;
}
.genesis-nav button {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 3px;
  color: #59616a;
  font-size: 7px;
  letter-spacing: 1px;
  transition: 0.3s;
}
.genesis-nav i {
  display: block;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #69717a;
  transition: 0.35s;
}
.genesis-nav span {
  opacity: 0;
  transform: translateX(-5px);
  transition: 0.35s;
}
.genesis-nav button.active {
  color: #b39b74;
}
.genesis-nav button.active i {
  height: 22px;
  border-radius: 2px;
  background: #b29463;
}
.genesis-nav button.active span,
.genesis-nav button:hover span {
  opacity: 1;
  transform: none;
}
.genesis-footer {
  position: absolute;
  z-index: 2;
  left: 7vw;
  right: 7vw;
  bottom: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #555e67;
  font-size: 7px;
  letter-spacing: 2px;
}
.genesis-footer > span {
  display: flex;
  align-items: center;
  gap: 12px;
}
.genesis-footer > span i {
  width: 42px;
  height: 1px;
  background: linear-gradient(90deg, #9f8254, transparent);
}
.genesis-footer b {
  font-weight: 400;
  letter-spacing: 4px;
  color: #4f555b;
}
.genesis-footer strong {
  font-family: Georgia, serif;
  font-size: 10px;
  font-weight: 400;
  color: #837359;
}
@keyframes genesis-copy-in {
  0%,
  28% {
    opacity: 0;
  }
  100% {
    opacity: var(--void-opacity);
  }
}
@media (max-width: 760px) {
  .genesis-journey {
    height: 455svh;
    min-height: 3000px;
  }
  .genesis-stage {
    min-height: 590px;
  }
  .genesis-copy {
    left: 23px;
    right: 23px;
    top: auto;
    bottom: 118px;
    width: auto;
    transform: translateY(20px);
    padding: 0 2px;
  }
  .genesis-copy h1,
  .genesis-copy h2 {
    font-size: clamp(40px, 11.5vw, 54px);
    letter-spacing: -2px;
    line-height: 1.28;
    margin: 18px 0;
  }
  .genesis-copy p {
    font-size: 10px;
    line-height: 2;
    max-width: 315px;
  }
  .genesis-copy > span {
    font-size: 7px;
    letter-spacing: 2px;
  }
  .genesis-void,
  .genesis-taiji,
  .genesis-four,
  .genesis-bagua,
  .genesis-world {
    transform: translateY(calc((1 - var(--void-opacity)) * 20px));
  }
  .genesis-taiji {
    transform: translateY(calc((1 - var(--taiji-opacity)) * 20px));
  }
  .genesis-four {
    transform: translateY(calc((1 - var(--four-opacity)) * 20px));
  }
  .genesis-bagua {
    transform: translateY(calc((1 - var(--bagua-opacity)) * 20px));
  }
  .genesis-world {
    transform: translateY(calc((1 - var(--world-opacity)) * 20px));
  }
  .genesis-actions {
    gap: 17px;
    margin-top: 23px;
  }
  .genesis-actions button,
  .genesis-down {
    font-size: 9px;
    min-height: 38px;
    padding: 9px 15px;
  }
  .genesis-nav {
    right: 13px;
    top: 43%;
    gap: 11px;
  }
  .genesis-nav span {
    display: none;
  }
  .genesis-nav button.active i {
    height: 17px;
  }
  .genesis-footer {
    left: 23px;
    right: 23px;
    bottom: 82px;
  }
  .genesis-footer b {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .genesis-journey {
    height: 100svh;
    min-height: 680px;
  }
  .genesis-stage {
    position: relative;
  }
  .genesis-copy {
    display: none;
  }
  .genesis-world {
    display: block;
    top: 50%;
    bottom: auto;
    opacity: 1 !important;
    transform: translateY(-50%);
  }
  .genesis-nav,
  .genesis-footer {
    display: none;
  }
}
</style>
