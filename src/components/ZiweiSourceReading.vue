<script setup>
import {computed} from 'vue';
import {reviewWangReading} from '../ziweiWangReading.js';
import ZiweiWangPairedContrast from './ZiweiWangPairedContrast.vue';
const props=defineProps({candidate:Object,topic:Object,periods:Object,date:String,timeIndex:Number});
const review=computed(()=>reviewWangReading(props.candidate,props.topic,props.periods,{date:props.date,timeIndex:props.timeIndex}));
const starText=p=>p.stars.length?p.stars.map(s=>s.name+(s.mutagen?'化'+s.mutagen:'')+'（'+s.brightness+'）').join('、'):'无十四主星，另参照对宫；星曜位置保持原位';
</script>
<template>
 <details class="zw-reading"><summary>按文献顺序，展开全盘交叉核对</summary>
  <p class="zw-reading-note">{{review.source.identity}} 以下列出当前盘事实，供逐步核对。</p>
  <p v-if="review.status==='held'">{{review.reason}}</p>
  <template v-else>
   <section v-for="step in review.steps" :key="step.id"><header><h4>{{step.title}}</h4><small>{{step.pages}}</small></header><p>{{step.note}}</p>
    <dl v-if="step.id==='context'"><div v-for="p in review.context" :key="p.name"><dt>{{p.name}} · {{p.ganzhi}}</dt><dd>{{starText(p)}}<span v-if="p.constraints.length">；同宫制约星：{{p.constraints.join('、')}}</span></dd></div></dl>
    <template v-if="step.id==='paired'"><article v-for="group in review.paired" :key="group.name"><h5>{{group.name}}三方四正</h5><dl><div v-for="p in group.palaces" :key="p.branchIndex"><dt>{{p.relation}} · {{p.name}} {{p.ganzhi}}</dt><dd>{{starText(p)}}<span v-if="p.constraints.length">；同宫制约星：{{p.constraints.join('、')}}</span></dd></div></dl></article></template>
    <dl v-if="step.id==='focus'"><div v-for="p in review.focus.palaces" :key="p.branchIndex"><dt>{{p.relation}} · {{p.name}} {{p.ganzhi}}</dt><dd>{{starText(p)}}</dd></div></dl>
    <template v-if="step.id==='layers'"><article v-for="l in review.layers" :key="l.key"><h5>{{l.name}} {{l.ganzhi}}</h5><p v-if="l.status==='held'">{{l.reason}}</p><template v-else><p v-if="!l.transformsComplete">{{l.transformsReason||'本层四化资料不足，暂不据此作完整交叉核对。'}}</p><details v-for="t in l.targets" :key="t.name"><summary>{{l.name}}{{t.name}} → 本命{{t.landing.name}}（{{t.landing.ganzhi}}）</summary><p>{{starText(t.landing)}}</p><p>对应本命三方四正：{{t.surrounding.map(p=>p.name+'（'+p.branch+'）').join('、')}}。</p><p v-if="t.transforms.length">本层四化在此范围：{{t.transforms.map(r=>r.star+'化'+r.kind+'在本命'+r.palace).join('；')}}。</p><p v-else-if="l.transformsComplete">本层四化未见落入上述范围，仍需结合其他宫位与现实条件。</p><p v-else>四化资料不足，暂不判断是否落入上述范围。</p></details></template></article></template>
   </section><ZiweiWangPairedContrast :candidate="candidate"/><p class="zw-reading-note">{{review.boundary}}</p>
  </template>
  <p class="zw-reading-note">同名出版物：<a :href="review.source.catalogue.url" target="_blank" rel="noopener noreferrer">2013年馆藏书目</a>，ISBN {{review.source.catalogue.isbn}}。{{review.source.catalogue.boundary}}</p>
  <p class="zw-reading-note">来源：<a :href="review.source.url" target="_blank" rel="noopener noreferrer">{{review.source.title}}</a>，PDF文件页码第109—113页。星曜位置及四化沿用本盘所选口径；此处没有将其等同于作者完整体系。</p>
 </details>
</template>
<style scoped>
.zw-reading{margin:26px 0;border-block:1px solid #ad8bb936;padding:8px 0}.zw-reading summary{min-height:44px;padding:10px 0;cursor:pointer;font-size:15px;color:#d1b4dd;line-height:1.8}.zw-reading p,.zw-reading dd{font-size:14px;color:#baa5c8;line-height:2}.zw-reading section{padding:20px 0;border-top:1px solid #ad8bb925}.zw-reading header{display:flex;justify-content:space-between;gap:16px;align-items:baseline}.zw-reading h4{font-size:16px;font-weight:500;color:#e0c7e6;margin:0;line-height:1.8}.zw-reading small,.zw-reading .zw-reading-note{font-size:12px;color:#a68caf;line-height:2}.zw-reading small{flex-shrink:0}.zw-reading h5{font-size:14px;color:#d4b58b;font-weight:500;margin:20px 0 8px}.zw-reading dl{margin:14px 0}.zw-reading dl>div{display:grid;grid-template-columns:180px 1fr;gap:18px;padding:10px 0;border-top:1px solid #a58bb41c}.zw-reading dt{font-size:13px;color:#c8aed4;line-height:2}.zw-reading dd{margin:0;overflow-wrap:anywhere}.zw-reading article details{border-top:1px solid #a58bb425}.zw-reading a{color:#c9add7;text-decoration:underline;text-underline-offset:3px}@media(max-width:650px){.zw-reading header{display:block}.zw-reading dl>div{grid-template-columns:1fr;gap:4px}.zw-reading h4{font-size:15px}}
</style>

