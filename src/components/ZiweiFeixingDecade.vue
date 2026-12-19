<script setup>
import {ref,computed,watch} from 'vue';
import {reviewFeixingDecade} from '../ziweiFeixingDecade.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,periods:Object});
const report=computed(()=>reviewFeixingDecade(props.candidate,props.date,props.timeIndex,props.periods)),selectedName=ref('命宫');
watch(()=>[props.candidate,props.date,props.timeIndex],()=>{selectedName.value='命宫';});
const selected=computed(()=>report.value.rows.find(p=>p.decadeName===selectedName.value));
</script>
<template>
 <details class="zfd" aria-label="飞星大限宫序与原位宫干核对"><summary>大限论事宫：顺逆、年龄前提与原位宫干</summary>
  <p :role="report.status==='held'?'status':undefined">{{report.reason}}</p><template v-if="report.status==='ready'">
   <p>{{report.scope.effectiveDate}} · 采用虚岁{{report.scope.age}} · {{report.scope.bureau}} · {{report.scope.directionText}}。起运年龄沿当前候选，未另定作者历法。</p>
   <p>{{report.scope.dayNote}}</p><details><summary>按当前前提另排的大限十二宫</summary><p v-for="p in report.rows" :key="p.decadeName">大限{{p.decadeName}} → 本命{{p.natal.name}}（{{p.natal.ganzhi}}）。</p></details>
   <label>选择大限论事宫<select v-model="selectedName"><option v-for="p in report.rows" :key="p.decadeName" :value="p.decadeName">大限{{p.decadeName}} · 本命{{p.natal.name}}</option></select></label>
   <article v-if="selected"><h5>大限{{selected.decadeName}} · 本命{{selected.natal.name}}（{{selected.natal.ganzhi}}）</h5><p v-for="e in selected.flights" :key="e.id">{{e.stem}}原位宫干：{{e.star}}化{{e.kind}} → 本命{{e.to}}（{{e.toBranch}}）／大限{{e.decadeTo}}。</p></article>
   <article><h5>软件大限命宫四化（当前所选表）</h5><p v-if="report.software.status==='held'" role="status">{{report.software.reason}}</p><template v-else><p v-for="e in report.software.rows" :key="e.kind">{{report.origin.natal.stem}}宫干：{{e.star}}化{{e.kind}} → 本命{{e.natal.name}}（{{e.natal.branch}}）／大限{{e.decadePalace}}。</p><p>{{report.software.sameStars?'两份大限命宫承化星相同，规则身份仍分别保留。':'大限命宫网页表与软件表存在承化星差异，分别保留。'}}</p></template></article>
  </template><p class="zfd-note">{{report.boundary}}</p><p v-for="s in report.sources" :key="s.url" class="zfd-note">依据：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p>
 </details>
</template>
<style scoped>
.zfd{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfd summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zfd summary:focus-visible,.zfd select:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfd p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfd h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zfd article,.zfd details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zfd label{display:grid;gap:8px;font-size:14px;color:#cbb0d5;margin-top:20px}.zfd select{font:inherit;min-height:44px;max-width:100%;width:100%;background:#17101f;color:#e0cbe6;border:1px solid #b192bf50;padding:8px 10px;border-radius:4px}.zfd .zfd-note{font-size:12px;color:#a68cb2}.zfd a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
