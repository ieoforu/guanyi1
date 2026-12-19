<script setup>
defineProps({error: {default: null},name:{default:'奇门工作区'}});
const reload = () => window.location.reload();
</script>

<template>
  <section class="qm-route-state" data-page-shell :aria-busy="!error">
    <div class="qm-route-grid" :class="{'is-loading': !error}" aria-hidden="true">
      <i v-for="n in 9" :key="n" :style="{'--cell': n}"></i>
    </div>
    <div role="status" aria-live="polite">
      <p class="qm-route-caption">观易 · {{ name }}</p>
      <h1>{{error ? '暂时无法打开' + name : '正在打开' + name}}</h1>
      <p>{{error ? '加载未完成，请重新加载后继续。' : '静候片刻，即将展开。'}}</p>
    </div>
    <div v-if="error" class="qm-route-actions">
      <button type="button" @click="reload">重新加载</button>
      <a href="#/home">返回观易</a>
    </div>
  </section>
</template>

<style scoped>
.qm-route-state{min-height:70svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;text-align:center;padding:110px 24px 60px;color:#d4c49e}
.qm-route-state h1{font-family:var(--font-serif,serif);font-size:clamp(22px,4vw,32px);font-weight:400;line-height:1.6;margin:12px 0}
.qm-route-state p{line-height:1.9;margin:0;color:#aaa08b;font-size:14px}.qm-route-caption{letter-spacing:.25em}
.qm-route-grid{display:grid;grid-template-columns:repeat(3,13px);gap:6px;transform:rotate(45deg)}
.qm-route-grid i{height:13px;border:1px solid #aa8951;opacity:.65}
.qm-route-grid.is-loading i{animation:qm-route-pulse 1.8s ease-in-out infinite;animation-delay:calc(var(--cell)*.12s)}
.qm-route-actions{display:flex;align-items:center;gap:24px;flex-wrap:wrap;justify-content:center}
.qm-route-actions button,.qm-route-actions a{font:inherit;color:#d4c49e;min-height:44px;padding:10px 16px}
.qm-route-actions button{border:1px solid #8e7445;background:transparent;cursor:pointer}.qm-route-actions a{text-decoration:underline;text-underline-offset:5px}
.qm-route-actions :focus-visible{outline:2px solid #e4cc95;outline-offset:5px}
@keyframes qm-route-pulse{0%,100%{opacity:.25}50%{opacity:1}}
@media(prefers-reduced-motion:reduce){.qm-route-grid.is-loading i{animation:none;opacity:.75}}
</style>
