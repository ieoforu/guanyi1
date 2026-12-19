<script setup>
import {ref,onMounted,onUnmounted} from 'vue';
import {scroll} from 'motion';
import {ArrowUpRight,ArrowDown} from 'lucide-vue-next';
import DaoObject from './DaoObject.vue';
import {scrollTo,reduced} from '../motion';
const emit=defineEmits(['library','still','cast']);const root=ref(null),stage=ref(null),pinned=ref(false),chapter=ref(0),reduce=ref(false);let stop,media;
const clamp=v=>Math.max(0,Math.min(1,v));const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
function setup(){stop?.();reduce.value=reduced();pinned.value=false;if(reduce.value)return;stop=scroll(p=>{const el=stage.value;if(!el)return;const middle=smooth(.18,.43,p),end=smooth(.58,.83,p);chapter.value=p<.3?0:p<.68?1:2;el.style.setProperty('--first',1-smooth(.08,.25,p));el.style.setProperty('--second',smooth(.25,.4,p)*(1-smooth(.56,.68,p)));el.style.setProperty('--third',smooth(.69,.84,p));el.style.setProperty('--night',end);el.style.setProperty('--object-x',(-55*middle+36*end)+'%');el.style.setProperty('--object-scale',1-middle*.12+end*.4);el.style.setProperty('--object-rotate',(-24+middle*34+end*105)+'deg');el.style.setProperty('--object-tilt',(30-middle*30+end*20)+'deg');el.style.setProperty('--object-opacity',1-end*.89);el.style.setProperty('--progress',p)}, {target:root.value,offset:['start start','end end']})}
function bounds(){const el=root.value;if(!el)return;const r=el.getBoundingClientRect();pinned.value=!reduce.value&&r.top<=0&&r.bottom>0;stage.value?.style.setProperty('--release-y',Math.min(0,r.bottom-innerHeight)+'px')}
onMounted(()=>{window.addEventListener('scroll',bounds,{passive:true});window.addEventListener('resize',bounds,{passive:true});media=matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener('change',setup);setup();bounds()});onUnmounted(()=>{window.removeEventListener('scroll',bounds);window.removeEventListener('resize',bounds);stop?.();media?.removeEventListener('change',setup)});
function jump(i){scrollTo(root.value.offsetTop+[0,.47,.9][i]*(root.value.offsetHeight-innerHeight))}
</script>
<template>
 <section ref="root" class="dao-journey" aria-label="众妙之门，滚动叙事"><div class="dao-stage"><Teleport to="body" :disabled="!pinned"><div ref="stage" class="dao-stage-content" :class="{'stage-is-pinned':pinned}"><div class="night-wash"></div><div class="ambient-orbit"></div><div class="object-scene"><div class="object-shadow"></div><DaoObject id="hero"/></div>
  <div class="journey-scene scene-first" :inert="!reduce&&chapter!==0" :aria-hidden="!reduce&&chapter!==0"><div class="eyebrow">观易 · 一座随身的数字道观</div><h1>玄之又玄。<br><span>众妙之门。</span></h1><p>从阴阳的流转，回到内心的澄明。<br>在这里，静读经典，观照变化。</p><div class="flex flex-wrap items-center gap-5 mt-8"><button class="pill" @click="emit('library')">入门，观易 <ArrowUpRight :size="15"/></button><button class="text-link" @click="emit('still')">读一段清静经 <ArrowUpRight :size="14"/></button></div><span class="hero-seal">清靜</span></div>
  <div class="journey-scene scene-second" :inert="!reduce&&chapter!==1" :aria-hidden="!reduce&&chapter!==1"><div class="eyebrow">01 / 观其象</div><h2>一阴一阳。<br><span>万象有序。</span></h2><p>天、泽、火、雷，风、水、山、地。<br>八种自然之象，交织出六十四种处境。</p><button class="text-link mt-7" @click="emit('library')">看见变化的语言 <ArrowUpRight :size="15"/></button></div>
  <div class="journey-scene scene-third" :inert="!reduce&&chapter!==2" :aria-hidden="!reduce&&chapter!==2"><div class="eyebrow">02 / 澄其心</div><h2>常应常静。<br><span>常清静矣。</span></h2><p>让纷繁留在身外，让注意回到此刻。<br>一念澄明，自有天地。</p><button class="pill light" @click="emit('still')">进入清静之境 <ArrowUpRight :size="15"/></button><small>《太上老君说常清静经》</small></div>
  <div class="journey-baseline"><span><ArrowDown :size="12"/> 向下，渐入佳境</span><div class="chapter-switch"><button v-for="(name,i) in ['入门','观象','清静']" :key="name" :class="{active:chapter===i}" @click="jump(i)" :aria-label="'滚动至'+name"><i></i>{{name}}</button></div><span>一 / 阴阳之间</span></div>
 </div></Teleport></div></section>
</template>





