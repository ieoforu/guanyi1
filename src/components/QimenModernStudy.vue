<script setup>
import {computed} from 'vue';
import {MODERN_STUDY,MODERN_BOOK_EXAMPLE_AUDIT} from '../data/qimenModernStudy.js';
import QimenStateStudy from './QimenStateStudy.vue';
import QimenPatternStudy from './QimenPatternStudy.vue';
import QimenTimingStudy from './QimenTimingStudy.vue';
import QimenAdverseStudy from './QimenAdverseStudy.vue';
import QimenCompoundStudy from './QimenCompoundStudy.vue';
import QimenJobSynthesis from './QimenJobSynthesis.vue';
import QimenDebtIntegration from './QimenDebtIntegration.vue';
import QimenPartnerSynthesis from './QimenPartnerSynthesis.vue';
import {roleContextLines} from '../qimenRoleContext.js';
const props=defineProps({study:Object,overview:Boolean});
const reference=computed(()=>props.overview?MODERN_STUDY:props.study?.reference);
function sourceLink(source){try{const u=new URL(source.catalog||source.copyUrl);return u.protocol==='https:'&&['item.xhsd.com','github.com'].includes(u.hostname)?u.href:null;}catch{return null;}}
</script>

<template>
 <section v-if="reference" class="qm-modern" aria-label="分类取用研读">
  <span class="origin-eyebrow">分类取用 / 同版选页</span>
  <h3>{{ overview?'现代教材，核到哪一步。':'先看角色，再看关系。' }}</h3>
  <template v-if="study&&!overview">
   <p class="qm-modern-status">{{ study.status }}</p><p>{{ study.scope }}</p>
   <template v-if="study.protocol">
    <p>{{ study.protocol.selection }}</p>
    <div class="qm-modern-roles"><article v-for="r in study.roles" :key="r.id"><span>{{ r.label }}</span><h4>{{ r.symbol }} <small>→ {{ r.palaceName }}宫 · {{ r.element }}</small></h4><p>{{ r.basis }}</p></article></div>
    <details v-if="study.roleContext" class="qm-modern-details"><summary>按角色查看星门与天干环境</summary><p v-for="(line,i) in roleContextLines(study.roleContext).slice(1)" :key="i">{{line}}</p></details>
    <h4>本局能核对的关系</h4><ul><li v-for="r in study.relations" :key="r.from+r.to">{{ r.text }}</li></ul>
    <details v-if="study.conditions.length" class="qm-modern-details"><summary>教材组合条件 · {{ study.conditions.filter(x=>x.met).length }} 项满足位置关系</summary><article v-for="c in study.conditions" :key="c.id"><h4>{{ c.met?'位置关系满足':'位置关系未满足' }} · {{ c.label }}</h4><p v-if="c.met">{{ c.meaning }}</p><small v-else>本局不应用该条释义。</small><small>《神奇之门》2011版，第{{ c.printedPage }}页 · {{ c.id }}</small></article><p>这些条件不按数量计分；尚未核齐的旺衰、格局和相反信息仍可能影响综合判断。</p></details>
    <h4>应期还缺什么</h4><p>{{ study.timing.explanation }}</p><div class="qm-modern-tags"><span v-for="p in study.timing.positions" :key="p.role">{{ p.role }} · {{ p.palaceName }} · {{ p.region }}</span><span v-for="x in study.timing.movement" :key="x">{{ x }}</span></div>
    <p class="qm-modern-status">{{ study.boundary }}</p>
   </template>
  </template>
  <QimenCompoundStudy v-if="study?.reading?.compounds?.length&&!overview" :compounds="study.reading.compounds"/>
  <QimenJobSynthesis v-if="!overview" :synthesis="study?.reading?.synthesis"/>
  <QimenDebtIntegration v-if="!overview" :debt="study?.reading?.debt"/>
  <QimenPartnerSynthesis v-if="!overview" :partner="study?.reading?.partner"/>
  <QimenStateStudy v-if="study?.states&&!overview" :states="study.states" :roles="study.roles"/>
  <QimenPatternStudy v-if="study?.patterns&&!overview" :patterns="study.patterns" :roles="study.roles"/>
  <QimenAdverseStudy v-if="study?.adverse&&!overview" :adverse="study.adverse" :roles="study.roles"/>
  <QimenTimingStudy v-if="study?.timing?.version&&!overview" :timing="study.timing"/>
  <details v-if="overview" class="qm-modern-details"><summary>原例复核 · 盘面与应期分别检查</summary><p>以下均为结果已知的出版案例，只用于核对学习过程。</p><article v-for="e in MODERN_BOOK_EXAMPLE_AUDIT" :key="e.id"><h4>{{ e.title }}</h4><small>正文第{{ e.printedPages.join('、') }}页 / PDF第{{ e.pdfPages.join('、') }}页</small><p>{{ e.chart }}</p><p>{{ e.result }}</p></article></details>
  <details class="qm-modern-details" :open="overview">
   <summary>版本、页码与未解决的分歧</summary>
   <article v-for="s in reference.sources" :key="s.id"><h4>《{{ s.title }}》</h4><p>{{ s.author }} · {{ s.publisher }} · {{ s.edition }}<br>ISBN {{ s.isbn }} · 版权页为PDF第{{ s.copyrightPdfPage }}页</p><p>{{ s.note }}</p><a v-if="sourceLink(s)" :href="sourceLink(s)" target="_blank" rel="noopener noreferrer">{{ s.catalog?'核对版本书目':'查看所核版本来源' }} ↗</a><details class="qm-modern-digest"><summary>核对原文件摘要</summary><code>{{ s.sha256 }}</code><small>{{ s.bytes.toLocaleString() }} 字节 · PDF共{{ s.pdfPages }}页</small></details></article>
   <article v-for="s in reference.sections" :key="s.id"><h4>{{ s.title }}</h4><small>{{ s.sourceId }} · 正文第{{ s.printedPages.join('、') }}页 / PDF第{{ s.pdfPages.join('、') }}页</small><p>{{ s.decision }}</p></article>
   <article v-for="c in reference.compatibility" :key="c.id" class="qm-modern-conflict"><h4>{{ c.title }}</h4><p>{{ c.finding }}</p><p>{{ c.decision }}</p><small>{{ c.sourceId }} · 正文第{{ c.printedPages.join('、') }}页 / PDF第{{ c.pdfPages.join('、') }}页</small></article>
   <p class="qm-modern-status">{{ reference.version }} · 核对{{ reference.checkedAt }}<br>{{ reference.boundary }}</p>
  </details>
 </section>
</template>

<style scoped>
.qm-modern{margin:35px 0;padding:28px 25px;border:1px solid #a1824438;background:linear-gradient(115deg,#14110b70,#080a0a);color:#a99b81;min-width:0}.qm-modern h3{font:400 25px/1.7 'SimSun',serif;color:#c7ad7b;margin:15px 0 20px}.qm-modern h4{font-size:12px;line-height:2;font-weight:400;color:#c4a875;margin:18px 0 6px}.qm-modern p,.qm-modern li{font-size:12px;line-height:2.3;margin:12px 0;color:#a09176}.qm-modern ul{list-style:disc;padding-left:18px}.qm-modern a{font-size:10px;color:#baa06e;line-height:2}.qm-modern small{display:block;font-size:10px;line-height:2;color:#88785d}.qm-modern-status{border-left:1px solid #967541;padding-left:14px}.qm-modern-roles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:25px 0}.qm-modern-roles article{border:1px solid #96773c2b;padding:17px 15px;min-width:0}.qm-modern-roles article>span{font-size:10px;color:#8b7959}.qm-modern-roles h4{font-size:18px;margin:12px 0}.qm-modern-roles p{font-size:11px}.qm-modern-details{border-top:1px solid #a1824438;margin-top:24px;padding-top:18px}.qm-modern-details>summary,.qm-modern-digest>summary{font-size:11px;color:#baa06e;cursor:pointer;line-height:2.3}.qm-modern-details>article{border-bottom:1px solid #96773c24;padding:10px 0 18px}.qm-modern-tags{display:flex;gap:8px;flex-wrap:wrap;margin:15px 0 20px}.qm-modern-tags span{font-size:10px;padding:6px 10px;border:1px solid #96773c3b;color:#ad946a}.qm-modern-digest{margin-top:12px}.qm-modern-digest>summary{font-size:9px;color:#8b7959}.qm-modern code{display:block;overflow-wrap:anywhere;word-break:break-all;font:9px/2 monospace;color:#88785d;padding:10px 0}.qm-modern-conflict{border-left:1px solid #8f633b;padding-left:15px!important;margin-top:18px}
@media(max-width:760px){.qm-modern{padding:20px 17px;margin:25px 0}.qm-modern h3{font-size:23px}.qm-modern-roles{grid-template-columns:1fr;gap:9px}.qm-modern-roles article{padding:13px 15px}.qm-modern-roles h4{margin:7px 0}.qm-modern-roles h4 small{display:inline;margin-left:8px}.qm-modern h4{font-size:12px}.qm-modern p,.qm-modern li{font-size:12px}}
</style>
