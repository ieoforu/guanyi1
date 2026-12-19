<script setup>
import {ref,computed,onMounted,onUnmounted,useId} from 'vue';
import {Pause,Play} from 'lucide-vue-next';
import InkText from './InkText.vue';
import ScrollCopy from './ScrollCopy.vue';
import {elements,generation,restraint,cosmologySources} from '../data/cosmology';
const root=ref(null),step=ref(0),running=ref(false),visible=ref(false),pageVisible=ref(true);
const uid=useId();let timer,observer,motionPreference;
const points=elements.map((_,i)=>{const a=-Math.PI/2+i*Math.PI*2/5;return{x:300+Math.cos(a)*204,y:286+Math.sin(a)*204};});
const descriptions={木生火:'木为火之资，生发的力量转为明亮。',火生土:'火化而归土，升腾之后，沉淀与承载。',土生金:'金藏于土，蕴蓄之中凝结成形。',金生水:'金与水相生，收敛之后，流动归藏。',水生木:'水润木长，归藏的力量再次萌发。',木克土:'木根入土，疏达与约束同时发生。',土克水:'土能制水，让奔流有了边界。',水克火:'水能制火，让升腾有所节制。',火克金:'火能炼金，使坚凝发生改变。',金克木:'金能裁木，使生长有所修整。'};
const point=a=>({x:300+Math.cos(a)*204,y:286+Math.sin(a)*204});
function path(a,b,kind){
 if(kind==='生'){
  const angle=-Math.PI/2+a*Math.PI*2/5,start=point(angle+.28),end=point(angle+Math.PI*2/5-.28);
  return `M${start.x} ${start.y} A204 204 0 0 1 ${end.x} ${end.y}`;
 }
 const from=points[a],to=points[b],trim=55/Math.hypot(to.x-from.x,to.y-from.y);
 return `M${from.x+(to.x-from.x)*trim} ${from.y+(to.y-from.y)*trim} L${to.x-(to.x-from.x)*trim} ${to.y-(to.y-from.y)*trim}`;
}
const routes=[...generation.map(([a,b])=>({a,b,kind:'生'})),...restraint.map(([a,b])=>({a,b,kind:'克'}))].map((r,i)=>({...r,id:`${uid}-route-${i}`,path:path(r.a,r.b,r.kind),label:r.kind==='生'?point(-Math.PI/2+(r.a+.5)*Math.PI*2/5):{x:(points[r.a].x+points[r.b].x)/2,y:(points[r.a].y+points[r.b].y)/2}}));
const current=computed(()=>{
 const a=step.value,sheng=generation.find(([from])=>from===a)[1],ke=restraint.find(([from])=>from===a)[1];
 const shengTitle=elements[a].name+'生'+elements[sheng].name,keTitle=elements[a].name+'克'+elements[ke].name;
 return {a,sheng,ke,shengTitle,keTitle,description:descriptions[shengTitle]+descriptions[keTitle]};
});
const animating=computed(()=>visible.value&&running.value&&pageVisible.value);
function choose(i){step.value=i;running.value=false;}
function syncVisibility(){pageVisible.value=!document.hidden;}
function syncMotion(){if(motionPreference.matches)running.value=false;}
onMounted(()=>{
 motionPreference=matchMedia('(prefers-reduced-motion:reduce)');running.value=!motionPreference.matches;
 motionPreference.addEventListener('change',syncMotion);syncVisibility();document.addEventListener('visibilitychange',syncVisibility);
 observer=new IntersectionObserver(([e])=>visible.value=e.isIntersecting,{threshold:.1});observer.observe(root.value);
 timer=setInterval(()=>{if(animating.value)step.value=(step.value+1)%5;},4000);
});
onUnmounted(()=>{clearInterval(timer);observer?.disconnect();motionPreference?.removeEventListener('change',syncMotion);document.removeEventListener('visibilitychange',syncVisibility);});
</script>
<template><section ref="root" class="five-flow cosmos-section" aria-labelledby="five-flow-title">
 <ScrollCopy v-slot="{active}" class="cosmos-heading"><span class="origin-eyebrow">FIVE PHASES / 五行流转</span><h2 id="five-flow-title"><InkText text="生生不息，\n亦有制衡。" :active="active" :speed="95"/></h2><p>相生以流转，相克以成衡。</p></ScrollCopy>
 <div class="five-flow-art" :style="{'--flow-color':elements[current.a].color}">
  <div class="five-aurora" aria-hidden="true"></div>
  <svg viewBox="0 0 600 580" role="group" :aria-label="`五行相生相克动态图，当前${current.shengTitle}、${current.keTitle}`">
   <defs><filter :id="`${uid}-glow`"><feGaussianBlur stdDeviation="3"/></filter><radialGradient :id="`${uid}-heart`"><stop stop-color="#141b1c"/><stop offset="1" stop-color="#080e10"/></radialGradient><template v-for="r in routes" :key="r.id"><linearGradient :id="`${r.id}-gradient`" gradientUnits="userSpaceOnUse" :x1="points[r.a].x" :y1="points[r.a].y" :x2="points[r.b].x" :y2="points[r.b].y"><stop :stop-color="elements[r.a].color"/><stop offset="1" :stop-color="elements[r.b].color"/></linearGradient><marker :id="`${r.id}-arrow`" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L8 5L1 9" fill="none" :stroke="elements[r.b].color" stroke-width="1.4"/></marker></template></defs>
   <g aria-hidden="true">
   <circle cx="300" cy="286" r="249" class="phase-outer"/><circle cx="300" cy="286" r="148" class="phase-inner"/>
   <g v-for="r in routes" :key="r.id" :class="{'phase-active':step===r.a,'phase-restraint':r.kind==='克'}" class="phase-route">
    <path :id="r.id" :d="r.path" :stroke="`url(#${r.id}-gradient)`" :marker-end="`url(#${r.id}-arrow)`" fill="none"/>
    <path :d="r.path" :stroke="`url(#${r.id}-gradient)`" fill="none" class="phase-route-bloom" :filter="`url(#${uid}-glow)`"/>
    <g v-if="animating" :fill="elements[r.b].color" class="phase-traveller"><circle v-if="r.kind==='生'" r="3"/><path v-else d="M0-3.4L3.4 0L0 3.4L-3.4 0Z"/><animateMotion :dur="r.kind==='生'?'4s':'5.6s'" repeatCount="indefinite" :begin="`${r.a*-.8}s`"><mpath :href="`#${r.id}`"/></animateMotion></g>
    <text :x="r.label.x" :y="r.label.y" :fill="elements[r.a].color">{{r.kind}}</text>
   </g>
   <circle cx="300" cy="286" r="60" :fill="`url(#${uid}-heart)`" class="phase-heart"/>
   <g class="phase-center"><text x="300" y="282" text-anchor="middle">五 行</text><text x="300" y="308" text-anchor="middle" class="phase-center-sub">生 · 克 · 同 流</text></g>
   </g>
   <g v-for="(e,i) in elements" :key="e.name" :transform="`translate(${points[i].x},${points[i].y})`" :style="{color:e.color}" :class="{'phase-node-active':i===current.a,'phase-node-fed':i===current.sheng,'phase-node-balanced':i===current.ke}" class="phase-node" role="button" tabindex="0" :aria-label="`观察${e.name}的相生与相克`" :aria-pressed="i===current.a" @click="choose(i)" @keydown.enter.prevent="choose(i)" @keydown.space.prevent="choose(i)">
    <circle r="44" :fill="e.dim" fill-opacity=".48"/><circle r="44" fill="none" stroke="currentColor" class="phase-node-rim"/><circle r="52" fill="none" stroke="currentColor" class="phase-node-aura"/>
    <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(0,-7)">
     <path v-if="i===0" d="M0 23V-13 M0 7C-20 9-22-8-21-15C-7-15 0-6 0 7 M0-2C19 0 24-13 22-22C8-21 0-13 0-2"/>
     <path v-else-if="i===1" d="M0-24C5-8 21-7 18 9C16 23-7 28-17 14C-25 2-10-6-9-15C-5-10-5-4-7 1C4-2 5-14 0-24Z M0 7C8 13 6 21 0 23C-7 21-7 15 0 7Z"/>
     <path v-else-if="i===2" d="M-25 16L-9-13L4 6L11-5L26 17Z M-9-13L-5 4L-13 1 M-25 24H26"/>
     <path v-else-if="i===3" d="M-21-8L-11-22H11L21-8L0 22Z M-21-8H21 M-11-22L-7-8L0 22L7-8L11-22 M-7-8H7"/>
     <path v-else d="M0-24C-5-12-20 0-18 10C-16 28 17 28 18 9C19-1 6-13 0-24Z M-11 10C-10 16-6 19-1 19"/>
    </g><text text-anchor="middle" y="30" fill="currentColor">{{e.name}}</text>
   </g>
  </svg>
 </div>
 <div class="phase-controls"><div class="phase-legend" aria-label="外环相生，内线相克"><span><i></i>外环相生</span><span><i class="legend-restraint"></i>内线相克</span></div><button class="phase-pause" :aria-label="running?'暂停五行演示':'播放五行演示'" @click="running=!running"><Pause v-if="running" :size="14"/><Play v-else :size="14"/></button></div>
 <div class="phase-description"><div :style="{color:elements[current.a].color}"><span>{{current.shengTitle}}</span><i>亦</i><span>{{current.keTitle}}</span></div><p>{{current.description}}</p></div>
 <p class="phase-touch-hint">轻点五行，静观生克同流。</p>
 <p class="cosmos-footnote">传统五行关系的意象演示 · <a :href="cosmologySources.elements" target="_blank" rel="noopener noreferrer">参读《五行大义》卷二 ↗</a></p>
</section></template>
<style scoped>
.five-flow{padding-bottom:80px}
.five-flow-art{position:relative;width:min(620px,94vw);margin:-8px auto 0;isolation:isolate}
.five-flow-art svg{display:block;width:100%;overflow:visible;position:relative}
.five-aurora{position:absolute;inset:5%;z-index:-1;filter:blur(55px);opacity:.24;background:radial-gradient(at 50% 6%,#38c08f,transparent 33%),radial-gradient(at 94% 35%,#ff6849,transparent 36%),radial-gradient(at 80% 90%,#cb9633,transparent 32%),radial-gradient(at 16% 90%,#a6c2d7,transparent 31%),radial-gradient(at 5% 35%,#227be4,transparent 34%)}
.phase-outer,.phase-inner{stroke:#b9b2a018;fill:none;stroke-width:.7}.phase-inner{stroke-dasharray:1 12}
.phase-route>path{stroke-width:1.15;opacity:.43;transition:opacity .9s,stroke-width .9s}
.phase-route.phase-restraint>path:first-child{stroke-dasharray:3 6;stroke-width:1;opacity:.29}
.phase-route .phase-traveller{opacity:.42;filter:drop-shadow(0 0 4px var(--flow-color))}
.phase-route>text{text-anchor:middle;dominant-baseline:central;font:11px 'SimSun',serif;opacity:.58;paint-order:stroke;stroke:#080e10;stroke-width:8px;stroke-linejoin:round;pointer-events:none}
.phase-route.phase-active>path{opacity:.95;stroke-width:1.8}.phase-route.phase-restraint.phase-active>path:first-child{opacity:.85;stroke-width:1.4}
.phase-route .phase-route-bloom{opacity:0;stroke-width:6;stroke-dasharray:none}.phase-route.phase-active .phase-route-bloom{opacity:.28}
.phase-active>text,.phase-active .phase-traveller{opacity:1}.phase-heart{stroke:#a6b0a522;stroke-width:.7}
.phase-node{cursor:pointer;outline:none}.phase-node-rim{stroke-width:.8;opacity:.5;transition:opacity .8s,stroke-width .8s}
.phase-node-aura{stroke-width:.6;opacity:.1;transition:opacity .8s}.phase-node>text{font:15px 'SimSun',serif;letter-spacing:3px;pointer-events:none}
.phase-node-active .phase-node-aura{opacity:.7}.phase-node-active .phase-node-rim{opacity:1;stroke-width:1.3}
.phase-node-fed .phase-node-aura{opacity:.36}.phase-node-balanced .phase-node-aura{opacity:.36;stroke-dasharray:2 5}
.phase-node-active>g{filter:drop-shadow(0 0 7px currentColor)}.phase-node:focus-visible .phase-node-aura{opacity:1;stroke-width:2;stroke-dasharray:none}
.phase-center{pointer-events:none}.phase-center text{fill:#d6cdb7;font:21px 'SimSun',serif;letter-spacing:4px}
.phase-center .phase-center-sub{font:8px sans-serif;fill:#8e978f;letter-spacing:1.5px}
.phase-controls{display:flex;align-items:center;justify-content:center;gap:24px;margin:-3px 20px 0}
.phase-legend{display:flex;gap:22px;color:#909a92;font-size:10px;letter-spacing:1px}.phase-legend span{display:flex;align-items:center;gap:8px}
.phase-legend i{display:block;width:24px;height:0;border-top:1px solid #becbb1}.phase-legend .legend-restraint{border-top:1px dashed #9aaab8}
.phase-pause{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid #a7b19a2b;border-radius:50%;background:#10181666;color:#bdc7b3;cursor:pointer}
.phase-pause:hover,.phase-pause:focus-visible{border-color:#a7b19a99;outline:1px solid #a7b19a55;outline-offset:3px}
.phase-description{text-align:center;min-height:78px;margin:24px 20px 0}.phase-description>div{display:flex;align-items:center;justify-content:center;gap:18px}
.phase-description span{font:23px 'SimSun',serif;letter-spacing:4px;transition:color .8s}.phase-description i{font:12px 'SimSun',serif;font-style:normal;color:#7b887c}
.phase-description>p{max-width:500px;margin:12px auto 0;font-size:11px;letter-spacing:1px;color:#9c998f;line-height:2.2}
.phase-touch-hint{text-align:center;font-size:10px;letter-spacing:2px;color:#6e7b73;margin:10px 20px 0}
@media(max-width:760px){.five-flow-art{width:96vw;margin:0 auto}.five-aurora{filter:blur(30px)}.phase-controls{gap:18px}.phase-legend{gap:15px;font-size:9px}.phase-description{margin-top:20px;min-height:94px}.phase-description>div{gap:13px}.phase-description span{font-size:21px;letter-spacing:3px}.phase-description>p{font-size:10px;max-width:300px}.five-flow{padding-bottom:60px}}
</style>
