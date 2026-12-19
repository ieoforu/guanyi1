<script setup>
import {computed,ref,watch} from 'vue';
import {readPatternFrame} from '../ziweiPatternReading.js';
const props=defineProps({chart:Object,branchIndex:Number,choose:Boolean});
const branch=ref(props.branchIndex);
watch([()=>props.chart,()=>props.branchIndex],()=>{branch.value=props.branchIndex;});
const frame=computed(()=>readPatternFrame(props.chart,branch.value));
</script>
<template>
 <section class="pattern" aria-label="组合与制约">
  <header>
   <h4>组合与制约</h4>
   <label v-if="choose">主宫
    <select v-model="branch" aria-label="组合主宫">
     <option v-for="p in chart.palaces" :key="p.branchIndex" :value="p.branchIndex">{{p.name}} · {{p.branch}}</option>
    </select>
   </label>
   <small v-else>以本命{{frame.palace}}为主宫</small>
  </header>
  <p v-if="frame.status==='held'" role="status">{{frame.reason}}</p>
  <template v-else>
   <p><strong>{{frame.palace}} · {{frame.primary}}</strong>　{{frame.condition}}</p>
   <p v-if="choose&&frame.pair">{{frame.pair}}</p>
   <p v-if="frame.support.length"><b>协助</b>　{{frame.support.join('　')}}</p>
   <p v-if="frame.stress.length"><b>制约</b>　{{frame.stress.join('、')}}</p>
   <p v-if="frame.joint">{{frame.joint}}</p>
   <p v-if="!frame.matches.length">下面八项位置条件均未齐备。仍按本宫星曜和三方四正阅读。</p>
   <details v-for="item in frame.matches" :key="item.id" class="met">
    <summary>{{item.title}}　<small>{{item.status}}</small></summary>
    <p>{{item.scope}}。{{item.facts.join('、')}}。</p>
    <p v-if="item.limits.length">{{item.limits.join('。')}}。</p>
    <p><b>可查</b>　{{item.application}}</p><p><b>反例</b>　{{item.counter}}</p>
   </details>
   <p v-if="frame.linked">禄存与羊陀的位置由同一组安星规则决定，不能把这两项当作独立证据。</p>
   <details v-if="frame.unmet.length" class="unmet">
    <summary>未成立的 {{frame.unmet.length}} 项 · 查看缺少的条件</summary>
    <p v-for="item in frame.unmet" :key="item.id"><b>{{item.title}}</b>　{{item.scope}}。{{item.missing.join('。')}}。</p>
   </details>
   <small>采用观易列明的位置条件。“成形有制”指参与宫位另见煞曜或生年忌。宫位联系不能直接定命格、成败或日期。</small>
  </template>
 </section>
</template>
<style scoped>
.pattern{font-size:15px;line-height:1.85;overflow-wrap:anywhere;border-block:1px solid #a88fb044;margin:20px 0;padding:18px 0;color:#d7cce1}
.pattern header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pattern h4{color:#ebd0a6;font-size:19px;font-weight:500;margin:0}
.pattern select{background:#1c1723;color:#f0dbb5;border:1px solid #a8836359;border-radius:6px;min-height:42px;margin-left:8px;padding:0 10px}
.pattern p{margin:8px 0}.pattern b,.pattern strong,.met summary{font-weight:500;color:#edcc93}
.pattern details{border-top:1px solid #98789538;padding:0}.pattern small,.unmet summary{color:#c5b0cf;font-size:14px}
.pattern summary{cursor:pointer;min-height:44px;line-height:1.6;padding:11px 2px}.met[open]{padding-bottom:12px}
.pattern :focus-visible{outline:2px solid #eed6a1;outline-offset:2px}
</style>
