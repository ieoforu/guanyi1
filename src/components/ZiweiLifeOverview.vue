<script setup>
import ZiweiPatternFrame from './ZiweiPatternFrame.vue';
import {computed} from 'vue';
import {buildZiweiLifeReading,buildNatalOutline} from '../ziweiLifeReading.js';
import {reviewReadingChart} from '../ziweiReadingLens.js';
const props=defineProps({chart:Object,candidate:Object,candidateCount:Number});
defineEmits(['read-palace']);
const verified=computed(()=>props.candidate?reviewReadingChart(props.candidate):{status:'ready'});
const outline=computed(()=>verified.value.status==='ready'&&buildNatalOutline(props.chart));
const areas=computed(()=>outline.value?buildZiweiLifeReading(props.chart):[]);
</script>

<template>
  <section class="zlife" aria-label="本命盘解读">
    <p v-if="!outline" role="status">{{ verified.reason||'命身资料不完整，请重新核对排盘。' }}</p>
    <template v-else>
      <header>
        <p class="zlife-kicker">本命盘解读 · 命身与三方四正</p>
        <h3>命宫 · {{outline.positions[0].stars}}<small>身宫在{{outline.body}}</small></h3>
        <p>{{outline.focus}}</p>
        <p v-if="candidateCount>1" class="zlife-note">当前只解读所选的一份候选盘。若出生时间未确定，切换候选后请先比较命身和四化落点。</p>
      </header>
      <div class="zlife-axis">
        <button v-for="(p,i) in outline.positions" :key="p.branchIndex" type="button" @click="$emit('read-palace',p.branchIndex)">
          <small>{{['本宫','三合','三合','对宫'][i]}} · {{p.name}}在{{p.branch}}</small>
          <strong>{{p.stars}}</strong><span>{{p.anchor}}</span>
        </button>
      </div>
      <p class="zlife-note">命宫看选择，官禄看执行，财帛看资源，迁移看外部环境。点宫位可查看主辅星、庙旺和出处。</p>
      <h4 class="zlife-title">生年四化</h4>
      <p class="zlife-note">禄看资源，权看主导，科看呈现与认可，忌看牵挂与反复。每条问题只对应这颗星所在的本命宫位。</p>
      <div class="zlife-line">
        <button v-for="c in outline.changes" :key="c.kind" type="button" @click="$emit('read-palace',c.branchIndex)">
          <b>{{c.star}}化{{c.kind}} · {{c.palace}}</b><span>{{c.question}}</span><small>{{c.subject}} ↗</small>
        </button>
      </div>
      <p v-if="outline.tension">{{outline.tension}}</p>
      <ZiweiPatternFrame :chart="chart" :branch-index="outline.positions[0].branchIndex" choose/>
      <h4 class="zlife-title">把盘面放回生活</h4>
      <p class="zlife-note">以下是从传统象意提出的核对问题。用具体经历检验，反例也要保留。单凭盘面无法认定个人特质或未来结果。</p>
      <div class="zlife-grid">
        <article v-for="area in areas" :key="area.name">
          <h4>{{area.title}}</h4>
          <p class="zlife-fact">{{area.headline}}</p>
          <p>{{area.example||area.intro}}</p>
          <p class="zlife-check"><b>可以核对</b>{{area.check.observe}}</p>
          <p class="zlife-note">{{area.check.alternative}}</p>
          <details>
            <summary>宫位依据与其他解释</summary>
            <p v-if="area.example">{{area.intro}}</p>
            <p v-for="change in area.changes" :key="change">{{change}}</p>
            <p v-for="tension in area.tensions" :key="tension">{{tension}}</p>
            <ul><li v-for="palace in area.related" :key="palace">{{palace}}</li></ul>
            <p v-if="area.limit">{{area.limit}}</p>
          </details>
          <button type="button" @click="$emit('read-palace',area.branchIndex)">细读{{area.name}} <span aria-hidden="true">↗</span></button>
        </article>
      </div>
    </template>
  </section>
</template>

<style scoped>
.zlife{margin-top:28px;overflow-wrap:anywhere;color:#e6dcea}
header{max-width:56em}.zlife h3{margin:.25em 0;font-size:clamp(24px,4vw,35px);font-weight:500;color:#f3d9a4}
.zlife small{display:inline-block;font-size:13px;color:#cfb9d9;font-weight:400}
h3 small{margin-left:10px}
.zlife h4{color:#f2e2ef;margin:0;font-size:19px;font-weight:500}
.zlife p,li{font-size:15px;line-height:1.9;margin:.55em 0}
.zlife .zlife-kicker,.zlife .zlife-fact,b{color:#e2be85}.zlife-kicker{letter-spacing:.1em}
.zlife-axis,.zlife-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:22px}
.zlife button,.zlife summary{cursor:pointer;color:#e7c994;min-height:44px;background:none;font:inherit;border:none;text-align:left}
.zlife button:focus-visible,.zlife summary:focus-visible{outline:2px solid #f7d7a4;outline-offset:3px}
.zlife-axis button,.zlife article{min-width:0;border:1px solid #9d82ae50;border-radius:10px;background:linear-gradient(130deg,#291e30,#17141f);padding:18px}
.zlife-axis button{display:flex;flex-direction:column;gap:6px}.zlife-axis button:hover{border-color:#c49c66}
.zlife-axis strong{font-size:18px;font-weight:500}.zlife-axis span{font-size:14px;color:#dfd3e6;line-height:1.8}
.zlife .zlife-note{font-size:14px;color:#c4b1ce}
.zlife-line{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,365px),1fr));gap:0 22px;font-size:15px}
.zlife-line button{display:flex;flex-direction:column;align-items:start;gap:3px;padding:14px 0;border-bottom:1px solid #9279a146;line-height:1.65}
.zlife-line b{font-weight:500}.zlife-line span{color:#e6dcea}.zlife-line button:hover small{color:#f7d7a4}
.zlife .zlife-title{margin-top:30px;font-size:23px;color:#f0d5a2}
.zlife-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.zlife-check{border-left:2px solid #aa8a58;padding-left:12px}.zlife-check b{margin-right:.8em;font-weight:500}
.zlife details{border-top:1px solid #977da940;margin-top:15px;padding-top:8px}.zlife summary{line-height:44px;font-size:14px}
.zlife li{font-size:14px}.zlife ul{padding-left:1.2em}
@media(max-width:850px){.zlife-axis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){.zlife-grid{grid-template-columns:1fr}.zlife-axis{gap:8px}.zlife-axis button{padding:12px}.zlife-axis strong{font-size:16px}.zlife-line{gap:6px 16px}}
</style>
