<script setup>
import {computed} from 'vue';
import {reviewZiweiRangeCoverage} from '../ziweiRangeCoverage.js';
const props=defineProps({packet:Object});
const coverage=computed(()=>props.packet?.rangeCoverage),segments=computed(()=>coverage.value?.clockSegments);
const review=computed(()=>reviewZiweiRangeCoverage(coverage.value,props.packet?.input?.rangeEnd?{start:props.packet.input.wallTime||props.packet.input.date+'T'+props.packet.input.time,end:props.packet.input.rangeEnd}:undefined));
const complete=computed(()=>review.value.status==='ready');
const count=kind=>segments.value.filter(s=>s.kind===kind).reduce((n,s)=>n+s.samples,0);
const label=kind=>({single:'单一钟表对应',multiple:'重复钟表对应',gap:'无对应钟表时刻'})[kind];
const fmt=s=>typeof s==='string'?s.replace('T',' '):'—';
</script>
<template>
 <details v-if="coverage" class="zrc" aria-label="出生钟表范围的采样覆盖"><summary>核对原钟表范围的采样覆盖 · {{coverage.samples}}个采样点</summary><p>原记录范围：{{fmt(coverage.start)}} 至 {{fmt(coverage.end)}}。以下只核钟表时间对应关系；换日与安星产生的出生候选另行列出。</p>
  <template v-if="complete"><p>单一对应 {{count('single')}} 点；重复对应 {{count('multiple')}} 点；无对应时刻 {{count('gap')}} 点。重复对应的同一个采样点保留两个绝对时刻，不计作两个采样点。</p><ol><li v-for="s in segments" :key="s.start"><strong>{{label(s.kind)}}</strong><p>{{fmt(s.start)}}<template v-if="s.end!==s.start"> 至 {{fmt(s.end)}}</template> · {{s.samples}}个采样点</p><p v-if="s.recordOffsets.length">记录偏移：{{s.recordOffsets.map(o=>'UTC'+o).join('、')}}</p><p v-else>这些采样点未生成候选盘，请核实原钟表记录。</p></li></ol></template>
  <p v-else role="status">本次{{review.reason}}</p>
  <p>采样通常每分钟一次，并额外核对范围末端；上列起止是实际被检查的采样点，不表示逐秒覆盖。数量不是出生概率，也不能用候选数量确认真实出生时刻。</p>
 </details>
</template>
<style scoped>
.zrc{min-width:0;margin:22px 0;border-block:1px solid #ae8dbe35;padding:8px 0}.zrc summary{font-size:15px;line-height:1.9;color:#d2b4dc;min-height:44px;padding:10px 0;cursor:pointer;overflow-wrap:anywhere}.zrc p,.zrc li{font-size:13px;line-height:2;color:#bca4c8;overflow-wrap:anywhere}.zrc strong{font-weight:500;color:#dec08c}.zrc ol{padding-left:22px}.zrc li{padding:8px 0;border-top:1px solid #b49ac026}.zrc p{margin:7px 0}.zrc summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
