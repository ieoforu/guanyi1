<script setup>
import {computed} from 'vue';
import {reviewFeixingChildhood} from '../ziweiFeixingChildhood.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,periods:Object});
const report=computed(()=>reviewFeixingChildhood(props.candidate,props.date,props.timeIndex,props.periods));
</script>
<template>
 <details class="zfc-child" aria-label="飞星少小限条件核对"><summary>少小限：夫妻原位与父母观察起点</summary>
  <p v-if="report.status==='held'" role="status">{{report.reason}}</p>
  <template v-else><p>{{report.reason}}</p><p>{{report.scope.date}}采用{{report.scope.effectiveDate}}；{{report.scope.dayNote}}</p><p>本次年龄核对：{{report.basis.age.formula}}。{{report.basis.age.rule}}</p><p>采用当前候选{{report.scope.bureau}}，首限{{report.scope.firstRange.join('—')}}岁，第二限{{report.scope.secondRange.join('—')}}岁；{{report.scope.directionText}}。这些年龄前提与作者少小限的观察宫位分开。</p>
   <template v-if="report.status==='ready'"><h5>本节少小限：本命夫妻（{{report.spouse.ganzhi}}）</h5><p>观察起点：本命父母（{{report.parent.ganzhi}}）。父母宫不因本节成为孩子的命宫，夫妻原位也不表示正在讨论婚姻事件。</p><p v-for="e in report.flights" :key="e.id">夫妻{{e.stem}}干：{{e.star}}化{{e.kind}} → 本命{{e.to}}（{{e.toBranch}}）。</p><h5>软件当前{{report.software.name||'阶段'}}另列</h5><p v-if="report.software.status==='held'" role="status">{{report.software.reason}}</p><template v-else><p>软件命宫在本命{{report.software.palace.name}}（{{report.software.palace.ganzhi}}）；{{report.software.samePalace?'原位恰好相同，范围及观察起点仍分开。':'两份观察原位不同，分别保留。'}}</p><p v-for="e in report.software.rows" :key="e.kind">{{e.star}}化{{e.kind}} → 本命{{e.natal.name}}（{{e.natal.branch}}）。</p></template></template>
  </template>
  <p class="zfc-note">{{report.boundary}}</p><p v-for="s in report.sources" :key="s.url" class="zfc-note">依据：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p>
 </details>
</template>
<style scoped>
.zfc-child{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfc-child summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zfc-child summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfc-child p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfc-child h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zfc-child .zfc-note{font-size:12px;color:#a68cb2}.zfc-child a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
