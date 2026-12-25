<script setup>
import {computed} from 'vue';
const props=defineProps({report:Object});
defineEmits(['export','again','locate']);
const life=computed(()=>props.report.life);
const r=computed(()=>life.value.reading);
const info=computed(()=>props.report.caseInfo);
</script>
<template>
  <article class="life-report" aria-label="生活解读">
    <header>
      <span class="origin-eyebrow">{{life.title}} / {{life.stage}}</span>
      <button type="button" class="origin-link" @click="$emit('export')">导出报告 ↗</button>
    </header>
    <h2>{{info.questions}}</h2>
    <p class="context">{{info.subject}} · {{report.chart.input.replace('T',' ')}} 北京时间 · {{report.chart.dun}}遁{{report.chart.ju}}局</p>
    <p v-if="r.paused" class="lead" role="status">{{r.paused}}</p>
    <p v-else class="lead">{{life.checkpoint}}</p>
    <p class="boundary">{{life.boundary}}</p>
    <div class="columns">
      <section v-if="!r.paused">
        <h3>从盘面看</h3>
        <h4>{{r.theme}}</h4><p>{{r.lens}}</p>
        <h4>人和事的关系</h4>
        <p>{{r.day}}{{r.hour}}{{r.relation}}</p>
        <p>{{r.meaning}}</p>
        <div class="positions">
          <button type="button" class="origin-link" @click="$emit('locate',r.dayPalace)">在九宫看日干 ↗</button>
          <button type="button" class="origin-link" @click="$emit('locate',r.hourPalace)">在九宫看时干 ↗</button>
        </div>
        <h4>借星与神问自己</h4>
        <p v-for="prompt in r.prompts" :key="prompt">{{prompt}}</p>
        <template v-if="r.notes.length"><h4>还要留意</h4>
          <p v-for="note in r.notes" :key="note">{{note}}</p>
        </template>
      </section>
      <section>
        <h3>回到现实</h3>
        <h4>根据你的记录</h4>
        <p>{{info.situation}}</p><p>{{life.evidenceNote}}</p>
        <div v-for="item in life.actions" :key="item.id">
          <h4>{{item.label}} <small v-if="item.id===r.first">· 本局优先关注</small></h4>
          <p>{{item.text}}</p>
        </div>
      </section>
    </div>
    <footer><h4>{{info.deadline}} · 回看标准</h4><p>{{info.success}}。这是你选的核对日期，盘面没有推算发生时间。</p>
      <button class="origin-link" type="button" @click="$emit('again')">返回提问 ↗</button>
    </footer>
  </article>
</template>
<style scoped>
.life-report{font-size:15px;line-height:2;color:#c2b8a4;overflow-wrap:anywhere}
.positions{display:flex;flex-wrap:wrap;gap:0 18px}.positions button{min-height:44px}header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
h2,h3,.lead{font:400 clamp(25px,3.2vw,42px)/1.55 var(--serif);color:#e3ca99;margin:18px 0 10px}
h3{font-size:24px;margin:0}.lead{font-size:clamp(19px,2vw,24px);max-width:38em;line-height:1.9}
.context,.boundary{font-size:13px;color:#ada38f}.columns,footer{margin-top:30px;padding-top:28px;border-top:1px solid #b2995f47}
.columns{display:grid;grid-template-columns:1fr 1fr;gap:8%}h4{font-size:15px;font-weight:500;color:#d6b77e;margin:18px 0 6px}
p{margin:0 0 10px}small{color:#d1b786}footer h4{margin-top:0}
@media(max-width:760px){.columns{grid-template-columns:1fr;gap:26px}.life-report{font-size:14px}}
</style>
