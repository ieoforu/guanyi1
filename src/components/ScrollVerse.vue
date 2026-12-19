<script setup>
import {ref,onMounted,onUnmounted} from 'vue';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import InkText from './InkText.vue';
import YiLandscape from './YiLandscape.vue';
const props=defineProps({kind:String,index:String,text:String,source:String});
const root=ref(null),active=ref(false),opacity=ref(0),offset=ref(16);let trigger;
const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v);};
onMounted(()=>{const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;trigger=ScrollTrigger.create({trigger:root.value,start:'top bottom',end:'bottom top',onUpdate:self=>{const p=self.progress;active.value=p>.15&&p<.88;opacity.value=smooth(.12,.29,p)*(1-smooth(.63,.84,p));offset.value=reduced?0:(1-smooth(.12,.32,p))*24-smooth(.63,.84,p)*22;}});});
onUnmounted(()=>trigger?.kill());
</script>
<template><section ref="root" class="scroll-verse" :aria-label="text.replace(/\\n/g,' ')"><div class="scroll-verse-stage"><YiLandscape :kind="kind"/><div class="scroll-verse-copy" :style="{opacity,transform:`translateY(${offset}px)`}"><span class="scripture-index">{{index}}</span><h2><InkText :text="text" :active="active" :speed="90"/></h2><p>{{source}}</p></div></div></section></template>
<style scoped>
.scroll-verse{height:145svh;position:relative;background:#030405}.scroll-verse-stage{height:100svh;position:sticky;top:0;display:grid;place-items:center;overflow:hidden;isolation:isolate}.scroll-verse-stage:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(#030405,transparent 25%,transparent 73%,#030405)}.scroll-verse-copy{position:relative;z-index:1;text-align:center;padding:30px 20px;will-change:opacity,transform}.scripture-index{font-size:10px;letter-spacing:5px;color:#b29663}h2{font:400 clamp(30px,3.6vw,55px)/1.95 'Songti SC','SimSun',serif;color:#e1d5bd;letter-spacing:5px;margin:32px 0;text-shadow:0 2px 40px #000}p{font-size:10px;color:#928775;letter-spacing:3px}@media(max-width:760px){.scroll-verse{height:130svh}h2{font-size:29px;letter-spacing:2px}.scripture-index{font-size:9px;letter-spacing:3px}p{font-size:9px;letter-spacing:2px}}@media(prefers-reduced-motion:reduce){.scroll-verse-copy{will-change:auto}}
</style>
