<script setup>
import {computed} from 'vue';
import ZiweiFeixingOppositeSides from './ZiweiFeixingOppositeSides.vue';
import {reviewFeixingContactKinds} from '../ziweiFeixingContactKinds.js';
const props=defineProps({graph:Object,roles:Object});
const report=computed(()=>reviewFeixingContactKinds(props.graph,props.roles));
const route=e=>`${e.from} → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
const sourceLabels=ids=>ids.map(id=>report.value.origins.find(o=>o.id===id)?.labels.join('／')||id).join('；');
const checkedPath=(p,k)=>p.edgeIds.map(id=>k.checkedEdges.find(e=>e.id===id)).filter(Boolean).map(route).join('；');
</script>
<template>
 <details class="zfc-kinds"><summary>先看图上位置与自化出口</summary><p v-if="report.status==='held'">{{report.reason}}</p><template v-else>
  <p>体宫{{report.body.name}}（{{report.body.branch}}）；用宫{{report.uses.map(p=>p.name+'（'+p.branch+'）').join('、')}}。选宫范围与来源身份分别保留。</p><p>以下先列图上直接路径的位置，尚未按再转门槛裁剪；本次条件允许的体用归属，请另展开“先停在条件允许处，再查体用归属”。</p>
  <article v-for="k in report.kinds" :key="k.id"><h5>{{k.title}} <span>{{k.state==='met'?'位置条件已列出':k.state==='held'?'资料待核':'本范围未列出'}}</span></h5><p>{{k.explanation}}</p><details v-for="m in k.matches" :key="m.id"><summary>{{m.text}}</summary><p>保留的原始来源：{{sourceLabels(m.originIds)}}。</p><ZiweiFeixingOppositeSides v-if="m.condition.originArrivals" :match="m" :origins="report.origins"/><template v-else><p v-for="e in m.edges" :key="e.id">{{route(e)}}。</p></template></details><details><summary>本项实际检查的路径</summary><p v-for="p in k.coverage.paths" :key="p.originId">{{p.role}}：{{checkedPath(p,k)}}。</p><p v-if="k.coverage.natalStatus==='held'">生年来源不足，已核路径与待补部分分别保留。</p><p v-if="typeof k.coverage.bodySelfExit==='boolean'">体宫自化出口：{{k.coverage.bodySelfExit?'有此标记，出口不新增来源':'未见此标记'}}。</p></details><p class="zfc-note">{{k.locator}}</p></article>
  <details v-if="report.initialOpposites.length"><summary>起始边直入对宫，是否另有坐忌</summary><article v-for="x in report.initialOpposites" :key="x.edge.id"><p>{{route(x.edge)}}。</p><p>{{x.text}}</p><p v-for="e in x.seats" :key="e.id">起点已有入边：{{route(e)}}。</p></article></details>
  <p class="zfc-note">{{report.boundary}}</p><p v-for="s in report.sources" :key="s.title" class="zfc-note">来源：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p>
 </template></details>
</template>
<style scoped>
.zfc-kinds{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfc-kinds summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zfc-kinds summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfc-kinds p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfc-kinds h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zfc-kinds h5 span{display:block;font-size:13px;color:#b39ac2;margin-top:5px}.zfc-kinds details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zfc-kinds article{border-top:1px solid #ac89b822;padding:10px 0}.zfc-kinds .zfc-note{font-size:12px;color:#a68cb2}.zfc-kinds a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>

