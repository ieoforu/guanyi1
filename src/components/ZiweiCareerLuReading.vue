<script setup>
import {computed,ref,watch} from 'vue';
import {buildFeixingGraph} from '../ziweiFeixing.js';
import {readFeixingCareerLu} from '../ziweiFeixingCareerLu.js';
import {compareFeixingCareerLuCandidates} from '../ziweiFeixingCareerLuSensitivity.js';
const props=defineProps({candidate:Object,packet:Object});
const result=computed(()=>readFeixingCareerLu(buildFeixingGraph(props.candidate))),comparison=ref(null);
watch(()=>props.packet,()=>{comparison.value=null;});
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
const statusName=f=>f.status==='held'?(f.availableCount===0?'全部待核':f.differentAmongAvailable?'部分待核，已核部分有差异':'部分待核'):f.status==='same'?'一致':'存在差异';
</script>
<template>
 <details class="zcl-source" aria-label="事业化禄课件条件核对"><summary>事业宫化禄：落点、来源与转运分别看</summary>
  <p class="zcl-note">{{result.source.identity}}</p><p v-if="result.status==='held'" role="status">{{result.reason}}</p>
  <template v-else><p class="zcl-path">{{route(result.edge)}}</p><p>本节传统观察角度：{{result.rule.angle}}。</p>
   <p v-if="result.exits.self">本条为官禄自化禄，采用出处的自化小节，留意表现的持续与变化。</p><p v-else-if="result.exits.opposite">本条入官禄对宫夫妻。保留工作对外呈现的角度，不据此判断配偶或婚外关系。</p><p v-else-if="result.exits.external">本条化入{{result.edge.to}}，课件列为工作向外呈现的联系。</p>
   <details><summary>成立条件与生年禄分别看</summary><ul><li>化出为本命官禄宫干，化曜为禄；没有代入流年禄。</li><li>网页十干表承化星为{{result.edge.star}}，实际落本命{{result.edge.to}}。</li><li>对应出处小节：{{result.rule.locator}}。</li></ul><p v-if="result.birth.status==='held'">{{result.birth.reason}}</p><template v-else><p>另核生年禄：{{route(result.birth.edge)}}。</p><p>{{result.birth.matches?'生年禄另落官禄，保留该来源；不与宫干禄合成职业成就或收入判断。':'生年禄未落官禄，不套用本课件生年禄入事业一项。'}}</p></template></details>
   <details><summary>事业禄转忌：同曜来源与停止条件</summary><p>从上列官禄宫干禄出发。以下忌边只作这条禄的运输关系，不新增凶忌来源。</p><p v-if="result.trace.initialPowers.length">起点同曜宫干权：{{result.trace.initialPowers.map(route).join('；')}}。先有禄，再列追权观察。</p>
    <ol><li v-for="(s,i) in result.trace.steps" :key="s.edge.id"><h5>转运{{i+1}} · {{route(s.edge)}}</h5><p v-if="s.donors.length">同曜禄：<span v-for="d in s.donors" :key="d.edge.id">{{route(d.edge)}} · {{d.kind}}{{d.reused?'（已查看）':''}}；</span></p><p v-else>未见已核同曜禄，不以同宫其他星曜的禄继续。</p><p v-if="s.powers.length">有禄来会后的同曜宫干权：{{s.powers.map(route).join('；')}}。</p><p v-if="s.excludedLu.length" class="zcl-note">同宫不同曜的禄未纳入：{{s.excludedLu.map(route).join('；')}}。</p><p v-if="s.exits.self">本步自化忌，列出来源后停止。</p><p v-else-if="s.exits.opposite">本步化入其对宫，保留出口位置事实。</p></li></ol>
    <p class="zcl-path">{{result.trace.reason}}</p><p v-if="result.trace.status==='partial'" role="status">{{result.trace.natalReason}}完整来源汇集仍待核。</p><p class="zcl-note">{{result.trace.boundary}}</p><p class="zcl-note">路径出处：<a :href="result.trace.source.url" target="_blank" rel="noopener noreferrer">{{result.trace.source.title}}</a> · {{result.trace.source.locator}}。</p>
   </details>
   <details><summary>本节已核的十二个落宫条件</summary><ul><li v-for="r in result.rules" :key="r.id">{{r.locator}} · {{r.angle}}。</li></ul><p class="zcl-note">这里只提供每个落点的一项阅读角度；未采用原课件的具体行业、收入、升迁或感情结果断语。禄权科忌复合取舍未因此核齐。</p></details>
   <p class="zcl-note">{{result.basis}}</p><p class="zcl-note">{{result.boundary}}</p>
  </template>
  <section v-if="packet?.candidates?.length>1" aria-label="事业禄候选比较"><h5>出生候选会改变事业禄依据吗</h5><button type="button" @click="comparison=compareFeixingCareerLuCandidates(packet)">比较事业禄条件</button><template v-if="comparison"><p>{{comparison.summary||comparison.reason}}</p><p class="zcl-note" v-for="c in comparison.candidates" :key="c.id">{{c.label}}：{{c.time}} · {{c.policy}}</p><details v-for="f in comparison.facets" :key="f.key"><summary>{{f.name}} · {{statusName(f)}}</summary><p v-for="(v,i) in f.values" :key="v.candidateId">候选{{i+1}}：{{v.text}}</p></details><p class="zcl-note">{{comparison.boundary}}</p></template></section>
  <p class="zcl-note">条件出处：<a :href="result.source.url" target="_blank" rel="noopener noreferrer">{{result.source.title}}</a> · {{result.source.locator}}。</p>
 </details>
</template>
<style scoped>
.zcl-source{border-block:1px solid #ae8dbe30;padding:9px 0;margin:26px 0}.zcl-source summary{min-height:44px;padding:9px 0;cursor:pointer;font-size:15px;line-height:1.9;color:#d1b5dd}.zcl-source p{font-size:15px;line-height:2;color:#bea7cc;overflow-wrap:anywhere}.zcl-source .zcl-path{font-size:17px;color:#e1bf90}.zcl-source .zcl-note{font-size:13px;color:#a58aaf}.zcl-source details,.zcl-source section{border-top:1px solid #ae8dbe25;padding:8px 0;margin-top:19px}.zcl-source ul,.zcl-source ol{font-size:14px;line-height:1.9;color:#bba3c8;padding-left:22px}.zcl-source li{margin:15px 0}.zcl-source h5{font-size:15px;font-weight:500;line-height:1.9;color:#dec090;overflow-wrap:anywhere}.zcl-source a{color:#cdb0d8;text-decoration:underline;text-underline-offset:3px}.zcl-source button{font:inherit;font-size:14px;color:#e2c7ed;background:#302038;border:1px solid #af8dbb55;border-radius:4px;min-height:44px;padding:8px 15px;cursor:pointer}.zcl-source :focus-visible{outline:2px solid #dfbf8f;outline-offset:3px}
</style>
