<script setup>
import {computed} from 'vue';
import {reviewFeixingLuJiMeeting} from '../ziweiFeixingLuJiMeeting.js';
const props=defineProps({graph:Object,branchIndex:Number});
const selected=computed(()=>props.graph.edges.find(e=>e.fromBranchIndex===props.branchIndex)?.from);
const r=computed(()=>reviewFeixingLuJiMeeting(props.graph,selected.value?{palaces:[selected.value]}:{}));
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
</script>
<template><details class="zf-lu-ji"><summary>禄与忌是否同曜：直接来源分别核对</summary><p v-if="r.status==='held'">{{r.reason}}</p><template v-else><p>本次保留{{selected||'全盘'}}作为直接来源或共同落点的关系。生年和禄转忌运输不作为本项的另一宫干来源。</p><p v-if="!r.matches.length">当前直接宫干范围未列出同宫同曜交会，不据此排除其他完整联系。</p><article v-for="m in r.matches" :key="m.id"><h5>{{m.star}} · {{m.landing}}</h5><p>{{route(m.lu)}}。</p><p>{{route(m.ji)}}。</p><ul><li>化禄来源{{m.groups.luFrom.name}}：{{m.groups.luFrom.label}}</li><li>化忌来源{{m.groups.jiFrom.name}}：{{m.groups.jiFrom.label}}</li><li>共同落点{{m.groups.landing.name}}：{{m.groups.landing.label}}</li></ul><p v-if="m.selfExits.length">本组含本宫自化出口，原边身份保留；出口及后续取舍另核，不由交会直接确定得失。</p></article><details v-if="r.samePalaceOtherStars.length"><summary>同宫异曜为何没有算作本项交会</summary><ul><li v-for="m in r.samePalaceOtherStars" :key="m.id">{{route(m.lu)}}；{{route(m.ji)}}。同宫但星曜不同，不替代同曜条件。</li></ul></details><p><a :href="r.source.url" target="_blank" rel="noopener noreferrer">{{r.source.title}}</a> · {{r.source.locator}}</p><p>我他分类另据：<a :href="r.classificationSource.url" target="_blank" rel="noopener noreferrer">{{r.classificationSource.title}}</a>。这里只显示分类，不新增事件判断。</p></template><p>{{r.boundary}}</p></details></template>
<style scoped>
.zf-lu-ji{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px;min-width:0}.zf-lu-ji summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zf-lu-ji p,.zf-lu-ji li{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zf-lu-ji article,.zf-lu-ji details{border-top:1px solid #ac89b82b;padding-top:10px;margin-top:15px}.zf-lu-ji h5{font-size:15px;font-weight:400;color:#dfc08d}.zf-lu-ji ul{padding-left:22px}.zf-lu-ji a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
