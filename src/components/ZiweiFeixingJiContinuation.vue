<script setup>
import {computed} from 'vue';
import {reviewFeixingJiContinuation} from '../ziweiFeixingJiContinuation.js';
const props=defineProps({graph:Object,roles:Object});
const report=computed(()=>reviewFeixingJiContinuation(props.graph,props.roles));
const route=e=>`${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
const stopLabel=state=>({self:'自化出口停止',repeated:'运输边重复停止','reused-donors':'来会来源已用','missing-natal':'生年参考待核','outside-scope':'仅范围外来忌','no-donor':'未见后续承接条件'}[state]||'逐项核对');
</script>
<template>
 <details class="zfj-renewal" aria-label="再度转忌承接条件核对"><summary>初转以后，凭什么继续转忌</summary>
  <p>{{report.reason}}</p><template v-if="report.status!=='held'">
   <p>体宫{{report.body.name}}；本次相关用宫{{report.uses.map(p=>p.name).join('、')}}。每个起点分别检查；生年忌、命宫忌另作参考，其他宫干入边只列范围外。</p>
   <details v-for="p in report.paths" :key="p.id"><summary>{{p.label}} · {{stopLabel(p.stop)}}</summary>
    <p>起始关系：{{route(p.initial)}}<template v-if="p.initial.self">；自化只作出口，不登记独立来源</template>。</p>
    <article v-for="(s,i) in p.steps" :key="i"><h5>{{s.name}}（{{s.branch}}） · {{s.gate==='first-transfer'?'初转检查':'再度转忌检查'}}</h5><p>{{s.text}}</p>
     <p>{{s.transported?(s.transport.self?'本宫停止出口':'本步实际运输'):'未继续采用的下一条关系'}}：{{route(s.transport)}}。</p>
     <details><summary>本点直接来忌与范围外入边</summary>
      <p v-for="d in s.donors" :key="d.edge.id">{{d.label}}：{{route(d.edge)}}。{{d.reused?'已用作起点、来会或运输，不作为新的承接来源。':'本步新来会，保留此原始身份。'}}</p>
      <p v-if="!s.donors.length">本落点未核到范围内的非自化直接来忌。</p>
      <p v-for="e in s.outside" :key="e.id">范围外：{{route(e)}}；不借它延长本次路径。</p>
      <p v-for="e in s.usedTransport" :key="e.id">已走过的运输关系：{{route(e)}}；保留经过，不新增来会来源。</p>
      <p v-for="e in s.selfExits" :key="e.id">本宫自化出口：{{route(e)}}；不增加独立来源。</p>
      <p v-if="report.scope.natalStatus==='held'">生年资料不足，不能将当前清单当作已核无生年来忌。</p>
     </details>
    </article>
    <p>{{p.reason}}</p><details><summary>本起点保留的原始身份</summary><p v-for="e in p.origins" :key="e.id">{{route(e)}}。</p><p v-if="!p.origins.length">本起点只列自化出口，没有登记非自化原始来忌。</p><p>运输宫不会仅因承担下一段关系而新增来源；不同起点的清单不合计强弱。</p></details>
   </details>
  </template><p class="zfj-note">{{report.boundary}}</p><p v-for="s in report.sources" :key="s.url" class="zfj-note">依据：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p>
 </details>
</template>
<style scoped>
.zfj-renewal{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfj-renewal summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zfj-renewal summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfj-renewal p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfj-renewal h5{font-weight:400;font-size:14px;line-height:1.9;color:#dfc08d;margin:15px 0 8px}.zfj-renewal article,.zfj-renewal details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zfj-renewal .zfj-note{font-size:12px;color:#a68cb2}.zfj-renewal a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
