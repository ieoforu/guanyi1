<script setup>
import {ref,onMounted,onUnmounted} from 'vue';
const host=ref(null),playing=ref(true),progress=ref(0),ready=ref(false);
let sky,disposed=false;
onMounted(async()=>{
  try{const {createZiweiSky}=await import('../three/ziweiSky.js');if(disposed)return;sky=createZiweiSky(host.value,{onProgress:v=>progress.value=v});ready.value=true;}
  catch{ready.value=false;}
});
onUnmounted(()=>{disposed=true;sky?.dispose();});
function toggle(){playing.value=!playing.value;sky?.setPlaying(playing.value);}
function replay(){playing.value=true;sky?.replay();}
</script>
<template>
  <figure class="z-sky" aria-label="紫微垣星轨意境动画，群星环绕中央灵光">
    <div class="z-sky-aura" aria-hidden="true"></div>
    <div v-if="!ready" class="z-sky-poster" aria-hidden="true"><i></i><i></i><i></i><b>✦</b></div>
    <div ref="host" class="z-sky-canvas" aria-hidden="true"></div>
    <div class="z-sky-heading"><span>紫 微 垣</span><small>群星拱极 · 万象循序</small></div>
    <figcaption><span>星象意境 / 实时星幕</span><div v-if="ready" class="z-film-controls"><button type="button" :aria-label="playing?'暂停星幕':'播放星幕'" :aria-pressed="!playing" @click="toggle">{{playing?'Ⅱ':'▷'}}</button><button type="button" aria-label="重播星幕" @click="replay">↺</button></div></figcaption>
    <div v-if="ready" class="z-film-track" aria-hidden="true"><i :style="{transform:`scaleX(${progress})`}"></i></div>
  </figure>
</template>
<style scoped>
.z-sky{position:relative;width:100%;aspect-ratio:1.06;margin:0;isolation:isolate}.z-sky-aura{position:absolute;inset:10% -9%;background:radial-gradient(ellipse at 51% 53%,#8653b232,transparent 58%),radial-gradient(ellipse at 43% 53%,#ae85471a,transparent 42%);filter:blur(20px);z-index:-1}.z-sky-canvas{position:absolute;inset:0}.z-sky-canvas :deep(canvas){display:block;width:100%;height:100%}.z-sky-heading{position:absolute;top:3%;left:0;width:100%;text-align:center;pointer-events:none}.z-sky-heading>span{font:22px var(--serif);letter-spacing:.45em;color:#e8d7bd}.z-sky-heading small{display:block;margin-top:12px;font-size:10px;letter-spacing:.25em;color:#8f7e9c}.z-sky figcaption{position:absolute;bottom:4%;left:12%;right:12%;display:flex;justify-content:space-between;align-items:center;color:#8f829e;font-size:10px;letter-spacing:.15em}.z-film-controls{display:flex;gap:5px}.z-film-controls button{border:0;background:none;color:#cbb6d8;width:34px;height:36px;cursor:pointer;font-size:18px}.z-film-controls button:focus-visible{outline:1px solid #e6c98f}.z-film-track{position:absolute;bottom:3%;left:12%;right:12%;height:1px;background:#b593c11c}.z-film-track i{display:block;width:100%;height:100%;transform-origin:left;background:linear-gradient(90deg,#725d88,#e7cba0)}.z-sky-poster{position:absolute;inset:18%;perspective:600px}.z-sky-poster i{position:absolute;inset:0;border:1px solid #c0a37b55;border-radius:50%;transform:rotateX(45deg) rotateY(30deg)}.z-sky-poster i:nth-child(2){transform:rotateX(-45deg) rotateY(55deg)}.z-sky-poster i:nth-child(3){transform:rotateX(65deg) rotateY(-22deg)}.z-sky-poster b{position:absolute;inset:0;display:grid;place-items:center;color:#edd7af;font-size:45px;text-shadow:0 0 35px #c9a5e1;font-weight:400}@media(max-width:760px){.z-sky-heading>span{font-size:19px}.z-sky-heading{top:1%}.z-sky figcaption{left:10%;right:10%}.z-film-controls button{width:44px;height:44px}.z-sky{aspect-ratio:1.1}}@media(prefers-reduced-motion:reduce){.z-film-controls,.z-film-track{display:none}}
</style>
