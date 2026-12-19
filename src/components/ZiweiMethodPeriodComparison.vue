<script setup>
import {ref,shallowRef,watch} from 'vue';
import {ZIWEI_PERIOD_METHOD_COMPARISON_AXES} from '../ziweiMethodComparison.js';
import {buildZiweiMethodPeriodComparison} from '../ziweiMethodPeriodComparison.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number});
const axis=ref('mutagens'),result=shallowRef(null);
watch(()=>[props.candidate,props.date,props.timeIndex,axis.value],()=>{result.value=null;},{flush:'sync'});
function compare(){result.value=buildZiweiMethodPeriodComparison(props.candidate,axis.value,props.date,props.timeIndex);}
const caption=r=>(r.values||r.facets?.flatMap(f=>f.values))?.every(v=>v.available&&v.fact?.value?.state==='not-started')?'本层尚未进入':r.status==='held'?(r.hasDifferences?'部分待核，已核项目有差异':'有待核项目'):r.hasDifferences?'所列项目有差异':'所列项目相同';
</script>
<template>
 <section class="zpmethod" aria-label="单项排盘口径运限对照">
  <h4>同一查询点，运限口径有何差异</h4>
  <p>沿主盘所选公历查询日与钟表时辰，两侧各按自己的本命原位与采用设置重算。一次只切换一项；不追加出生地太阳时，不替换主盘。</p>
  <label>本次比较哪项运限设置<select v-model="axis"><option v-for="a in ZIWEI_PERIOD_METHOD_COMPARISON_AXES" :key="a.id" :value="a.id">{{a.name}}</option></select></label>
  <button type="button" @click="compare">比较这一项运限差异</button>
  <p v-if="result?.status==='held'" role="status">{{result.reason}}</p>
  <template v-else-if="result">
   <p class="zpmethod-query">查询 {{result.date}} · {{result.hour}}；仅切换{{result.name}}：{{result.change.current}} → {{result.change.other}}。</p>
   <div class="zpmethod-values"><article v-for="s in result.sides" :key="s.candidateId"><h5>{{s.context.label}}</h5><p>本命采用：{{s.context.calculationTime}} · {{s.context.basis}} · {{s.context.hour}} · {{s.context.policy}}</p><p v-if="s.reason">本侧前提待核：{{s.reason}}</p><template v-if="s.basis"><p>{{s.basis.dayNote}}</p><p>采用日：{{s.basis.effectiveDate}} · {{s.basis.queryLunar}}；虚岁 {{s.basis.age.software}}。</p><p>虚岁核对：{{s.basis.age.formula}}；{{s.basis.age.rule}}</p><p v-if="s.basis.age.leapNote">{{s.basis.age.leapNote}}</p><p>{{s.basis.yearRule}}</p></template><details><summary>核对本侧采用设置与四化表</summary><dl><div v-for="r in s.settings" :key="r.name"><dt>{{r.name}}</dt><dd>{{r.value}}</dd></div></dl><p>各干依次为禄、权、科、忌承化星。</p><ul><li v-for="r in s.table" :key="r.stem">{{r.stem}}：{{r.text}}</li></ul></details></article></div>
   <h5>先核采用日与虚岁</h5><dl><div v-for="f in result.summary" :key="f.key"><dt>{{f.name}} · {{caption(f)}}</dt><dd v-for="(v,i) in f.values" :key="v.candidateId">{{result.sides[i].context.label}}：{{v.text}}</dd></div></dl>
   <details v-for="r in result.rows" :key="r.key" class="zpmethod-layer" :aria-label="r.label+'的单项口径运限对照'"><summary>{{r.label}} · {{caption(r)}}</summary><section v-for="f in r.facets" :key="f.key"><h6>{{f.name}} · {{caption(f)}}</h6><div class="zpmethod-values"><article v-for="(v,i) in f.values" :key="v.candidateId"><p><b>{{result.sides[i].context.label}}</b>{{v.text}}</p><details v-if="v.available&&v.fact.value.ring"><summary>本侧十二宫的本层与本命名称</summary><ul><li v-for="p in v.fact.value.ring" :key="p.branch">{{p.branch}}宫：本层{{p.layerPalace}}／本命{{p.natalPalace}}</li></ul></details></article></div></section></details>
   <details><summary>运限对照的采用资料与范围</summary><p>计算采用 iztro@2.6.5 的固定版本，只复查下列采用资料，不合并为作者事件规则。</p><div v-for="s in result.sources" :key="s.url"><p><a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}</p><p v-if="s.identity">{{s.identity}}</p><p v-if="s.sha256">文件 SHA256：{{s.sha256}}</p></div><p>{{result.boundary}}</p></details>
   <p>{{result.boundary}}</p>
  </template>
 </section>
</template>
<style scoped>
.zpmethod{min-width:0;border-block:1px solid #ae8dbe35;margin:24px 0;padding:20px 0}.zpmethod h4,.zpmethod h5,.zpmethod h6{font-size:16px;font-weight:500;line-height:1.9;color:#dfc18f;margin:12px 0}.zpmethod h5{font-size:15px}.zpmethod h6{font-size:14px;color:#d2b4db}.zpmethod p,.zpmethod dt,.zpmethod dd,.zpmethod li{font-size:13px;line-height:2;color:#bca4c8;overflow-wrap:anywhere}.zpmethod dd{margin:0 0 9px}.zpmethod dt,.zpmethod b{color:#d5b6dd;font-weight:400}.zpmethod b{display:block}.zpmethod label{display:grid;gap:8px;max-width:380px;min-width:0;font-size:14px;color:#d1b4db;margin:16px 0}.zpmethod select{width:100%;min-width:0;min-height:46px;padding:9px;border:1px solid #b49ac04a;border-radius:4px;background:#17111e;color:#e0c9e6;font:inherit;font-size:16px}.zpmethod button{min-height:44px;padding:9px 15px;border:1px solid #b49ac04a;border-radius:4px;background:#2c2034;color:#e2cae8;font:inherit;font-size:14px;cursor:pointer}.zpmethod select:focus-visible,.zpmethod button:focus-visible,.zpmethod summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zpmethod details{min-width:0;border-top:1px solid #b49ac02b;padding-top:5px;margin-top:12px}.zpmethod summary{min-height:44px;padding:10px 0;color:#d4b6dd;font-size:14px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zpmethod-values{display:grid;grid-template-columns:1fr 1fr;gap:20px}.zpmethod article{min-width:0}.zpmethod section{border-top:1px solid #b49ac026;margin-top:12px}.zpmethod ul{padding-left:20px}.zpmethod .zpmethod-query{color:#dbc08d}@media(max-width:600px){.zpmethod-values{grid-template-columns:1fr;gap:12px}}
</style>
