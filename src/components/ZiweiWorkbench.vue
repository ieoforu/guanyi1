<script setup>
import {onMounted} from 'vue';
import InkText from './InkText.vue';
import ZiweiOrbit from './ZiweiOrbit.vue';
import ZiweiChart from './ZiweiProfessional.vue';
import {scrollTo} from '../motion';
const emit=defineEmits(['ready']);
onMounted(()=>emit('ready'));
function enterChart(){scrollTo('#zw-chart',{offset:-90});}
</script>
<template>
  <div class="zw-page" data-page-shell>
    <section class="zw-hero" aria-labelledby="zw-title">
      <div class="zw-hero-copy"><p class="zw-eyebrow">观易 / 紫微斗数</p><h1 id="zw-title">星河有序，<br><span>观照人生。</span></h1><p class="zw-lead"><InkText text="以星为象，以人为本。" :speed="100" /></p><p class="zw-hero-description">从十二宫，看见人生的不同侧面。<br>循着星曜的落点，走近自己的内在世界。</p><button class="zw-enter" type="button" @click="enterChart">开启你的命盘 <span aria-hidden="true">↗</span></button><p class="zw-hero-footnote">星河为序，人生由你。</p></div>
      <ZiweiOrbit illuminate class="zw-hero-art"/>
      <button class="zw-scroll" type="button" aria-label="下滑查看紫微排盘" @click="enterChart"><span>向下，入盘</span><i aria-hidden="true">↓</i></button>
    </section>
    <ZiweiChart/>
  </div>
</template>
<style scoped>
.zw-page{background:#07070b;color:#ece5f0;font-size:16px;line-height:1.9;overflow:clip}.zw-page *{box-sizing:border-box}.zw-page button{font:inherit}.zw-hero{max-width:1440px;margin:auto;min-height:min(900px,100svh);padding:130px 7% 100px;position:relative;display:grid;grid-template-columns:.9fr 1.1fr;align-items:center;isolation:isolate;border-bottom:1px solid #af89c317}.zw-hero:before{content:'';position:absolute;inset:0 -15%;z-index:-1;background:radial-gradient(ellipse at 75% 50%,#4a314f20,transparent 55%)}.zw-hero-copy{z-index:1}.zw-eyebrow{font-size:11px;letter-spacing:.23em;color:#a68bb7;line-height:1.8;margin:0 0 25px}.zw-hero h1{font:400 clamp(42px,4.7vw,70px)/1.48 var(--serif);letter-spacing:.09em;margin:0 0 23px;white-space:nowrap}.zw-hero h1 span{color:#dcc093}.zw-lead{font:19px var(--serif);letter-spacing:.18em;min-height:30px;margin:24px 0}.zw-hero-description{color:#9e90a8;line-height:2.1;font-size:14px;margin:0}.zw-hero-art{width:126%;margin-left:-6%;justify-self:center}.zw-enter{display:inline-flex;align-items:center;gap:30px;color:#e0c6a1;background:linear-gradient(110deg,#34272e77,#17101e);padding:12px 22px;border:1px solid #c5a97d66;border-radius:28px;min-height:48px;cursor:pointer;margin-top:32px;font-size:14px!important;transition:border-color .3s,background .3s}.zw-enter:hover{background:#332437;border-color:#e7d1a6}.zw-enter>span{font-size:17px}.zw-hero-footnote{font-size:10px;color:#7f6c8d;letter-spacing:.14em;margin:20px 0 0}.zw-scroll{position:absolute;left:50%;transform:translateX(-50%);bottom:25px;display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;padding:10px 25px;cursor:pointer;color:#917f9a;font-size:10px!important;letter-spacing:.2em}.zw-scroll i{font-style:normal;color:#b79cbb;font-size:18px}.zw-page button:focus-visible{outline:2px solid #d8bba1;outline-offset:5px}
@media(max-width:1000px){.zw-hero{padding-inline:6%;min-height:750px}.zw-hero h1{font-size:47px}.zw-hero-art{width:140%;margin-left:-10%}.zw-hero-description{font-size:13px}}
@media(max-width:760px){.zw-hero{min-height:auto;display:flex;flex-direction:column;align-items:stretch;padding:110px 8% 85px}.zw-hero h1{font-size:clamp(38px,8.5vw,57px);line-height:1.5;letter-spacing:.08em}.zw-eyebrow{margin-bottom:20px}.zw-lead{font-size:17px;margin-block:19px}.zw-hero-description{font-size:13px}.zw-enter{margin-top:25px;gap:28px;font-size:13px!important;padding:10px 20px}.zw-hero-footnote{margin-top:16px}.zw-hero-art{width:116%;max-width:540px;align-self:center;margin:30px -8% -5px}.zw-scroll{bottom:12px;padding-block:5px;font-size:9px!important;gap:3px}}
@media(prefers-reduced-motion:reduce){.zw-enter{transition:none}}
@media(min-width:761px){.zw-hero{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}.zw-hero-art{width:min(126%,70svh)}}
</style>
