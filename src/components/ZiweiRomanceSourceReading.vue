<script setup>
import {computed,ref} from 'vue';
import {buildFeixingGraph} from '../ziweiFeixing.js';
import {readFeixingRomance} from '../ziweiFeixingRomance.js';
const props=defineProps({candidate:Object});
const from=ref('命宫'),result=computed(()=>readFeixingRomance(buildFeixingGraph(props.candidate),from.value));
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
</script>
<template>
 <details class="zl-source" aria-label="感情主题禄路径核对"><summary>关系中的禄：区分起点、落点与转运</summary><p class="zl-note">单人本命盘 · 张世贤网页课件条件核对。来源中的有限象意在此作为观察角度，不当作另一人的真实资料或关系结果。</p><label>从哪一宫出发<select v-model="from"><option value="命宫">命宫：由自身出发</option><option value="夫妻">夫妻：由关系主题出发</option></select></label>
  <p v-if="result.status==='held'" role="status">{{result.reason}}</p><template v-else><p class="zl-path">{{route(result.edge)}}</p><p v-if="result.angle">本节可从“{{result.angle}}”这一角度理解。</p><p v-else>本盘命宫禄未直接入夫妻，不套用“命宫化禄入夫妻”这一项；下方保留实际去向。</p><p class="zl-note">本条出处：{{result.conditionSource.title}}。命宫飞化与夫妻宫飞化的方向不同，分别保留。</p>
   <details><summary>生年禄是否另落夫妻</summary><p v-if="result.birth.status==='held'">{{result.birth.reason}}</p><template v-else><p>{{route(result.birth.edge)}}</p><p>{{result.birth.matches?'生年禄另落夫妻，保留这一独立来源，不与宫干禄合成事件结论。':'生年禄未落夫妻，不套用生年禄入夫妻条件。'}}</p></template></details>
   <details class="zl-trace"><summary>展开禄转忌与同曜追禄条件</summary><p>起点为上列化禄。下面的忌边是本条禄路径的运输关系，不能改写成新增凶忌。</p><p v-if="result.trace.initialPowers?.length" class="zl-note">起点同曜的宫干权：{{result.trace.initialPowers.map(route).join('；')}}。先有本条禄，再列同曜追权观察。</p><ol><li v-for="(s,i) in result.trace.steps" :key="s.edge.id"><h5>转运{{i+1}} · {{route(s.edge)}}</h5><p v-if="s.donors.length">此落点的同曜禄：<span v-for="d in s.donors" :key="d.edge.id">{{route(d.edge)}} · {{d.kind}}{{d.reused?'（已查看）':''}}；</span></p><p v-else>本落点未见已核同曜禄，不能仅凭同宫其他星曜的禄继续。</p><p v-if="s.powers.length" class="zl-note">有禄来会后的同曜宫干权：{{s.powers.map(route).join('；')}}。</p><p v-if="s.excludedLu.length" class="zl-note">同宫但不同曜的禄未纳入：{{s.excludedLu.map(route).join('；')}}。</p><p v-if="s.exits.self" class="zl-note">本步为自化忌出口，列出同曜来源后停止。</p><p v-else-if="s.exits.opposite" class="zl-note">本步忌边化入其对宫，保留出口位置事实。</p></li></ol><p class="zl-stop">{{result.trace.reason}}</p><p v-if="result.trace.status==='partial'" role="status">{{result.trace.natalReason}}以上只列已知路径，完整汇集仍待核。</p><p class="zl-note">{{result.trace.boundary}}</p><p class="zl-note">路径出处：<a :href="result.trace.source.url" target="_blank" rel="noopener noreferrer">{{result.trace.source.title}}</a> · {{result.trace.source.locator}}。</p></details>
   <p class="zl-note">{{result.basis}}</p><p class="zl-note">{{result.boundary}}</p>
  </template><p class="zl-note">关系条件出处：<a v-for="s in result.sources" :key="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a>。网页教学与作者出版著作的校勘身份分开。</p>
 </details>
</template>
<style scoped>
.zl-source{border-block:1px solid #ae8dbe30;padding:9px 0;margin:26px 0}.zl-source summary{min-height:44px;padding:9px 0;cursor:pointer;font-size:15px;line-height:1.9;color:#d1b5dd}.zl-source p{font-size:15px;line-height:2;color:#bea7cc;overflow-wrap:anywhere}.zl-source .zl-path,.zl-source .zl-stop{color:#e1bf90}.zl-source .zl-path{font-size:17px}.zl-source .zl-note{font-size:13px;color:#a58aaf}.zl-source label{display:grid;gap:8px;font-size:14px;color:#c4aad2;max-width:340px}.zl-source select{font:inherit;font-size:16px;color:#e6d2ee;background:#15101c;border:1px solid #af8dbb55;border-radius:4px;min-height:46px;padding:9px 12px;max-width:100%;color-scheme:dark}.zl-source details{border-top:1px solid #ae8dbe25;padding:8px 0;margin-top:19px}.zl-source ol{padding-left:23px;color:#a78db4}.zl-source li{margin:20px 0}.zl-source h5{font-size:15px;font-weight:500;line-height:1.9;color:#dec090;margin:0;overflow-wrap:anywhere}.zl-source a{color:#cdb0d8;text-decoration:underline;text-underline-offset:3px;margin-right:9px}.zl-source :focus-visible{outline:2px solid #dfbf8f;outline-offset:3px}
</style>
