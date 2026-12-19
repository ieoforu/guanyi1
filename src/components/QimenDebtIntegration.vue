<script setup>
import {debtVigorLines} from '../qimenDebtVigorBasis.js';
import {debtRuleDetailLines} from '../qimenDebtRuleDetails.js';
defineProps({debt:Object});
const status={ 'support-present':'有已核支持条件','constraints-present':'有已核制约条件','support-and-constraints':'支持与制约并存',unmatched:'未匹配到本栏条目'};
</script>
<template><details v-if="debt" class="qm-debt-integration"><summary>借贷追讨：回收与全额分别核对</summary>
 <section v-for="entry in [{key:'recovery',label:'能否回收'},{key:'amount',label:'能否全额'}].filter(x=>debt[x.key])" :key="entry.key"><h4>{{entry.label}} · {{status[debt[entry.key].status]}}</h4>
  <article v-for="e in [...debt[entry.key].support,...debt[entry.key].constraints]" :key="e.id"><h5>{{e.title}}</h5><p>{{e.facts.join('；')}}</p><p>{{e.meaning}}</p><small>{{e.source.id}} · 正文{{e.source.printedPage}}页 / PDF{{e.source.pdfPage}}页</small></article>
  <p v-if="debt[entry.key].status==='unmatched'">未匹配不等于有利或不利，不从缺少条目反推事件结果。</p>
 </section>
 <details v-if="debt.ruleDetails"><summary>各条判式需要的前提</summary><p v-for="(line,i) in debtRuleDetailLines(debt.ruleDetails).slice(1)" :key="i">{{line}}</p></details>
 <section v-if="debt.vigorBasis"><h4>天乙旺衰采用依据</h4><p v-for="(line,i) in debtVigorLines(debt.vigorBasis).slice(1)" :key="i">{{line}}</p></section>
 <h4>尚需一起核对</h4><p v-for="r in debt.roleConstraints" :key="r.id">{{r.title}}：{{r.facts.join('；').replace(/[；。]+$/,'')}}。{{r.meaning}}</p><p v-for="g in debt.globalConditions" :key="g.name">{{g.name}}：{{g.facts.join('；')}}。{{g.note}}</p><p v-for="text in debt.unresolved" :key="text">{{text}}</p>
 <p v-for="g in debt.locations.filter(g=>g.roles.length>1)" :key="g.palace">{{g.palaceName}}同宫仍分别保留{{g.roles.map(r=>r.label).join('、')}}，不合并人物身份或当作多份独立依据。</p>
 <section v-if="debt.adverseScope"><h4>制约的具体适用范围</h4><article v-for="g in debt.adverseScope.groups" :key="g.id"><p>{{g.palace}}宫</p><p v-for="r in g.rules" :key="r.name">{{r.name}}：{{r.status==='exception-qualified'?'已对应明确例外，不单独计作普通制约':'仍保留核对'}}。{{r.exceptions.join('；')}}</p></article><p>{{debt.adverseScope.boundary}}</p></section>
 <p>{{debt.boundary}}</p><small>{{debt.source.id}} · 正文{{debt.source.printedPages.join('、')}}页 / PDF{{debt.source.pdfPages.join('、')}}页</small>
</details></template>
<style scoped>
.qm-debt-integration{border-top:1px solid #a1824438;margin:22px 0;padding-top:16px;min-width:0}.qm-debt-integration summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-debt-integration p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-debt-integration h4{font:400 16px/2 'SimSun',serif;color:#c7ae80}.qm-debt-integration h5{font:400 13px/2 'SimSun',serif;color:#c7ae80}.qm-debt-integration article{border-bottom:1px solid #9c7c4326;padding:10px 0}.qm-debt-integration small{font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}
</style>
