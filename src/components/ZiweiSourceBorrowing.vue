<script setup>
import {computed} from 'vue';
import {reviewWangBorrowing} from '../ziweiWangBorrowing.js';
const props=defineProps({chart:Object,branchIndex:Number});
const report=computed(()=>reviewWangBorrowing(props.chart,props.branchIndex));
const labels={main:'十四主星',support:'辅星',other:'其他已排星曜'};
const text=ss=>ss.map(s=>s.name+(s.mutagen?'化'+s.mutagen:'')+(s.brightness?'（'+s.brightness+'）':'')).join('、')||'本组未排星曜';
</script>
<template>
 <details class="zw-borrow"><summary>空宫如何参照对宫：展开完整路径</summary>
  <p v-if="report.status==='held'">{{report.reason}}</p><template v-else><p>本宫及其三方四正逐宫核对。有主星的宫位保留本宫星系；空宫同时列出本宫已有星曜与对宫参照，来源位置分开显示。</p>
   <article v-for="r in report.rows" :key="r.target.branchIndex"><h5>{{r.relation}} · {{r.target.name}}（{{r.target.ganzhi}}）<small>{{r.empty?'无十四主星':'有十四主星'}}</small></h5>
    <p v-if="!r.empty">本宫已有主星，本节不额外生成对宫借星路径。</p>
    <template v-else><p v-if="r.status==='held'">对宫也未提供十四主星，参照资料不足。</p><template v-else><p class="zw-borrow-from">参照来源：{{r.reference.name}}（{{r.reference.ganzhi}}），星曜仍位于该宫。</p><dl><div v-for="(label,group) in labels" :key="group"><dt>{{label}}</dt><dd>{{text(r.borrowed.filter(s=>s.group===group))}}</dd></div></dl></template><details><summary>本宫自身已有的辅星、杂曜</summary><p>{{text(r.own.filter(s=>s.group!=='main'))}}</p></details></template>
   </article>
   <details><summary>同一星曜经不同路径出现时如何合并</summary><p>按原宫位与星曜合并，只保留一份位置事实。以下列出本次出现多条路径的星曜：</p><p v-for="s in report.evidence.filter(s=>s.routes.length>1)" :key="s.sourceBranchIndex+':'+s.group+':'+s.name">{{s.name}}原在{{s.sourcePalace}}（{{s.sourceBranch}}）：{{s.routes.map(r=>r.targetPalace+'（'+r.targetBranch+'）'+(r.kind==='own'?'本宫已有':'对宫参照')).join('；')}}。</p><p v-if="!report.evidence.some(s=>s.routes.length>1)">本范围未出现多条路径指向同一星曜的情况。</p></details><p>{{report.boundary}}</p></template>
  <p class="zw-borrow-source">依据：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a>，PDF 第116—118页。仅实现位置参照；书目版次及完整事件规则仍待核定。</p>
 </details>
</template>
<style scoped>
.zw-borrow{border-top:1px solid #ae8cbd35;margin-top:20px;padding:8px 0}.zw-borrow summary{min-height:44px;padding:10px 0;cursor:pointer;color:#cbb0d7;font-size:15px;line-height:1.8}.zw-borrow article{padding:18px 0;border-top:1px solid #ad8bb925}.zw-borrow h5{font-size:15px;line-height:1.9;font-weight:500;color:#d9c0e2;margin:0}.zw-borrow h5 small{display:block;font-size:12px;color:#a68aaf;font-weight:400}.zw-borrow p,.zw-borrow dd{font-size:14px;line-height:2;color:#b6a1c4}.zw-borrow .zw-borrow-from{color:#d5b78d}.zw-borrow dl>div{display:grid;grid-template-columns:120px 1fr;gap:14px;padding:10px 0}.zw-borrow dt{color:#c2a7ce;font-size:13px;line-height:2}.zw-borrow dd{margin:0;overflow-wrap:anywhere}.zw-borrow details{border-top:1px solid #ae8cbd25}.zw-borrow .zw-borrow-source{font-size:12px;color:#a58aaf}.zw-borrow a{color:#cbb0d7;text-decoration:underline;text-underline-offset:3px}@media(max-width:650px){.zw-borrow dl>div{grid-template-columns:1fr;gap:3px}}
</style>
