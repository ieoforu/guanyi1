<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, ArrowRight, RotateCcw } from 'lucide-vue-next';
import InkText from './InkText.vue';
import ScrollVerse from './ScrollVerse.vue';
import ScrollCopy from './ScrollCopy.vue';
import FiveElementsFlow from './FiveElementsFlow.vue';
import LaterHeavenBagua from './LaterHeavenBagua.vue';
import ZiweiHomePortal from './ZiweiHomePortal.vue';
import {QIMEN_CAST_ENABLED} from '../availability.js';
import { hexagrams } from '../engine';
import { scrollTo } from '../motion';
gsap.registerPlugin(ScrollTrigger);
const emit=defineEmits(['explore','qimen','ziwei','hex']);
const root=ref(null), canvas=ref(null), progress=ref(0), failure=ref(false), activeHex=ref(0), ready=ref(false), openingComplete=ref(false), flyingLabels=ref([]);
const chapters=[
 {name:'观天',at:0,title:'观天',line:'观天之道，\n执天之行，尽矣。',sub:'《阴符经》'},
 {name:'灵光',at:.175,title:'一阳复始。',line:'寂然之中，一点初生。',sub:'灵光跃落，天地有了第一息。'},
 {name:'两仪',at:.31,title:'一阴，一阳。',line:'相逐而行，相生而动。',sub:'两点微光，在无形之中寻得彼此。'},
 {name:'太极',at:.465,title:'合而为一。',line:'阴阳相抱，是为太极。',sub:'动中有静，静中有动。'},
 {name:'四象',at:.585,title:'两仪生四象。',line:'散而复聚，随心而游。',sub:'四象游离，被太极吸引，在旋转中一分为二。'},
 {name:'八卦',at:.715,title:'四象生八卦。',line:'天地雷风，水火山泽。',sub:'八象周流，徐徐分化，六十四种变化初生。'},
 {name:'六十四卦',at:.855,title:'八卦相重。',line:'六十四种变化，由此展开。',sub:'在同一个圆中，看见万象的不同。'},
 {name:'万象',at:.955,title:'万象，\n与你相遇。',line:'由远及近，变化不居。',sub:'每一种处境，都值得重新观看。'}
];
const chapterIndex=computed(()=>progress.value<.105?0:progress.value<.225?1:progress.value<.432?2:progress.value<.52?3:progress.value<.658?4:progress.value<.775?5:progress.value<.89?6:7);
const chapter=computed(()=>chapters[chapterIndex.value]);
const currentHex=computed(()=>hexagrams[activeHex.value]);
let scene,trigger,raf=0,dead=false,visible=true,previous=0,elapsed=0,observer;
const pointer={x:0,y:0};
function jump(i){const el=root.value;scrollTo(el.offsetTop+(el.offsetHeight-innerHeight)*chapters[i].at,{duration:1.8});}
function keyScene(e){let i;if(/^[1-8]$/.test(e.key))i=Number(e.key)-1;else if(e.key==='ArrowRight')i=Math.min(7,chapterIndex.value+1);else if(e.key==='ArrowLeft')i=Math.max(0,chapterIndex.value-1);else return;e.preventDefault();jump(i);}
function move(e){pointer.x=e.clientX/innerWidth*2-1;pointer.y=e.clientY/innerHeight*2-1;const hit=scene?.pick(e.clientX,e.clientY)??-1;if(hit>=0){activeHex.value=hit;scene.select(hit);}}
function selectHex(){scene?.select(activeHex.value);}
function clickCanvas(e){const hit=scene?.pick(e.clientX,e.clientY)??-1;if(hit>=0){activeHex.value=hit;scene.select(hit);}}
function resize(){scene?.resize();ScrollTrigger.refresh();}
function fail(){failure.value=true;}
onMounted(async()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 trigger=ScrollTrigger.create({trigger:root.value,start:'top top',end:'bottom bottom',onUpdate:self=>{progress.value=self.progress;}});
 observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;},{threshold:0});observer.observe(root.value);
 window.addEventListener('resize',resize);canvas.value.addEventListener('genesis-failure',fail);
 try {const {createGenesisScene}=await import('../three/genesisSceneV2');if(dead)return;scene=createGenesisScene(canvas.value,hexagrams,reduced);ready.value=true;}
 catch(error){console.error('三维场景初始化失败',error);failure.value=true;}
 let labelFrame=0;const frame=now=>{if(dead)return;const delta=previous?Math.min(100,now-previous):16;previous=now;if(visible&&!document.hidden){elapsed+=delta/1000;scene?.draw(progress.value,elapsed,pointer,delta);if(++labelFrame%4===0)flyingLabels.value=scene?.labels()||[];}raf=requestAnimationFrame(frame);};raf=requestAnimationFrame(frame);
});
onUnmounted(()=>{dead=true;cancelAnimationFrame(raf);trigger?.kill();observer?.disconnect();window.removeEventListener('resize',resize);canvas.value?.removeEventListener('genesis-failure',fail);scene?.dispose();});
</script>

<template>
 <div class="origin-page origin-v2" data-page-shell>
  <section ref="root" class="origin-scroll" aria-label="太极生万象，滚动探索">
   <div class="origin-stage" :class="{'is-prologue':chapterIndex===0}" @pointermove="move">
    <canvas ref="canvas" class="origin-canvas" @click="clickCanvas" @keydown="keyScene" tabindex="0" aria-label="实时三维阴阳演化场景；可用左右方向键切换阶段，数字1至8直达相应阶段"></canvas>
    <div v-if="failure" class="origin-render-note" role="status">此设备暂不能显示三维画面，仍可向下阅读或进入易经。</div>
    <div class="origin-vignette" aria-hidden="true"></div>
    <div v-if="chapterIndex>0" class="origin-edition">天地有序 · 万物有时</div>
    <Transition name="origin-copy" mode="out-in">
     <div :key="chapterIndex" class="origin-copy" :class="{'origin-prologue':chapterIndex===0,'origin-final':chapterIndex===6,'origin-scatter-copy':chapterIndex===7}">
      <p v-if="chapterIndex>0" class="origin-eyebrow">0{{ chapterIndex }} / {{ chapter.name }}</p>
      <h1 v-if="chapterIndex===0"><InkText :text="chapter.line" :speed="165" :delay="650" @complete="openingComplete=true" /></h1><h2 v-else>{{ chapter.title }}</h2>
      <div v-if="chapterIndex>0" class="origin-line"><InkText :text="chapter.line" :speed="85" /></div>
      <p class="origin-sub">{{ chapter.sub }}</p>
      <button v-if="chapterIndex===0" class="origin-explore" :class="{'is-awaiting':!openingComplete}" @click="jump(1)">一阳复始 <span><ArrowDown :size="15" /></span></button>
      <button v-if="chapterIndex>=6" class="origin-link" @click="emit('explore')">走进六十四卦 <ArrowUpRight :size="17" /></button>
     </div>
    </Transition>
    <span v-for="label in flyingLabels" :key="label.i" class="flying-gua-name" :style="{left:label.x+'px',top:label.y+'px'}">{{ label.name }}</span>
    <div v-if="chapterIndex===6 && progress>.80" class="origin-hex-picker">
     <span class="origin-eyebrow">文王卦序 · 环形陈列</span>
     <div><select v-model="activeHex" @change="selectHex" aria-label="选择圆盘上的卦"><option v-for="(h,i) in hexagrams" :key="h.number" :value="i">{{ String(h.number).padStart(2,'0') }} · {{ h.fullName }}</option></select><button @click="emit('hex',currentHex)" aria-label="阅读所选卦"><ArrowUpRight :size="20" /></button></div>
    </div>
    <div class="origin-bottom" :class="{'is-awaiting':chapterIndex===0&&!openingComplete}">
     <span class="origin-scroll-hint"><span class="origin-mouse"></span>{{ chapterIndex===0?'向下滚动，万象渐生':'继续下滑，观其变化' }}</span>
     <span class="origin-count">0{{ chapterIndex+1 }} <i>/</i> 08</span>
    </div>
    <div class="origin-progress" :style="{transform:`scaleX(${progress})`}"></div>
   </div>
  </section>
  <section class="origin-scriptures" aria-label="静观经典">
   <div class="scripture-intro"><span class="origin-eyebrow">THE BOOK OF CHANGES</span><p>由万象，重读《周易》。</p></div>
   <ScrollVerse kind="dawn" index="复 · 一阳来复" text="复，其见天地之心乎？" source="《周易》 · 复卦 · 彖传"/>
   <ScrollVerse kind="heaven" index="乾 · 天道运行" text="天行健，\n君子以自强不息。" source="《周易》 · 乾卦 · 大象传"/>
   <ScrollVerse kind="earth" index="坤 · 大地承载" text="地势坤，\n君子以厚德载物。" source="《周易》 · 坤卦 · 大象传"/>
  </section>
  <FiveElementsFlow/>
  <LaterHeavenBagua/>
  <section class="origin-qimen" aria-labelledby="qimen-home-title">
   <div class="qimen-art" aria-hidden="true"><div class="qimen-orbit orbit-one"></div><div class="qimen-orbit orbit-two"></div><div class="qimen-grid"><span v-for="v in ['巽','离','坤','震','中','兑','艮','坎','乾']" :key="v">{{ v }}</span></div><span class="qimen-axis axis-top">天</span><span class="qimen-axis axis-bottom">地</span></div>
   <ScrollCopy v-slot="{active}" class="qimen-home-copy"><span class="origin-eyebrow">BEYOND THE VISIBLE / 奇门遁甲</span><h2 id="qimen-home-title"><InkText text="观天地之变，\n察进退之机。" :active="active"/></h2><p>以九宫为地，以时间为序。<br>在天、地、人、神的交织中，认识另一种观察世界的方式。</p><button class="origin-explore" @click="emit('qimen')">探索奇门遁甲 <span><ArrowUpRight :size="16" /></span></button></ScrollCopy>
  </section>
  <section class="origin-question"><ScrollCopy v-slot="{active}"><span class="origin-eyebrow">从观天地，到观自己</span><h2><InkText text="此刻，你想问什么？" :active="active" /></h2><div class="origin-question-actions"><button class="origin-gold-button" @click="emit('qimen')">{{QIMEN_CAST_ENABLED?'奇门起局':'奇门研习'}} <ArrowUpRight :size="17" /></button><button class="origin-link" @click="emit('explore')">先读一卦 <ArrowRight :size="16" /></button></div><button class="origin-replay" @click="jump(0)"><RotateCcw :size="13" /> 再观一次天地初生</button></ScrollCopy></section>
  <ZiweiHomePortal @enter="emit('ziwei')"/>
 </div>
</template>
