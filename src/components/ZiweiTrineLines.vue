<script setup>
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';

const props = defineProps({branchIndex: Number, related: Array, label: String});
const overlay = ref(null);
const points = ref({});
let observer;

function measure() {
  const board = overlay.value?.parentElement;
  if (!board) return;
  const bounds = overlay.value.getBoundingClientRect();
  points.value = Object.fromEntries([...board.querySelectorAll('[data-branch-index]')].map(palace => {
    const rect = palace.getBoundingClientRect();
    return [Number(palace.dataset.branchIndex), {
      x: rect.left - bounds.left + rect.width / 2,
      y: rect.top - bounds.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
    }];
  }));
}

onMounted(() => {
  measure();
  observer = new ResizeObserver(measure);
  const board = overlay.value.parentElement;
  observer.observe(board);
  for (const palace of board.querySelectorAll('[data-branch-index]')) observer.observe(palace);
});
onBeforeUnmount(() => observer?.disconnect());

function innerEdge(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const scale = Math.min(from.width / 2 / Math.abs(dx), from.height / 2 / Math.abs(dy));
  return {x: from.x + dx * scale, y: from.y + dy * scale};
}
const lines = computed(() => {
  const start = points.value[props.branchIndex];
  if (!start) return [];
  return (props.related || []).flatMap((branch, index) => {
    const end = points.value[branch];
    if (!end || branch === props.branchIndex) return [];
    return [{branch, opposite: index === 2, from: innerEdge(start, end), to: innerEdge(end, start)}];
  });
});
</script>

<template>
  <svg ref="overlay" class="zt-lines" role="img" :aria-label="label" :data-trine-anchor="branchIndex">
    <g v-for="line in lines" :key="line.branch" :class="{opposite:line.opposite}" :data-trine-branch="line.branch">
      <line :x1="line.from.x" :y1="line.from.y" :x2="line.to.x" :y2="line.to.y"/>
      <circle :cx="line.to.x" :cy="line.to.y" r="3"/>
    </g>
  </svg>
</template>

<style scoped>
.zt-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible}
.zt-lines line{stroke:#debb83;stroke-width:1.7;opacity:.82}
.zt-lines circle{fill:#e5c58b}
.zt-lines .opposite line{stroke:#c9a8ed;stroke-dasharray:5 4}
.zt-lines .opposite circle{fill:#c9a8ed}
</style>
