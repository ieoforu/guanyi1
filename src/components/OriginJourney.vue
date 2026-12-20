<script setup>
import {ref, computed, onMounted, onBeforeUnmount} from 'vue';
import {ArrowDown, ArrowUpRight, ArrowUp, Pause, Play, SlidersHorizontal} from 'lucide-vue-next';
import InkText from './InkText.vue';
import {hexagrams,trigrams} from '../engine';
import {chapters, cycleSeconds, sampleJourney,verses} from '../three/genesisTimeline.js';

const emit=defineEmits(['explore','library','hex']);
const opening=ref(null), stage=ref(null), canvas=ref(null), track=ref(null);
const openingComplete=ref(false), paused=ref(false), activeHex=ref(0), index=ref(0);
const chapter=computed(()=>chapters[index.value]);
const sign=ref(-1), shown=ref(false);
const trigram=computed(()=>trigrams[sign.value]);
const controls=computed(()=>paused.value||shown.value);
let hideTimer;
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
function render() {
  const sample=sampleJourney(seconds);
  index.value=sample.index;
  sign.value=sample.sign;
  track.value.style.transform='scaleX('+sample.t/cycleSeconds+')';
  scene?.draw(sample);
}
function tick(now) {
  const delta=previous===null?0:now-previous;
  if(previous===null||delta>=1000/60-1){
    previous=now;
    seconds=(seconds+delta/1000)%cycleSeconds;
    render();
  }
  frame=requestAnimationFrame(tick);
}
function syncPlayback() {
  cancelAnimationFrame(frame);
  previous=null;
  if(!dead && visible && scene && !paused.value && !document.hidden) frame=requestAnimationFrame(tick);
}
function reveal(){
  clearTimeout(hideTimer);
  shown.value=true;
  hideTimer=setTimeout(()=>{shown.value=false;},3600);
}
function setPaused(value) {
  paused.value=value;
  if(!value)scene?.select(-1);
  reveal();
  syncPlayback();
}
function seek(i,part=0) {
  seconds=chapters[i].seek+(i===3?4*part:0);
  previous=null;
  scene?.select(-1);
  render();
  reveal();
}
function keyScene(e) {
  if(e.altKey || e.metaKey || e.ctrlKey || e.target.closest('select,button')) return;
  if(/^[1-8]$/.test(e.key)) seek(Number(e.key)-1);
  else if(e.key==='ArrowRight') seek((index.value+1)%chapters.length);
  else if(e.key==='ArrowLeft') seek((index.value+chapters.length-1)%chapters.length);
  else if(e.key===' ' || e.key==='Enter') setPaused(!paused.value);
  else if(e.key==='Escape') shown.value=false;
  else return;
  e.preventDefault();
}
function selectHex() {
  setPaused(true);
  if(seconds<54.8||seconds>=64)seconds=54.8;
  scene?.select(activeHex.value);
  render();
}
function clickCanvas(e) {
  const hit=scene?.pick(e.clientX,e.clientY)??-1;
  if(hit>=0){
    activeHex.value=hit;
    selectHex();
  }else if(paused.value||shown.value)setPaused(!paused.value);
  else reveal();
}
function resize() {
  scene?.resize();
  render();
}
function motionChange() {
  if(media.matches){
    paused.value=true;
    seek(4);
    syncPlayback();
  }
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
  const {createInkScene}=await import('../three/genesisInk.js');
  if(dead)return;
  scene=createInkScene(canvas.value,hexagrams,trigrams);
  render();
  syncPlayback();
});
onBeforeUnmount(()=>{
  dead=true;
  cancelAnimationFrame(frame);
  clearTimeout(hideTimer);
  observer?.disconnect();
  sizeObserver?.disconnect();
  media?.removeEventListener('change',motionChange);
  document.removeEventListener('visibilitychange',syncPlayback);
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
    <section ref="stage" class="journey-stage" tabindex="-1" aria-label="太极生万象" @keydown="keyScene" :class="{'has-controls':controls}">
      <div class="journey-story" @click="clickCanvas">
        <div class="journey-heading">
          <Transition name="chapter">
            <div :key="index+'-'+sign">
              <p class="origin-eyebrow">0{{index+1}}　/　{{trigram?'先天八卦':chapter.name}}</p>
              <h2>{{trigram?trigram.name+'为'+trigram.image:chapter.title}}</h2>
              <p class="journey-line">{{trigram?verses[sign]:chapter.line}}</p>
            </div>
          </Transition>
        </div>
        <div class="journey-art">
          <canvas ref="canvas" aria-hidden="true"></canvas>
        </div>
        <div class="journey-actions" @click.stop @pointerdown="reveal">
          <template v-if="index>=4&&index<=6">
            <select v-model.number="activeHex" aria-label="选择圆盘上的卦" @pointerdown="selectHex" @focus="selectHex" @change="selectHex">
              <option v-for="(h,i) in hexagrams" :key="h.number" :value="i">{{String(h.number).padStart(2,'0')}} · {{h.fullName}}</option>
            </select>
            <button class="origin-link" @click="emit('hex',hexagrams[activeHex])">读卦 <ArrowUpRight :size="16" /></button>
          </template>
          <div v-else-if="trigram" class="signs">
            <button v-for="(item,i) in trigrams" :key="item.name" :aria-label="'跳到'+item.name+'为'+item.image"
              :aria-current="i===sign?'step':undefined" @click="seek(3,i)">{{item.name}}</button>
          </div>
          <button v-else-if="index===7" class="origin-link" @click="emit('library')">走进六十四卦 <ArrowUpRight :size="16" /></button>
          <button v-else class="origin-link" @click="emit('explore')">探索经典与五行 <ArrowUpRight :size="16" /></button>
        </div>
      </div>
      <button class="journey-reveal" v-if="!controls" @click="reveal" aria-label="显示播放控制">
        <SlidersHorizontal :size="16"/><span>播放控制</span>
      </button>
      <div class="journey-player" role="group" aria-label="演化播放控制" @pointermove="reveal" @focusin="reveal">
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
