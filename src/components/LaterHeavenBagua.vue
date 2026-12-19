<script setup>
import {ref,computed,onMounted,onUnmounted} from 'vue';
import {Pause,Play} from 'lucide-vue-next';
import InkText from './InkText.vue';
import ScrollCopy from './ScrollCopy.vue';
import {laterHeaven,cosmologySources} from '../data/cosmology';
const root=ref(null),active=ref(0),turn=ref(0),running=ref(true),visible=ref(false);let timer,observer;
const current=computed(()=>laterHeaven[active.value]);
const points=laterHeaven.map((g,i)=>{const a=Math.PI+i*Math.PI/4;return{...g,x:300+Math.cos(a)*207,y:300+Math.sin(a)*207};});
function choose(i){active.value=i;turn.value=i;running.value=false;}
onMounted(()=>{running.value=!matchMedia('(prefers-reduced-motion:reduce)').matches;observer=new IntersectionObserver(([e])=>visible.value=e.isIntersecting,{threshold:.15});observer.observe(root.value);timer=setInterval(()=>{if(visible.value&&running.value){active.value=(active.value+1)%8;turn.value++;}},2200);});
onUnmounted(()=>{clearInterval(timer);observer?.disconnect();});
</script>
<template><section ref="root" class="later-heaven cosmos-section" aria-labelledby="later-heaven-title" :style="{'--gua-color':current.color}">
 <ScrollCopy v-slot="{active:typing}" class="cosmos-heading"><span class="origin-eyebrow">THE LATER HEAVEN / 后天八卦</span><h2 id="later-heaven-title"><InkText text="八方有位，\n四时有序。" :active="typing" :speed="95"/></h2><p>从东方的震开始，循八方，观一轮生长收藏。</p></ScrollCopy>
 <div class="later-art"><div class="later-aura" aria-hidden="true"></div><svg viewBox="0 0 600 600" role="img" :aria-label="`后天八卦，南上北下，当前${current.name}卦，${current.direction}方，五行属${current.element}`">
  <defs><radialGradient id="later-core"><stop stop-color="#b8aa7c" stop-opacity=".12"/><stop offset="1" stop-color="#080b0c" stop-opacity="0"/></radialGradient></defs>
  <circle cx="300" cy="300" r="285" fill="url(#later-core)"/><circle cx="300" cy="300" r="266" class="later-ring"/><circle cx="300" cy="300" r="150" class="later-ring inner"/>
  <g v-for="i in 64" :key="i" :transform="`rotate(${i*360/64} 300 300)`"><path d="M300 35V40" class="later-tick"/></g>
  <g :transform="`rotate(${turn*45-90} 300 300)`" class="later-pointer"><path d="M300 165L296 176H304Z" fill="var(--gua-color)"/><path d="M300 183V219" stroke="var(--gua-color)" stroke-opacity=".45"/></g>
  <g v-for="(g,i) in points" :key="g.name" :transform="`translate(${g.x},${g.y})`" :style="{color:g.color}" :class="{'is-lit':active===i}" class="later-gua">
   <circle r="49" fill="currentColor" class="later-node-glow"/><circle r="42" fill="#05090b" stroke="currentColor" class="later-node-border"/>
   <g v-for="(bit,j) in g.bits" :key="j" :transform="`translate(0,${12-j*10})`"><path v-if="bit" d="M-21 0H21"/><path v-else d="M-21 0H-5M5 0H21"/></g>
   <text text-anchor="middle" y="66">{{g.name}} · {{g.element}}</text><text text-anchor="middle" y="-56" class="later-direction">{{g.direction}}</text>
  </g>
  <g class="later-center"><text x="300" y="284" text-anchor="middle" :fill="current.color">{{current.name}}</text><text x="300" y="320" text-anchor="middle" class="later-center-sub">{{current.image}} · {{current.direction}} · {{current.element}}</text><text x="300" y="348" text-anchor="middle" class="later-center-caption">{{current.phrase}}</text></g>
 </svg></div>
 <div class="later-steps" aria-label="选择后天八卦"><button v-for="(g,i) in laterHeaven" :key="g.name" :aria-pressed="active===i" :style="{'--step-color':g.color}" @click="choose(i)"><i></i>{{g.name}}</button><button class="later-pause" :aria-label="running?'暂停后天八卦循环':'播放后天八卦循环'" @click="running=!running"><Pause v-if="running" :size="13"/><Play v-else :size="13"/></button></div>
 <p class="cosmos-footnote">南上 · 北下 · 东左 · 西右 / 卦色依五行配色 · <a :href="cosmologySources.bagua" target="_blank" rel="noopener noreferrer">《周易·说卦传》 ↗</a></p>
</section></template>
<style scoped>
.later-heaven{padding-bottom:100px}.later-art{position:relative;width:min(640px,96vw);margin:10px auto 25px;isolation:isolate}.later-art svg{width:100%;position:relative}.later-aura{position:absolute;inset:13%;background:radial-gradient(ellipse,var(--gua-color),transparent 65%);opacity:.1;filter:blur(45px);transition:background 1.5s}.later-ring{stroke:#bbad852c;fill:none;stroke-width:.5}.later-ring.inner{stroke-dasharray:1 8}.later-tick{stroke:#b7a88250;stroke-width:.7}.later-pointer{transition:transform 1.4s cubic-bezier(.22,1,.36,1)}.later-gua>g{stroke:currentColor;stroke-width:4;fill:none;opacity:.38;transition:opacity 1s,filter 1s}.later-node-glow{opacity:0;filter:blur(14px);transition:opacity 1s}.later-node-border{opacity:.35;stroke-width:.6;transition:opacity 1s}.later-gua>text{font:13px 'SimSun',serif;letter-spacing:2px;fill:currentColor;opacity:.5;transition:opacity 1s}.later-gua>.later-direction{font:10px sans-serif;letter-spacing:2px;fill:#9c9a90}.later-gua.is-lit>g{opacity:1;filter:drop-shadow(0 0 5px currentColor)}.is-lit .later-node-glow{opacity:.21}.is-lit .later-node-border,.later-gua.is-lit>text{opacity:1}.later-center>text{font:52px 'SimSun',serif;transition:fill 1s}.later-center .later-center-sub{font:11px sans-serif;fill:#a6a99d;letter-spacing:3px}.later-center .later-center-caption{font:12px 'SimSun',serif;fill:#d0c7ab;letter-spacing:3px}.later-steps{display:flex;align-items:center;justify-content:center;gap:24px;margin:0 20px}.later-steps button{background:none;display:flex;align-items:center;gap:6px;padding:12px 0;color:#80877f;font-size:11px;border-bottom:1px solid transparent}.later-steps i{width:4px;height:4px;border-radius:50%;background:var(--step-color);opacity:.4}.later-steps button[aria-pressed=true]{color:var(--step-color);border-color:var(--step-color)}.later-steps button[aria-pressed=true] i{opacity:1;box-shadow:0 0 8px var(--step-color)}.later-steps .later-pause{padding:12px 7px}@media(max-width:760px){.later-steps{gap:14px;margin:0 10px}.later-steps button{font-size:10px;gap:4px}.later-steps i{width:3px;height:3px}.later-art{width:98vw}.later-aura{filter:blur(25px)}}@media(prefers-reduced-motion:reduce){.later-pointer{transition:none}}
</style>
