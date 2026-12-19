<script setup>
import {ref,shallowRef,computed,watch} from 'vue';
import {buildZiweiMethodComparison,ZIWEI_METHOD_COMPARISON_AXES} from '../ziweiMethodComparison.js';
const props=defineProps({candidate:Object});
const axis=ref('algorithm'),result=shallowRef(null),filter=ref('changed');
watch(()=>[props.candidate,axis.value],()=>{result.value=null;filter.value='changed';},{flush:'sync'});
function compare(){result.value=buildZiweiMethodComparison(props.candidate,axis.value);filter.value='changed';}
const review=computed(()=>result.value?.review),rows=computed(()=>(review.value?.rows||[]).filter(r=>filter.value==='all'||filter.value==='changed'&&(r.hasDifferences||r.status==='held')||filter.value==='same'&&r.status==='same'));
const caption=r=>r.status==='held'?(r.hasDifferences?'部分待核，已核项目有差异':'有待核项目'):r.hasDifferences?'所列项目有差异':'所列项目相同';
</script>
<template>
 <section class="zmethod" aria-label="单项排盘口径本命对照">
  <h4>一次只改变一项设置</h4>
  <p>沿当前出生候选的本盘采用时间，保持其他设置不变。这里只生成本命对照，不替换主盘，也不增加出生记录。</p>
  <label>本次比较哪一项<select v-model="axis"><option v-for="a in ZIWEI_METHOD_COMPARISON_AXES" :key="a.id" :value="a.id">{{a.name}}</option></select></label>
  <button type="button" @click="compare">比较这一项本命差异</button>
  <p v-if="result?.status==='held'" role="status">{{result.reason}}</p>
  <template v-else-if="review">
   <p class="zmethod-change">只切换{{result.name}}：{{result.change.current}} → {{result.change.other}}。</p>
   <div class="zmethod-sides"><article v-for="side in review.sides" :key="side.candidateId"><h5>{{side.context.label}}</h5><p>原钟表记录：{{side.context.recordRange}} · {{side.context.offset}}</p><p>本盘采用：{{side.context.calculationTime}} · {{side.context.basis}} · {{side.context.hour}} · {{side.context.policy}}</p><p>采用农历：{{side.lunarDate||'资料待核'}}</p><p v-if="side.reason">本侧前提待核：{{side.reason}}</p><details><summary>查看本侧完整采用设置与四化表</summary><dl><div v-for="s in side.settings" :key="s.name"><dt>{{s.name}}</dt><dd>{{s.value}}</dd></div></dl><p>每干依次列禄、权、科、忌承化星；两侧沿各自表。</p><ul><li v-for="r in side.table" :key="r.stem">{{r.stem}}：{{r.text}}</li></ul></details></article></div>
   <h5>本命摘要</h5><dl><div v-for="f in review.summary" :key="f.key"><dt>{{f.name}} · {{caption(f)}}</dt><dd v-for="(v,i) in f.values" :key="v.candidateId">{{review.sides[i].context.label}}：{{v.text}}</dd></div></dl>
   <p>{{review.software}} · 按同一地支复核12宫。已核项目有差异 {{review.rows.filter(r=>r.hasDifferences).length}} 处；有待核项目 {{review.rows.filter(r=>r.status==='held').length}} 处，两者可同时存在。</p>
   <p v-if="review.status==='ready'&&!review.rows.some(r=>r.hasDifferences)&&!review.summary.some(r=>r.hasDifferences)">本次所列本命项目未见差异。设置值仍不同，不据此宣称整套规则相同；四化表的其他干或运限用法仍需另核。</p>
   <label>本命逐宫显示<select v-model="filter"><option value="changed">差异与待核</option><option value="all">全部地支</option><option value="same">所列项目相同</option></select></label>
   <p v-if="!rows.length" role="status">当前筛选没有条目；可切换“全部地支”复查。</p>
   <details v-for="row in rows" :key="row.key" class="zmethod-row" :aria-label="row.label+'的单项口径本命对照'"><summary>{{row.label}} · {{caption(row)}}</summary><section v-for="f in row.facets" :key="f.key"><h6>{{f.name}} · {{caption(f)}}</h6><div class="zmethod-values"><p v-for="(v,i) in f.values" :key="v.candidateId"><b>{{review.sides[i].context.label}}</b>{{v.text}}</p></div><details v-if="f.starChanges?.status==='ready'&&f.starChanges.rows.length"><summary>查看逐星差异</summary><ul><li v-for="change in f.starChanges.rows" :key="change.name">{{change.name}}<p v-for="(v,i) in change.values" :key="v.candidateId">{{review.sides[i].context.label}}：{{v.text}}</p></li></ul></details></section></details>
   <details><summary>本项对照采用的来源</summary><div v-for="s in result.sources" :key="s.url"><p>{{s.kind==='software-reference'?'软件实现资料':'指定文献转录'}}：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}</p><p v-if="s.identity">{{s.identity}}</p><p v-if="s.sha256">文件 SHA256：{{s.sha256}}</p><p v-if="s.boundary">{{s.boundary}}</p></div></details>
   <p class="zmethod-note">{{result.boundary}}</p>
  </template>
 </section>
</template>
<style scoped>
.zmethod{min-width:0;border-block:1px solid #ae8dbe35;padding:20px 0;margin:20px 0}.zmethod h4,.zmethod h5,.zmethod h6{font-size:16px;font-weight:500;line-height:1.9;color:#dfc18f;margin:12px 0}.zmethod h5{font-size:15px}.zmethod h6{font-size:14px;color:#d2b4db}.zmethod p,.zmethod dt,.zmethod dd,.zmethod li{font-size:13px;line-height:2;color:#bca4c8;overflow-wrap:anywhere}.zmethod dd{margin:0 0 9px}.zmethod dt,.zmethod-values b{color:#d5b6dd;font-weight:400}.zmethod-values b{display:block}.zmethod label{max-width:380px;display:grid;gap:8px;font-size:14px;color:#d1b4db;margin:16px 0;min-width:0}.zmethod select{font:inherit;font-size:16px;color:#e0c9e6;background:#17111e;border:1px solid #b49ac04a;min-height:46px;width:100%;min-width:0;padding:9px;border-radius:4px}.zmethod button{font:inherit;font-size:14px;color:#e2cae8;background:#2c2034;border:1px solid #b49ac04a;border-radius:4px;min-height:44px;padding:9px 15px;cursor:pointer}.zmethod button:focus-visible,.zmethod select:focus-visible,.zmethod summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zmethod summary{cursor:pointer;font-size:14px;line-height:1.9;min-height:44px;padding:10px 0;color:#d4b6dd;overflow-wrap:anywhere}.zmethod details{min-width:0;border-top:1px solid #b49ac02b;padding-top:5px;margin-top:12px}.zmethod-sides,.zmethod-values{display:grid;grid-template-columns:1fr 1fr;gap:20px}.zmethod article,.zmethod section{min-width:0}.zmethod section{border-top:1px solid #b49ac026;margin-top:12px}.zmethod ul{padding-left:20px}.zmethod .zmethod-note{font-size:12px;color:#a58bb2}.zmethod .zmethod-change{color:#dbc08d}@media(max-width:600px){.zmethod-sides,.zmethod-values{grid-template-columns:1fr;gap:12px}}
</style>
