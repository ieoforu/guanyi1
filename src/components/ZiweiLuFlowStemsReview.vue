<script setup>
import {computed} from 'vue';
import {reviewLuFlowStems} from '../ziweiLuFlowStems.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,periods:Object});
const r=computed(()=>reviewLuFlowStems(props.candidate,props.date,props.timeIndex,props.periods));
</script>
<template><details class="zlf" aria-label="流月五虎与流时五鼠核对"><summary>月干与时干，按五虎五鼠另算一次</summary><p>{{r.source.distinction}}</p><p v-if="r.status==='held'" role="status">{{r.reason}}</p><template v-else><p>查询采用日{{r.effectiveDate}} · {{r.dayGanzhi}}日。{{r.yearNote}}</p><article v-for="row in r.rows" :key="row.name"><h5>{{row.name}}</h5><p v-if="row.status==='held'" role="status">{{row.reason||'软件干支资料不足，暂不判定一致或不同。'}}</p><p v-else>本节公式：{{row.reference}}<br>当前软件：{{row.software}}<br>{{row.agrees?'干支对应一致':'干支存在差异，分别保留'}}</p><p>{{row.rule}}</p></article><p>{{r.boundary}}</p></template><p>来源：<a :href="r.source.url" target="_blank" rel="noopener noreferrer">{{r.source.title}}</a>，{{r.source.locator}}。{{r.source.identity}}</p></details></template>
<style scoped>.zlf{margin-top:25px;border-top:1px solid #ad8bbd30;padding:10px 0}.zlf summary{min-height:44px;font-size:15px;line-height:1.9;padding:9px 0;color:#cdb1d9;cursor:pointer}.zlf p{font-size:13px;line-height:2;color:#b59cc3;overflow-wrap:anywhere}.zlf article{border-top:1px solid #ae8dbe25;padding:16px 0}.zlf h5{font-size:14px;font-weight:500;color:#daba8c;margin:0}.zlf a{color:#cdb1d9;text-decoration:underline;text-underline-offset:3px}</style>
