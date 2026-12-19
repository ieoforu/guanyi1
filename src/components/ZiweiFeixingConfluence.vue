<script setup>
import {computed} from 'vue';
import {reviewFeixingConfluence} from '../ziweiFeixingConfluence.js';
const props=defineProps({graph:Object,roles:Object});
const report=computed(()=>reviewFeixingConfluence(props.graph,props.roles));
const labels=origins=>origins.map(o=>o.labels.join('／')).join('；');
const route=e=>`${e.from}${e.fromBranch?'（'+e.fromBranch+'）':''}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
</script>
<template>
 <details class="zf-confluence"><summary>来源与转运分开核对：在哪里相遇</summary><p>同一来源经过多个宫位，仍保留原来的来源身份。下列整理仅依据当前直接路径，用于复查来源及路段，尚不等同于完整追忌判法。</p><p v-if="report.status==='held'">{{report.reason}}</p><template v-else>
  <p v-for="w in report.warnings" :key="w">资料提示：{{w}}</p><details><summary>本次纳入的原始来源及停止原因</summary><article v-for="o in report.origins" :key="o.id"><h5>{{o.labels.join('／')}}</h5><p>原始关系：{{route(o.edge)}}。</p><p>{{o.stop}}</p></article></details>
  <details v-if="report.selfExits.length"><summary>自化忌只作停止出口，不新增来源</summary><article v-for="x in report.selfExits" :key="x.edge.id"><p>{{route(x.edge)}}。</p><p v-if="x.labels.length">本宫角色：{{x.labels.join('／')}}；该自化关系不另列为独立汇入来源。</p><p v-if="x.origins.length">到达该出口的原始来源：{{labels(x.origins)}}。到此停止，保留原来源身份。</p><p v-else>本次未纳入其他来源到达此出口；不由此排除完整追忌中的其他联系。</p></article></details><h5>相同落点的来源</h5><p v-for="n in report.junctions" :key="n.branchIndex">{{n.name}}（{{n.branch}}）：{{labels(n.origins)}}。</p><p v-if="!report.junctions.length">本次直接路径未见不同来源到达同一落点。</p>
  <details><summary>对宫两侧的来源是否重叠</summary><article v-for="(p,i) in report.opposites" :key="i"><h5>{{p.left.name}}（{{p.left.branch}}）／{{p.right.name}}（{{p.right.branch}}）</h5><p>前一侧：{{labels(p.left.origins)}}。</p><p>后一侧：{{labels(p.right.origins)}}。</p><p v-if="p.shared.length">两侧共有：{{labels(p.shared)}}。这些共有来源不因跨过对宫而变成新增来源。</p><p v-if="!p.independent">这里只见同一来源先后到达两侧，不能据此认定为两路独立会入。</p><p v-else>两侧包含不同来源；这里只列位置及来源，是否构成完整串连仍需结合体用规则。</p></article><p v-if="!report.opposites.length">本次未见已纳入来源分别到达对宫两侧。</p></details>
  <details><summary>哪些转运路段被共同使用</summary><article v-for="s in report.segments.filter(s=>s.originIds.length>1)" :key="s.edge.id"><p>{{route(s.edge)}}。</p><p>沿此路段继续的来源：{{labels(s.origins)}}。这条路段仅保留一次，不按经过次数增加来源。</p></article><p v-if="!report.segments.some(s=>s.originIds.length>1)">本次没有共同使用的转运路段。</p></details>
  <details v-if="report.excluded.length"><summary>其他来源为何未纳入这次整理</summary><p v-for="(o,i) in report.excluded" :key="i">{{o.label}}：{{o.reason}}</p></details><p class="zf-confluence-note">{{report.boundary}}</p><p class="zf-confluence-note">来源：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a> · {{report.source.locator}}。{{report.source.identity}}</p>
 </template></details>
</template>
<style scoped>
.zf-confluence{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zf-confluence summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer}.zf-confluence p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zf-confluence h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zf-confluence details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zf-confluence article{border-top:1px solid #ac89b822;padding:10px 0}.zf-confluence .zf-confluence-note{font-size:12px;color:#a68cb2}
</style>
