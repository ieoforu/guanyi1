<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue';
import {createOpening} from '../three/celestialOpening.js';

defineEmits(['enter']);
const canvas=ref(null);
let scene, resizeObserver, visibilityObserver, motion, visible=false;
let frame=0, time=0, last=null;

function tick(now){
  if(last===null||now-last>=32){
    if(last!==null)time+=(now-last)/1000;
    last=now;
    scene.draw(time);
  }
  frame=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(frame);
  last=null;
  if(visible&&!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick);
}
function resize(){
  scene.resize();
  scene.draw(time);
}
onMounted(()=>{
  motion=matchMedia('(prefers-reduced-motion: reduce)');
  scene=createOpening(canvas.value);
  resize();
  resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(canvas.value);
  visibilityObserver=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  });
  visibilityObserver.observe(canvas.value);
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
});
onBeforeUnmount(()=>{
  cancelAnimationFrame(frame);
  visibilityObserver.disconnect();
  resizeObserver.disconnect();
  motion.removeEventListener('change',sync);
  document.removeEventListener('visibilitychange',sync);
});
</script>

<template>
  <div class="sky">
    <div class="panorama" aria-hidden="true"></div>
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <div class="word gold">GUANYI</div>
    <h1><span class="gold">观易</span><i aria-hidden="true">易</i></h1>
    <div class="arts">紫微斗数　·　奇门　·　六爻</div>
    <div class="motto"><span class="gold">观天察地</span></div>
    <p class="line">知变 · 明理 · 观己</p>
    <button type="button" class="sky-enter" @click="$emit('enter')">
      <svg viewBox="0 0 520 102" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="horizon-gold">
            <stop stop-color="#854720"/><stop offset=".19" stop-color="#f2ab48"/>
            <stop offset=".5" stop-color="#ffebaa"/><stop offset=".81" stop-color="#f2ac49"/><stop offset="1" stop-color="#854720"/>
          </linearGradient>
          <linearGradient id="inlay-fade">
            <stop stop-color="white"/><stop offset=".1" stop-color="white"/>
            <stop offset=".28" stop-color="black"/><stop offset=".72" stop-color="black"/>
            <stop offset=".9" stop-color="white"/><stop offset="1" stop-color="white"/>
          </linearGradient>
          <mask id="mountains"><rect width="520" height="102" fill="url(#inlay-fade)"/></mask>
          <clipPath id="inlay"><use href="#cartouche" transform="translate(10 8) scale(.962 .843)"/></clipPath>
          <path id="cartouche" d="M44 6H476Q491 6 495 21C522 30 522 72 495 81Q491 96 476 96H44Q29 96 25 81C-2 72-2 30 25 21Q29 6 44 6Z"/>
        </defs>
        <use href="#cartouche" fill="url(#horizon-gold)" stroke="#ffc874" stroke-width="2.8"/>
        <use href="#cartouche" fill="none" stroke="#763613" stroke-width="2" transform="translate(5 4) scale(.981 .922)"/>
        <use href="#cartouche" fill="none" stroke="#fff0a5" stroke-width="1.8" transform="translate(8 6) scale(.969 .882)"/>
        <g clip-path="url(#inlay)" mask="url(#mountains)" opacity=".7" style="mix-blend-mode:multiply">
          <image href="../assets/dawn.webp" x="0" y="-105" width="164" height="246" />
          <image href="../assets/dawn.webp" x="356" y="-105" width="164" height="246" />
        </g>
        <use href="#cartouche" fill="url(#horizon-gold)" opacity=".15"/>
      </svg>
      <span>探索易之演化</span>
    </button>
    <button class="down" type="button" @click="$emit('enter')">
      <svg viewBox="0 0 32 27" aria-hidden="true"><path d="M1 1 16 12 31 1M1 12 16 23 31 12" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      向下探索
    </button>
  </div>
</template>

<style scoped>
@font-face{font-family:GuanyiBrush;src:url('../assets/guanyi.woff') format('woff');font-display:swap}
.sky{
  container-type:size;position:relative;isolation:isolate;width:100%;height:100%;
  color:#f6d49b;font-family:'Songti SC','Noto Serif SC',SimSun,serif;text-align:center;
}
.sky>*{position:absolute;left:50%;translate:-50% -50%;white-space:nowrap}
.sky .panorama,.sky canvas{inset:0;translate:none;width:100%;height:100%;pointer-events:none}
.panorama{
  background:linear-gradient(#04030338,transparent 15%,transparent 62%,#080504b3 66%,#060403de 78%,#06040377 90%,#060504),
    url('../assets/dawn.webp') center top / 100% 107.5% no-repeat;
}
@container (min-aspect-ratio: 6/5){
  .panorama{background:radial-gradient(ellipse 22% 14% at 50% 71%,#080402e6,#06030291 58%,transparent),url("../assets/horizon.webp") center top / 100% 97.5% no-repeat}
}
.sky canvas{display:block}
.gold{
  background:linear-gradient(170deg,#ffdc93 8%,#fff8dc 30%,#efb65d 66%,#ad591d 97%);
  color:transparent;background-clip:text;-webkit-background-clip:text;
  filter:drop-shadow(0 1px 5px #f492222e);
}
.word,.arts,.motto{display:flex;align-items:center;justify-content:center}
.word{top:3%;letter-spacing:.92em;text-indent:.92em;font:600 clamp(10px,1.83cqh,24px) Georgia,serif}
.word::before,.word::after,.arts::before,.arts::after,.motto::before,.motto::after{
  content:"";width:4.5cqh;height:1px;background:linear-gradient(90deg,transparent,#f6c479);
}
.word::after,.arts::after,.motto::after{transform:rotate(180deg)}
.sky h1,.motto{font-family:GuanyiBrush,'Songti SC',serif;font-weight:400;line-height:1.13}
.sky h1{top:9%;font-size:min(9.45cqh,17cqw);margin:0;letter-spacing:.12em;text-indent:.12em}
.sky h1 span,.motto span{display:block}
.sky h1 i{
  font:400 .18em/1.65 GuanyiBrush,serif;padding:0 .1em;background:#941c09;color:#f4b660;
  position:absolute;left:100%;bottom:17%;letter-spacing:0;text-indent:0;rotate:5deg;
  border:1px solid #a92b10;border-radius:46% 42% 41% 32%;
}
.arts,.line,.down{font-weight:500;text-shadow:0 1px 4px #000,0 0 12px #ad6027a3}
.arts{top:15.5%;font-size:min(3.5cqw,clamp(11px,1.94cqh,23px));letter-spacing:.14em;gap:1.5cqh}
.arts::before,.arts::after,.motto::before,.motto::after{
  width:min(11cqw,7cqh);height:1.9cqh;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 90 22'%3E%3Cpath d='M0 15H50c-6-5-2-11 4-9 4-8 18-6 17 3-1 4-7 3-6 0m4-3c11-6 14 8 6 8-5 0-4-4-3-5m-18 4c-5 3-2 7 4 7H90' stroke='%23e9b567' fill='none' stroke-width='1.4'/%3E%3C/svg%3E") center/contain no-repeat;
}
.arts::after,.motto::after{transform:scaleX(-1)}
.motto{top:68.1%;font-size:min(11.6cqw,6.55cqh);gap:1.45cqh;letter-spacing:.23em;text-indent:.23em}
.line{top:73.7%;margin:0;font-size:clamp(13px,2.1cqh,27px);line-height:1.4;letter-spacing:.32em;text-indent:.32em}
.sky-enter{
  top:82.7%;width:min(66cqw,44cqh);height:min(13cqw,8.5cqh);min-height:42px;
  display:grid;place-items:center;color:#251207;letter-spacing:.12em;padding:0;
  font:700 min(5.2cqw,3.45cqh)/1 'Songti SC','Noto Serif SC',SimSun,serif;
  filter:drop-shadow(0 0 9px #f47f154d);transition:filter .3s,scale .3s;
}
.sky-enter svg{position:absolute;inset:0;width:100%;height:100%}
.sky-enter span{position:relative;text-shadow:0 1px 1px #fff5bd}
.sky-enter:before,.sky-enter:after{
  content:'';position:absolute;left:16%;width:68%;height:26%;top:-7%;z-index:1;
  background:radial-gradient(ellipse closest-side,#fffce7,#ffbe53a6 22%,transparent);
}
.sky-enter:after{top:auto;bottom:-7%}
.sky-enter:hover{filter:drop-shadow(0 0 13px #ff9e32a1) brightness(1.1);scale:1.025}
.sky-enter:active{scale:.98}
.down{top:94%;font-size:clamp(11px,1.75cqh,22px);letter-spacing:.25em;padding:0 15px;min-height:38px;color:#f6d49b}
.down svg{display:block;color:#ffdb8d;width:3.2cqh;height:2.7cqh;margin:0 auto .7cqh;animation:beckon 2s ease-in-out infinite}
@keyframes beckon{50%{transform:translateY(3px);opacity:.6}}
@media(prefers-reduced-motion:reduce){.down svg{animation:none}.sky-enter{transition:none}}
@container (max-height:420px){
  .sky-enter{min-height:30px;width:clamp(145px,44cqh,210px);font-size:14px}
  .down{min-height:24px;font-size:9px}
  .line{font-size:10px}
  .arts{font-size:9px}
}
</style>
