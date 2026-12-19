<script setup>
import {computed} from 'vue';
import {reviewWangRelationshipPairs} from '../ziweiWangRelationshipPairs.js';
import {wangReferencedPairMemberText} from '../ziweiWangReferencedPairs.js';
const props=defineProps({chart:Object,branchIndex:Number});
const report=computed(()=>reviewWangRelationshipPairs(props.chart,props.branchIndex));
</script>
<template>
 <details v-if="report.status!=='not-applicable'" class="zrp" aria-label="关系宫位的对星单见核对"><summary>关系宫位的对星：只见一颗，还是两星齐见</summary>
  <p v-if="report.status==='held'">{{report.reason}}</p><template v-else><p>以{{report.anchor.name}}（{{report.anchor.ganzhi}}）为入口，检查本宫与三方四正；范围中的空宫逐宫核对完整对宫参照。原位清楚但没有进入本范围，与资料缺失分别显示。</p>
   <article v-for="r in report.rows" :key="r.id"><h5>{{r.stars.join('、')}} · {{r.label}}</h5><p>{{r.reason}}</p>
    <ul><li v-for="s in r.members" :key="s.name">{{wangReferencedPairMemberText(s)}}<small v-if="s.brightness||s.mutagen">{{[s.brightness?'原星庙旺：'+s.brightness:'',s.mutagen?'生年化'+s.mutagen:''].filter(Boolean).join('；')}}。</small></li></ul>
    <p v-if="r.missingStars.length">清单缺少：{{r.missingStars.join('、')}}；不视为只见另一颗。</p><p v-if="r.duplicateStars.length">位置重复：{{r.duplicateStars.join('、')}}；不任选一颗作为对应。</p>
   </article>
  </template><p>{{report.boundary}}</p><p>依据：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a>，PDF第134、136页；范围与空宫路径另据第107—108、116—118页，与印本版次对应未核。</p>
 </details>
</template>
<style scoped>
.zrp{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:18px;min-width:0}.zrp summary{min-height:44px;padding:10px 0;color:#cbb0d7;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zrp p,.zrp li{font-size:14px;color:#b6a0c3;line-height:2;overflow-wrap:anywhere}.zrp h5{font-size:15px;font-weight:500;color:#dfc6e6;margin:0;line-height:1.9;overflow-wrap:anywhere}.zrp article{border-top:1px solid #ad8bb925;padding:15px 0}.zrp ul{padding-left:20px}.zrp small{display:block;font-size:13px;color:#a58bb2}.zrp a{color:#cbb0d7;text-decoration:underline}
</style>
