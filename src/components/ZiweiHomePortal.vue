<script setup>
import ZiweiOrbit from './ZiweiOrbit.vue';
import ScrollCopy from './ScrollCopy.vue';
import InkText from './InkText.vue';
const emit=defineEmits(['enter']);
</script>
<template>
  <section class="zw-home-portal" aria-labelledby="ziwei-home-title">
    <ZiweiOrbit compact class="zw-home-art"/>
    <ScrollCopy v-slot="{active}" class="zw-home-copy"><span class="zw-home-eyebrow">紫微斗数 / 星河与人生</span><h2 id="ziwei-home-title"><InkText text="观星河之序，\n照人生之境。" :active="active" /></h2><p>以十二宫为镜，以星曜为象。<br>从天地的流转，回到与你有关的人生。</p><button @click="emit('enter')">探索紫微斗数</button><small>初篇 · 问题准备与星宫导览</small></ScrollCopy>
  </section>
</template>
<style scoped>
.zw-home-portal{max-width:1320px;min-height:90svh;margin:auto;padding:100px 7%;display:grid;grid-template-columns:1.1fr 1fr;gap:6%;align-items:center;position:relative;isolation:isolate}.zw-home-portal:before{content:'';position:absolute;inset:0 -8%;background:radial-gradient(ellipse at 30% 55%,#6b38851a,transparent 60%);z-index:-1}.zw-home-art{width:118%;margin-left:-9%}.zw-home-eyebrow{color:#b19bc0;font-size:12px;letter-spacing:.18em}.zw-home-copy h2{font-family:var(--serif);font-weight:400;color:#e4d5e7;font-size:clamp(30px,3vw,47px);line-height:1.65;letter-spacing:2px;margin:26px 0}.zw-home-copy p{color:#a89bad;font-size:16px;line-height:2;margin:0}.zw-home-copy button{display:block;min-height:48px;margin-top:28px;padding:11px 24px;border:1px solid #b69bc059;border-radius:30px;color:#e5cfe7;font-size:14px;letter-spacing:.06em;background:#a578bc12;cursor:pointer}.zw-home-copy button:hover{background:#c6a6d2;color:#1e1423}.zw-home-copy small{display:block;font-size:12px;color:#8f7f9b;margin-top:18px}@media(max-width:760px){.zw-home-portal{grid-template-columns:1fr;gap:0;padding:55px 8% 80px;min-height:0;text-align:center}.zw-home-art{width:112%;margin:-25px -6% -5px}.zw-home-copy h2{font-size:30px;margin:20px 0}.zw-home-copy p{font-size:15px}.zw-home-copy button{margin-inline:auto}.zw-home-copy small{margin-top:16px}}
</style>
