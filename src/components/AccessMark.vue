<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import NavSigil from './NavSigil.vue';
import { openPanel, restoreSession, account, panel } from '../privateAccess.js';
const emit = defineEmits(['home']);
const pressed = ref(false);
let timer,
  point,
  skip = false;
function cancel() {
  clearTimeout(timer);
  pressed.value = false;
  point = null;
}
function down(e) {
  if (!e.isPrimary || e.button !== 0) return;
  skip = false;
  cancel();
  point = { x: e.clientX, y: e.clientY, tolerance: e.pointerType === 'touch' ? 24 : 12 };
  pressed.value = true;
  // Touch already uses implicit capture. Explicit capture can fail in mobile WebViews.
  if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture?.(e.pointerId);
  timer = setTimeout(() => {
    cancel();
    skip = true;
    openPanel();
  }, 2000);
}
function move(e) {
  if (point && Math.hypot(e.clientX - point.x, e.clientY - point.y) > point.tolerance) {
    skip = true;
    cancel();
  }
}
function tap(e) {
  if (e.detail && skip) {
    skip = false;
    return;
  }
  emit('home');
}
function clearOtherTab(e) {
  if (e.key === 'guanyi.account-change') {
    panel.value = null;
    account.value = null;
    restoreSession();
  }
}
onMounted(() => {
  window.addEventListener('storage', clearOtherTab);
  window.addEventListener('blur', cancel);
});
onBeforeUnmount(() => {
  window.removeEventListener('storage', clearOtherTab);
  cancel();
  window.removeEventListener('blur', cancel);
});
</script>
<template>
  <a
    href="#/home"
    class="wordmark"
    :class="{ 'access-hold': pressed, 'access-ready': account }"
    aria-label="观易首页，长按两秒或按空格打开私人工作台"
    @contextmenu.prevent
    @dragstart.prevent
    @pointerdown="down"
    @pointermove="move"
    @pointerup="cancel"
    @pointercancel="cancel"
    @lostpointercapture="cancel"
    @keydown.space.prevent="openPanel()"
    @click.prevent="tap"
  >
    <NavSigil kind="home" /><strong>观易</strong><span class="wordmark-en">GUAN YI</span>
  </a>
</template>
<style scoped>
.wordmark {
  min-height: 44px;
  touch-action: pinch-zoom;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.wordmark :deep(svg) {
  pointer-events: none;
  transition:
    filter 0.3s,
    color 0.3s;
}
.access-ready :deep(svg),
.access-hold :deep(svg) {
  color: #ffe29e;
  filter: drop-shadow(0 0 6px #ffc55daa);
}
.access-hold :deep(svg) {
  animation: turn-key 2s ease-in-out forwards;
}
@keyframes turn-key {
  to {
    transform: rotate(360deg) scale(1.28);
    filter: drop-shadow(0 0 9px #ffcf89);
  }
}
@media (prefers-reduced-motion: reduce) {
  .access-hold :deep(svg) {
    animation: none;
  }
}
</style>
