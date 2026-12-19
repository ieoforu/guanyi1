<script setup>
import {computed,ref,watch} from 'vue';
import {buildFeixingGraph} from '../ziweiFeixing.js';
import {readFeixingCareerPower} from '../ziweiFeixingCareer.js';
import {compareFeixingCareerCandidates} from '../ziweiFeixingCareerSensitivity.js';
import ZiweiCareerLuReading from './ZiweiCareerLuReading.vue';
const props=defineProps({candidate:Object,packet:Object});
const result=computed(()=>readFeixingCareerPower(buildFeixingGraph(props.candidate)));
const comparison=ref(null);
watch(()=>props.packet,()=>{comparison.value=null;});
function compare(){comparison.value=compareFeixingCareerCandidates(props.packet);}
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
const statusName=f=>f.status==='held'?(f.availableCount===0?'全部待核':f.differentAmongAvailable?'部分待核，已核部分有差异':'部分待核'):f.status==='same'?'一致':'存在差异';
</script>
<template>
 <ZiweiCareerLuReading :candidate="candidate" :packet="packet"/>
 <details class="zc-source" aria-label="事业化权课件条件核对"><summary>事业宫化权：按出处核对这一条联系</summary>
  <p class="zc-note">{{result.source.identity}}</p><p v-if="result.status==='held'" role="status">{{result.reason}}</p>
  <template v-else><p class="zc-path">{{route(result.edge)}}</p><p v-if="result.status==='source-held'" role="status">{{result.reason}}</p><p v-else>按本节传统象意，可从这一角度观察：{{result.rule.reading}}</p>
   <p v-if="result.exits.self">本条为官禄宫自化权，采用课件的自化小节；不以其他宫化权入官禄替代。</p><p v-if="result.exits.opposite">本条化入官禄对宫夫妻，保留对宫与对外呈现的阅读角度，不转作另一人的能力或意愿判断。</p><p v-if="result.exits.external">本条化入{{result.edge.to}}，课件列为向外呈现的联系。</p>
   <details><summary>成立条件与生年条件分别看</summary><ul><li>化出宫为本命官禄，化曜为权。</li><li>采用张世贤网页十干表，本条承化星为{{result.edge.star}}。</li><li>实际化入本命{{result.edge.to}}，对应出处小节“{{result.rule.locator}}”。</li></ul><p v-if="result.birth.status==='held'">{{result.birth.reason}}</p><template v-else><p>另核生年权：{{route(result.birth.edge)}}。</p><p>{{result.birth.matches?'生年权也落官禄，可另从工作主动性理解；与宫干权分开，不增加一份事件结论。':'生年权未落官禄，不套用本课件“生年权入事业”这一项。'}}</p></template><p class="zc-note">{{result.scope}}</p></details>
   <details><summary>同一承化星，还见哪些来源</summary><p v-for="f in result.coFacts" :key="f.id">{{f.scope==='birth'?'生年来源':'宫干来源'}} · {{route(f)}}</p><p v-if="!result.coFacts.length">已核资料中未见其他同星四化来源。</p><p v-if="result.birth.status==='held'">生年资料不足，以上仅列宫干来源。</p><p class="zc-note">这里列同星位置事实。禄权、科权或权忌怎样交会及取舍，仍须核对完整条件，不把同宫或同星自动变成加减后的结论。</p></details>
   <details><summary>此课件目前核对到哪些条件</summary><ul><li v-for="r in result.rules" :key="r.id">官禄化权入{{r.to}}：{{r.status==='held'?'正文不一致，解释暂缓':'已核对本节观察角度'}}。</li></ul><p class="zc-note">仅该课件的宫干化权条件；不代表事业全部四化、组合例外或年月应期均已完成。</p></details>
   <p class="zc-note">{{result.transferBoundary}}</p><p class="zc-note">{{result.basis}}</p><p class="zc-note">{{result.boundary}}</p>
  </template>
  <section v-if="packet?.candidates?.length>1" class="zc-sensitivity" aria-label="事业课件候选比较"><h5>出生候选会改变这条依据吗</h5><p class="zc-note">按同一课件与网页十干表逐份计算本命条件。与上方按所选日期比较的年月层次分别查看。</p><button type="button" @click="compare">比较事业课件条件</button><template v-if="comparison"><p>{{comparison.summary||comparison.reason}}</p><p class="zc-note" v-for="c in comparison.candidates" :key="c.id">{{c.label}}：{{c.time}} · {{c.policy}}</p><details v-for="f in comparison.facets" :key="f.key"><summary>{{f.name}} · {{statusName(f)}}</summary><p v-for="(v,i) in f.values" :key="v.candidateId">候选{{i+1}}：{{v.text}}</p></details><p class="zc-note">{{comparison.boundary}}</p></template></section>
  <p class="zc-note">出处：<a :href="result.source.url" target="_blank" rel="noopener noreferrer">{{result.source.title}}</a> · {{result.source.locator}}。</p>
 </details>
</template>
<style scoped>
.zc-source{border-block:1px solid #ae8dbe30;padding:9px 0;margin:26px 0}.zc-source summary{min-height:44px;padding:9px 0;cursor:pointer;font-size:15px;color:#d1b5dd}.zc-source p{font-size:15px;line-height:2;color:#bea7cc;overflow-wrap:anywhere}.zc-source .zc-path{font-size:17px;color:#e1bf90}.zc-source .zc-note{font-size:13px;color:#a58aaf}.zc-source details{border-top:1px solid #ae8dbe25;padding:8px 0;margin-top:19px}.zc-source ul{font-size:14px;line-height:1.9;color:#bba3c8;padding-left:22px}.zc-source li{margin:9px 0}.zc-source a{color:#cdb0d8;text-decoration:underline;text-underline-offset:3px}
.zc-sensitivity{padding:20px 0;border-top:1px solid #ae8dbe30;margin-top:20px}.zc-sensitivity h5{font-size:16px;font-weight:500;color:#d8bbdf;margin:0}.zc-sensitivity button{font:inherit;font-size:14px;color:#e2c7ed;background:#302038;border:1px solid #af8dbb55;border-radius:4px;min-height:44px;padding:8px 15px;cursor:pointer}.zc-sensitivity button:focus-visible{outline:2px solid #dfbf8f;outline-offset:3px}
</style>
