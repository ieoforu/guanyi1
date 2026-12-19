<script setup>
import {computed} from 'vue';
import {reviewLuSmallLimit} from '../ziweiLuSmallLimit.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,periods:Object});
const r=computed(()=>reviewLuSmallLimit(props.candidate,props.date,props.timeIndex,props.periods));
</script>
<template><details class="zsl" aria-label="小限起宫与顺逆核对"><summary>小限怎样起宫，与童限有何不同</summary><p>{{r.source.distinction}}</p><p v-if="r.status==='held'" role="status">{{r.reason}}</p><template v-else><p>当前虚岁{{r.age}}，本命采用{{r.formula.birthBranch}}年支。一岁从{{r.formula.start}}宫起，{{r.formula.rule}}</p><p>本节公式：{{r.reference.branch}}位 · 本命{{r.reference.name}} {{r.reference.ganzhi}}<br>当前软件：{{r.software?r.software.branch+'位 · 本命'+r.software.name+' '+r.software.ganzhi:'小限原位资料缺失'}}<br>{{r.software?(r.agrees?'原位对应一致':'原位存在差异，分别保留'):'暂不判定一致或不同'}}</p><p>{{r.ageNote}}</p><p>{{r.boundary}}</p></template><p>{{r.source.identity}} 来源：<a :href="r.source.url" target="_blank" rel="noopener noreferrer">{{r.source.title}}</a>，{{r.source.locator}}。</p></details></template>
<style scoped>.zsl{margin-top:25px;border-top:1px solid #ad8bbd30;padding:10px 0}.zsl summary{min-height:44px;font-size:15px;line-height:1.9;padding:9px 0;color:#cdb1d9;cursor:pointer}.zsl p{font-size:13px;line-height:2;color:#b59cc3;overflow-wrap:anywhere}.zsl a{color:#cdb1d9;text-decoration:underline;text-underline-offset:3px}</style>
