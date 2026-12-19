<script setup>
import {computed} from 'vue';
import {reviewFeixingTiming} from '../ziweiFeixingTiming.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,periods:Object});
const r=computed(()=>reviewFeixingTiming(props.candidate,props.date,props.timeIndex,props.periods));
const landing=p=>`${p.branch} · 本命${p.name}（${p.ganzhi}）`;
</script>
<template><details class="zft" aria-label="飞星资料月日时公式核对"><summary>另核飞星资料的月、日、时位置</summary><p v-if="r.status==='held'" role="status">{{r.reason}}</p><template v-else><p>查询{{r.scope.queryDate}}，采用{{r.scope.effectiveDate}} · {{r.scope.month}}月{{r.scope.day}}日{{r.scope.leap?'（闰月）':''}}。{{r.basis.dayNote}}</p><p>{{r.scope.yearBoundary}}（{{r.scope.yearGanzhi}}）；本命寅宫为{{r.scope.tiger.name}}，以流年同名宫所在的本命{{r.scope.firstMonth.name}}（{{r.scope.firstMonth.ganzhi}}）起正月。</p><article v-for="row in r.rows" :key="row.key"><h5>{{row.label}}位置</h5><p v-if="row.referenceStatus==='held'" role="status">{{row.reason}}</p><template v-else><p>本节公式：{{landing(row.referenceLanding)}}。</p><p v-if="row.comparisonStatus==='ready'">当前软件：{{landing(row.softwareLanding)}}。{{row.agrees?'位置相同':'位置不同，分别保留'}}。</p><p v-else role="status">{{row.reason}}</p><p>{{row.rule}}</p></template><p class="zft-note">公式依据：<a :href="row.source.url" target="_blank" rel="noopener noreferrer">{{row.source.title}}</a> · {{row.source.locator}}。</p></article><p class="zft-note">{{r.boundary}}</p></template><p v-for="s in r.sources" :key="s.id" class="zft-note">{{s.identity}}</p></details></template>
<style scoped>
.zft{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zft summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zft summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zft p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zft h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zft article{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zft .zft-note{font-size:12px;color:#a68cb2}.zft a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
