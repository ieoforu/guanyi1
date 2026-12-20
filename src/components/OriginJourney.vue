<script setup>
import {ref, computed, onMounted, onBeforeUnmount} from 'vue';
import {ArrowDown, ArrowUpRight, ArrowUp, Pause, Play} from 'lucide-vue-next';
import InkText from './InkText.vue';
import {hexagrams} from '../engine';
import {chapters, cycleSeconds, sampleJourney} from '../three/genesisTimeline.js';

const emit=defineEmits(['explore','library','hex']);
const opening=ref(null), stage=ref(null), canvas=ref(null), fallback=ref(null), track=ref(null);
const openingComplete=ref(false), paused=ref(false), activeHex=ref(0), index=ref(0);
const chapter=computed(()=>chapters[index.value]);
const flat=ref(false), flyingLabels=ref([]);
const pointer={x:0,y:0};
let scene, observer, sizeObserver, media, frame=0, previous=null, seconds=0;
let visible=false, dead=false;

function scrollToPanel(panel) {
  panel.scrollIntoView({block:'start',behavior:media.matches?'instant':'smooth'});
  panel.focus({preventScroll:true});
}
// A short mouse-wheel step can otherwise snap straight back to the same panel.
let wheelDistance=0, lastWheel=0, wheelTarget=null;
function wheelPanel(e) {
  if(e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaY)<=Math.abs(e.deltaX) || e.target.closest('select')) return;
  const now=performance.now();
  if(now-lastWheel>180) wheelTarget=null;
  if(now-lastWheel>180 || wheelDistance*e.deltaY<0) wheelDistance=0;
  lastWheel=now;
  wheelDistance+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  e.preventDefault();
  if(Math.abs(wheelDistance)<32) return;
  const target=wheelDistance>0?stage.value:opening.value;
  wheelDistance=0;
  if(wheelTarget!==target && Math.abs(target.getBoundingClientRect().top)>1) scrollToPanel(target);
  wheelTarget=target;
}
// Slow swipes can end before the native halfway threshold. Keep native panning
// and pinch zoom, then finish a deliberate vertical swipe on the next frame.
let touchStart=null;
function startSwipe(e) {
  touchStart=e.touches.length===1 && !e.target.closest('select') ? e.touches[0] : null;
}
function endSwipe(e) {
  if(!touchStart || e.touches.length || window.visualViewport?.scale>1) return;
  const end=e.changedTouches[0];
  const dy=touchStart.clientY-end.clientY;
  const dx=touchStart.clientX-end.clientX;
  touchStart=null;
  if(Math.abs(dy)<48 || Math.abs(dx)>=Math.abs(dy)) return;
  requestAnimationFrame(()=>{
    if(!dead) scrollToPanel(dy>0?stage.value:opening.value);
  });
}
function render(delta=0) {
  const sample=sampleJourney(seconds);
  index.value=sample.index;
  track.value.style.transform='scaleX('+(seconds%cycleSeconds)/cycleSeconds+')';
  scene?.draw(sample.progress,seconds,pointer,delta);
  if(sample.progress>.90 && sample.progress<.965) flyingLabels.value=scene?.labels()||[];
  else if(flyingLabels.value.length) flyingLabels.value=[];
}
function tick(now) {
  // Suspended tabs and offscreen panels never consume the next chapter.
  const delta=previous===null?0:now-previous;
  previous=now;
  seconds+=delta/1000;
  render(delta);
  frame=requestAnimationFrame(tick);
}
function syncPlayback() {
  cancelAnimationFrame(frame);
  previous=null;
  if(!dead && visible && scene && !paused.value && !document.hidden) frame=requestAnimationFrame(tick);
}
function setPaused(value) {
  paused.value=value;
  syncPlayback();
}
function seek(i) {
  seconds=chapters[i].seek;
  previous=null;
  render();
}
function keyScene(e) {
  if(e.altKey || e.metaKey || e.ctrlKey || e.target.closest('select,button')) return;
  if(e.key==='1') scrollToPanel(opening.value);
  else if(/^[2-8]$/.test(e.key)) seek(Number(e.key)-2);
  else if(e.key==='ArrowRight') seek((index.value+1)%chapters.length);
  else if(e.key==='ArrowLeft') seek((index.value+chapters.length-1)%chapters.length);
  else if(e.key===' ' || e.key==='Enter') setPaused(!paused.value);
  else return;
  e.preventDefault();
}
function move(e) {
  if(paused.value || media.matches || e.pointerType==='touch') return;
  const bounds=e.currentTarget.getBoundingClientRect();
  pointer.x=(e.clientX-bounds.left)/bounds.width*2-1;
  pointer.y=(e.clientY-bounds.top)/bounds.height*2-1;
  if(index.value!==5) return;
  const hit=scene?.pick(e.clientX,e.clientY)??-1;
  if(hit>=0) {activeHex.value=hit;scene.select(hit);}
}
function selectHex() {
  setPaused(true);
  scene?.select(activeHex.value);
  seek(5);
}
function clickCanvas(e) {
  const hit=scene?.pick(e.clientX,e.clientY)??-1;
  if(hit<0) return setPaused(!paused.value);
  activeHex.value=hit;
  selectHex();
}
function resize() {
  scene?.resize();
  render();
}
function motionChange() {
  if(media.matches) setPaused(true);
}
async function useFallback() {
  if(dead || flat.value) return;
  flat.value=true;
  scene?.dispose();
  scene=null;
  syncPlayback();
  const {createInkScene}=await import('../three/genesisInk.js');
  if(dead) return;
  scene=createInkScene(fallback.value,hexagrams);
  resize();
  syncPlayback();
}
onMounted(async()=>{
  media=matchMedia('(prefers-reduced-motion: reduce)');
  motionChange();
  media.addEventListener('change',motionChange);
  document.addEventListener('visibilitychange',syncPlayback);
  observer=new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.55;
    syncPlayback();
  },{threshold:[0,.55]});
  observer.observe(stage.value);
  sizeObserver=new ResizeObserver(resize);
  sizeObserver.observe(canvas.value.parentElement);
  canvas.value.addEventListener('genesis-failure',useFallback);
  try {
    const {createGenesisScene}=await import('../three/genesisSceneV2');
    if(dead) return;
    scene=createGenesisScene(canvas.value,hexagrams,media.matches);
    render();
    syncPlayback();
  } catch {
    await useFallback();
  }
});
onBeforeUnmount(()=>{
  dead=true;
  cancelAnimationFrame(frame);
  observer?.disconnect();
  sizeObserver?.disconnect();
  media?.removeEventListener('change',motionChange);
  document.removeEventListener('visibilitychange',syncPlayback);
  canvas.value?.removeEventListener('genesis-failure',useFallback);
  scene?.dispose();
});
</script>

<template>
  <div class="origin-page origin-v2 journey" data-page-shell @wheel="wheelPanel"
    @touchstart.passive="startSwipe" @touchend.passive="endSwipe">
    <section class="journey-opening" ref="opening" tabindex="-1" aria-label="观天">
      <div class="origin-copy origin-prologue">
        <h1><InkText text="观天之道，\n执天之行，尽矣。" :speed="165" :delay="650" @complete="openingComplete=true" /></h1>
        <p class="origin-sub">《阴符经》</p>
        <button class="origin-explore" :class="{'is-awaiting':!openingComplete}" @click="scrollToPanel(stage)">
          一阳复始 <span><ArrowDown :size="16" /></span>
        </button>
      </div>
    </section>
    <section ref="stage" class="journey-stage" tabindex="-1" aria-label="太极生万象" @keydown="keyScene">
      <div class="journey-story">
        <div class="journey-heading">
          <Transition name="chapter">
            <div :key="index">
              <p class="origin-eyebrow">0{{index+1}}　/　{{chapter.name}}</p>
              <h2>{{chapter.title}}</h2>
              <p class="journey-line">{{chapter.line}}</p>
            </div>
          </Transition>
        </div>
        <div class="journey-art" @pointermove="move" @click="clickCanvas">
          <canvas ref="canvas" v-show="!flat" aria-hidden="true"></canvas>
          <canvas ref="fallback" v-show="flat" aria-hidden="true"></canvas>
          <span v-for="label in flyingLabels" :key="label.i" class="flying-gua-name"
            :style="{left:label.x+'px',top:label.y+'px'}">{{ label.name }}</span>
        </div>
        <div class="journey-actions">
          <template v-if="index===5">
            <select v-model.number="activeHex" aria-label="选择圆盘上的卦" @pointerdown="selectHex" @focus="selectHex" @change="selectHex">
              <option v-for="(h,i) in hexagrams" :key="h.number" :value="i">{{String(h.number).padStart(2,'0')}} · {{h.fullName}}</option>
            </select>
            <button class="origin-link" @click="emit('hex',hexagrams[activeHex])">读卦 <ArrowUpRight :size="16" /></button>
          </template>
          <button v-else-if="index===6" class="origin-link" @click="emit('library')">走进六十四卦 <ArrowUpRight :size="16" /></button>
          <button v-else class="origin-link" @click="emit('explore')">探索经典与五行 <ArrowUpRight :size="16" /></button>
        </div>
      </div>
      <div class="journey-player" role="group" aria-label="演化播放控制">
        <button class="journey-toggle" @click="setPaused(!paused)" :aria-label="paused?'继续播放':'暂停播放'">
          <Play v-if="paused" :size="17" fill="currentColor" /><Pause v-else :size="16" fill="currentColor"/>
        </button>
        <div class="journey-chapters">
          <div class="journey-track"><i ref="track"></i></div>
          <button v-for="(part,i) in chapters" :key="part.name" :aria-current="index===i?'step':undefined"
            :aria-label="'跳到'+part.name" @click="seek(i)">{{part.name}}</button>
        </div>
        <button class="journey-back" aria-label="返回首屏" @click="scrollToPanel(opening)"><ArrowUp :size="17"/></button>
      </div>
    </section>
  </div>
</template>

<style src="./originJourney.css"></style>
