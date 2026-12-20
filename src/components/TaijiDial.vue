<script setup>
import {ref,onBeforeUnmount} from 'vue';
import {cycleSeconds,turnSeconds} from '../three/genesisTimeline.js';

defineProps({paused:Boolean});
const emit=defineEmits(['toggle','hold','turn']);
const dial=ref(null), held=ref(false);
let pointer=null, timer, angle=null, tap=false;
let x0,y0,cx,cy;

// Apply the current frame directly, without re-rendering the page every tick.
function showTime(seconds){
  dial.value.style.setProperty('--turn',seconds/cycleSeconds);
}
defineExpose({showTime});

function direction(x,y){
  // A finger crossing the centre has no reliable angle.
  return Math.hypot(x-cx,y-cy)<10 ? null : Math.atan2(y-cy,x-cx);
}
function start(e){
  if(pointer!==null||!e.isPrimary||e.button!==0)return;
  pointer=e.pointerId;
  dial.value.setPointerCapture(pointer);
  const box=dial.value.getBoundingClientRect();
  cx=box.left+box.width/2;
  cy=box.top+box.height/2;
  x0=e.clientX;y0=e.clientY;
  tap=true;
  timer=setTimeout(()=>{
    tap=false;
    held.value=true;
    angle=direction(x0,y0);
    emit('hold',true);
  },380);
}
function move(e){
  if(e.pointerId!==pointer)return;
  if(!held.value){
    if(Math.hypot(e.clientX-x0,e.clientY-y0)>12){
      tap=false;
      clearTimeout(timer);
    }
    return;
  }
  const next=direction(e.clientX,e.clientY);
  if(angle!==null&&next!==null)emit('turn',turnSeconds(angle,next));
  angle=next;
}
function finish(e){
  if(e.pointerId!==pointer)return;
  clearTimeout(timer);
  pointer=null;
  if(held.value){
    held.value=false;
    emit('hold',false);
  }else if(tap&&e.type==='pointerup')emit('toggle');
}
onBeforeUnmount(()=>clearTimeout(timer));
</script>

<template>
  <button ref="dial" type="button" class="taiji-dial" :class="{held,paused}"
    :aria-label="paused?'继续播放':'暂停播放'" aria-description="长按后顺时针快进，逆时针回放，一圈为整段动画。也可用左右方向键。"
    @pointerdown="start" @pointermove="move" @pointerup="finish" @pointercancel="finish"
    @lostpointercapture="finish" @contextmenu.prevent @touchstart.stop @touchend.stop
    @click.prevent="$event.detail===0 && emit('toggle')"
    @keydown.left.prevent="emit('turn',-1)" @keydown.right.prevent="emit('turn',1)">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="dial-gold" x2=".8" y2="1">
          <stop stop-color="#fff3c9"/><stop offset=".55" stop-color="#dbb475"/><stop offset="1" stop-color="#997040"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="#0e0c09" stroke="#745634" stroke-width="1.5"/>
      <circle class="elapsed" cx="50" cy="50" r="46" fill="none" stroke="#ecc98b" stroke-width="2.5"
        pathLength="1" stroke-dasharray="1" transform="rotate(-90 50 50)"/>
      <g class="fish">
        <circle cx="50" cy="50" r="34" fill="#100e0d" stroke="#d4ae70" stroke-width="2"/>
        <path d="M50 16a34 34 0 0 0 0 68a17 17 0 0 1 0-34a17 17 0 0 0 0-34" fill="url(#dial-gold)"/>
        <circle cx="50" cy="33" r="5.5" fill="#100e0d"/>
        <circle cx="50" cy="67" r="5.5" fill="#eac483"/>
        <circle cx="50" cy="4" r="3" fill="#ffdf9b"/>
      </g>
    </svg>
  </button>
</template>

<style scoped>
.taiji-dial{
  --turn:0;position:absolute;left:50%;bottom:calc(var(--foot) + 24px);transform:translateX(-50%);
  z-index:3;width:48px;height:48px;display:grid;place-items:center;cursor:pointer;
  padding:0;border:0;border-radius:50%;background:none;touch-action:none;user-select:none;
  -webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
}
svg{width:44px;height:44px;pointer-events:none;transition:transform .24s ease,filter .24s ease}
.fish{transform-origin:50% 50%;transform:rotate(calc(var(--turn) * 1turn))}
.elapsed{stroke-dashoffset:calc(1 - var(--turn))}
.paused svg,.held svg{filter:drop-shadow(0 0 7px #d8a44b70)}
.held{cursor:grabbing}
.held svg{transform:scale(2.25)}
@media(orientation:landscape) and (max-height:550px){
  .taiji-dial{left:23%;bottom:calc(var(--foot) + 6px)}
  .held svg{transform:scale(1.6)}
}
@media(prefers-reduced-motion:reduce){svg{transition:none}}
</style>
