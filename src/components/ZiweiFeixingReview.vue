<script setup>
import {computed} from 'vue';
import ZiweiFeixingLuJiMeeting from './ZiweiFeixingLuJiMeeting.vue';
import ZiweiFeixingRoles from './ZiweiFeixingRoles.vue';
import ZiweiFeixingChain from './ZiweiFeixingChain.vue';
import ZiweiFeixingProfileLu from './ZiweiFeixingProfileLu.vue';
import {buildFeixingGraph,traceFeixingJi} from '../ziweiFeixing.js';
const props=defineProps({candidate:Object,branchIndex:Number,initialProfile:{type:String,default:'family'}});
const graph=computed(()=>buildFeixingGraph(props.candidate));
const trace=computed(()=>traceFeixingJi(graph.value,props.branchIndex));
const edges=computed(()=>graph.value.edges.filter(e=>e.fromBranchIndex===props.branchIndex));
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
</script>
<template>
 <section class="zf-review" aria-label="飞星网页教学复核"><header><p>独立来源 · 飞化路径</p><h4>从直接飞化，继续核对转忌。</h4></header><p>{{graph.basis||graph.reason}}</p><p class="zf-note">来源为张世贤网站的梁氏飞星教学；不等同于梁若瑜本人著作已逐页核定。下方使用网页十干表，上方仍显示当前排盘所选四化表。</p>
  <details v-if="graph.frame"><summary>当前本命的宫序与宫干</summary><p v-if="graph.frame.status==='held'" role="status">{{graph.frame.reason}}</p><template v-else><p>命宫在{{graph.frame.life.branch}}；十二宫由命宫沿地支逆序排列，宫干从{{graph.frame.tigerStem}}寅起顺排。以下沿地支子至亥列实际原位。</p><ul class="zf-frame"><li v-for="p in graph.frame.rows" :key="p.branchIndex">{{p.name}} · {{p.stem}}{{p.branch}}</li></ul><p v-if="graph.frame.year.status==='ready'">本盘已采用{{graph.frame.year.yearStem}}年干，对应{{graph.frame.year.expectedTigerStem}}寅；与当前寅首相同。</p><p v-else role="status">{{graph.frame.year.reason}}<template v-if="graph.frame.year.expectedTigerStem"> 已采用{{graph.frame.year.yearStem}}年干应起{{graph.frame.year.expectedTigerStem}}寅，当前为{{graph.frame.year.actualTigerStem}}寅。</template></p><p class="zf-note">{{graph.frame.boundary}}</p></template><p class="zf-note">借用盘面依据：<a :href="graph.frame.source.url" target="_blank" rel="noopener noreferrer">{{graph.frame.source.title}}</a> · {{graph.frame.source.locator}}。{{graph.frame.source.identity}}</p></details>
  <template v-if="graph.status==='ready'"><details><summary>网页十干表下，本宫四化去向</summary><p v-for="e in edges" :key="e.id">{{route(e)}}<span v-if="e.self"> · 本宫自化</span></p><p v-if="!graph.differences.length">本次所比较的宫干四化，与当前排盘采用的表相同。</p><p v-else v-for="d in graph.differences" :key="d.palace+d.kind">{{d.palace}}{{d.stem}}干化{{d.kind}}：网页表为{{d.reference}}，当前表为{{d.current}}。</p></details>
   <details><summary>逐步展开本宫的直接转忌路径</summary><p>从当前宫位化忌的落点，接着查该落点宫干的化忌去向。这里只连续查看直接去向，不把全部会入都当作已经成立的追忌。</p><p v-if="trace.status==='held'">{{trace.reason}}</p><ol><li v-for="(s,i) in trace.steps" :key="s.edge.id"><h5>第{{i+1}}步 · {{route(s.edge)}}</h5><p v-if="s.edge.self">本步为本宫自化，停止后续展开。</p><details><summary>查看此落点的其他会入与对宫事实</summary><p v-if="s.natal.length">按网页表的生年忌：{{s.natal.map(route).join('；')}}。</p><p v-else-if="!graph.natal.length">{{graph.frame?.year.status==='held'?graph.frame.year.reason:'生年四化资料不足，暂不复核生年忌。'}}</p><p v-else>按网页表的生年忌未落此宫。</p><p v-if="s.life.length">另见命宫化忌：{{s.life.map(route).join('；')}}。</p><p v-for="e in s.incoming" :key="e.id">其他宫干会入：{{route(e)}}。</p><p v-if="!s.incoming.length">未见其他宫干化忌直接入此落点。</p><p v-for="e in s.opposite" :key="e.id">对宫的直接会入：{{route(e)}}。</p><p class="zf-note">这是关系清单。体用选择、是否构成追忌、路径汇合与取舍仍需进一步核定，不在这里累加忌数。</p></details></li></ol><p class="zf-stop">{{trace.reason}}</p></details>
   <ZiweiFeixingLuJiMeeting :graph="graph" :branch-index="branchIndex"/><ZiweiFeixingChain :graph="graph" :branch-index="branchIndex"/><ZiweiFeixingProfileLu v-if="['career-achievement','study','family-background','earned-wealth'].includes(initialProfile)" :graph="graph" :profile-id="initialProfile"/><ZiweiFeixingRoles :graph="graph" :initial-profile="initialProfile"/><p class="zf-note">{{graph.boundary}}</p>
  </template><p class="zf-note">依据：<a v-for="s in graph.sources" :key="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a>。网页核对日期：2026-11-28。</p>
 </section>
</template>
<style scoped>
.zf-review .zf-frame{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));list-style:none;padding:0;gap:8px 16px}.zf-review .zf-frame li{padding:4px 0;font-size:14px;line-height:1.9;overflow-wrap:anywhere}.zf-review summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
.zf-review{border-top:1px solid #ad8bb936;padding:26px 0;margin-top:25px}.zf-review header>p{font-size:12px;color:#a88ab9;letter-spacing:.1em}.zf-review h4{font:400 24px/1.7 var(--serif);color:#e2c7e7;margin:10px 0}.zf-review p{font-size:14px;line-height:2;color:#b9a3c8;overflow-wrap:anywhere}.zf-review details{border-top:1px solid #ad8bb930;padding:8px 0;margin:15px 0}.zf-review summary{font-size:15px;line-height:1.9;color:#d1b3db;min-height:44px;padding:9px 0;cursor:pointer}.zf-review ol{padding-left:23px}.zf-review li{padding:10px 0;color:#a88ab8}.zf-review h5{font-size:14px;font-weight:400;line-height:2;color:#dfbd8c;margin:8px 0}.zf-review .zf-note{font-size:12px;color:#a38aae}.zf-review .zf-stop{color:#d1b186}.zf-review a{color:#c5a5d5;text-decoration:underline;text-underline-offset:3px;margin-right:12px}@media(max-width:650px){.zf-review h4{font-size:22px}.zf-review ol{padding-left:18px}.zf-review li{padding-left:0}}
</style>

