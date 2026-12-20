<script setup>
import {ref, computed, onMounted, onBeforeUnmount} from 'vue';
import {ArrowDown} from 'lucide-vue-next';
import TaijiDial from './TaijiDial.vue';
import InkText from './InkText.vue';
import {hexagrams,trigrams} from '../engine';
import {chapters, cycleSeconds, sampleJourney,verses} from '../three/genesisTimeline.js';

const opening=ref(null), stage=ref(null), more=ref(null), canvas=ref(null);
const dial=ref(null), paused=ref(false), turning=ref(false);
const openingComplete=ref(false), index=ref(0);
const chapter=computed(()=>chapters[index.value]);
const sign=ref(-1);
const trigram=computed(()=>trigrams[sign.value]);
let scene, observer, sizeObserver, media, frame=0, previous=null, seconds=0;
let visible=false, dead=false;

function scrollToPanel(panel) {
  panel.scrollIntoView({block:'start',behavior:media.matches?'instant':'smooth'});
  panel.focus({preventScroll:true});
}
function replay(){
  seconds=0;
  paused.value=media.matches;
  render();
  syncPlayback();
  opening.value.scrollIntoView({block:'start',behavior:'instant'});
  opening.value.focus({preventScroll:true});
}

// Only page through the opening and the film. Once past the film, let the
// browser scroll the whole collection naturally, including through tall panels.
function adjacent(panel,down){
  if(panel===opening.value)return down?stage.value:null;
  if(panel===stage.value)return down?more.value:opening.value;
  if(panel===more.value&&!down&&more.value.getBoundingClientRect().top>=-1)return stage.value;
  return null;
}
function panelAt(target){
  return target.closest('.journey-opening,.journey-stage,.journey-more');
}
let wheelDistance=0, lastWheel=0, wheelTarget=null;
function wheelPanel(e) {
  if(e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaY)<=Math.abs(e.deltaX)) return;
  const now=performance.now();
  if(now-lastWheel>180 || wheelDistance*e.deltaY<0){
    wheelDistance=0;
    wheelTarget=null;
  }
  lastWheel=now;
  if(wheelTarget){
    // Absorb trackpad momentum between panels, but allow free scrolling below.
    if(wheelTarget!==more.value || more.value.getBoundingClientRect().top>1){
      e.preventDefault();
      return;
    }
    wheelDistance=0;
    wheelTarget=null;
  }
  const target=adjacent(panelAt(e.target),e.deltaY>0);
  if(!target)return;
  e.preventDefault();
  wheelDistance+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  if(Math.abs(wheelDistance)<32)return;
  wheelTarget=target;
  scrollToPanel(target);
}
// Select the destination at touch start, before native panning moves a panel.
let touchStart=null;
function startSwipe(e) {
  const panel=panelAt(e.target);
  touchStart=e.touches.length===1 ? {
    point:e.touches[0], down:adjacent(panel,true), up:adjacent(panel,false),
  } : null;
}
function endSwipe(e) {
  if(!touchStart || e.touches.length || window.visualViewport?.scale>1) return;
  const {point,down,up}=touchStart;
  touchStart=null;
  const end=e.changedTouches[0];
  const dy=point.clientY-end.clientY;
  const dx=point.clientX-end.clientX;
  const target=dy>0?down:up;
  if(!target || Math.abs(dy)<48 || Math.abs(dx)>=Math.abs(dy)) return;
  requestAnimationFrame(()=>{
    if(!dead) scrollToPanel(target);
  });
}
function render() {
  const sample=sampleJourney(seconds);
  index.value=sample.index;
  sign.value=sample.sign;
  dial.value?.showTime(seconds);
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
  if(!dead && visible && scene && !paused.value && !turning.value && !document.hidden) frame=requestAnimationFrame(tick);
}
function resize() {
  scene?.resize();
  render();
}
function motionChange() {
  paused.value=media.matches;
  syncPlayback();
}
function toggle(){
  paused.value=!paused.value;
  syncPlayback();
}
function hold(active){
  turning.value=active;
  syncPlayback();
}
function turn(delta){
  seconds=(seconds+delta+cycleSeconds)%cycleSeconds;
  render();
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
    <section ref="stage" class="journey-stage" tabindex="-1" aria-label="太极生万象">
      <div class="journey-story">
        <div class="journey-heading">
          <Transition name="chapter" :css="!turning">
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
      </div>
      <TaijiDial ref="dial" :paused="paused" @toggle="toggle" @hold="hold" @turn="turn" />
    </section>
    <div ref="more" class="journey-more" tabindex="-1">
      <slot :replay="replay" />
    </div>
  </div>
</template>

<style src="./originJourney.css"></style>
