<script setup>
import {computed,ref,watch,onBeforeUnmount} from 'vue';
import {ziweiQuestionPeriodTargets,buildZiweiQuestionPeriodReading} from '../ziweiQuestionPeriodReading.js';
import {selectZiweiPeriodComparisonTarget} from '../ziweiQuestionPeriodComparisonTargets.js';
import ZiweiPeriodComparisonControls from './ZiweiPeriodComparisonControls.vue';
import ZiweiPeriodSourceMonth from './ZiweiPeriodSourceMonth.vue';
const props=defineProps({candidate:Object,packet:Object,interpretation:Object,topicId:String,date:String,timeIndex:Number});
const emit=defineEmits(['select-date']);
const targets=computed(()=>ziweiQuestionPeriodTargets(props.candidate,props.interpretation,props.topicId,props.date));
const targetIdentity=computed(()=>JSON.stringify(targets.value));
const selected=ref(''),year=ref(null),result=ref(null),busy=ref(false),error=ref(''),progress=ref('');let token=0;
const target=computed(()=>targets.value.find(t=>t.id===selected.value));
const yearChoice=computed(()=>year.value==='all'?'all':Number(year.value));
function clear(){token++;result.value=null;busy.value=false;error.value='';progress.value='';}
// Browsing another valid day does not change a closed period calculation.
// Invalid dates or a different derived range still invalidate it immediately.
watch([()=>props.candidate,()=>props.interpretation,()=>props.topicId,()=>props.timeIndex,targetIdentity],clear,{flush:'sync'});
// A new interpretation object can come from browsing another date. Keep the
// explicit event/year while it remains valid, without retaining old results.
watch([targets,selected],()=>{const next=selectZiweiPeriodComparisonTarget(targets.value,selected.value,year.value,{defaultYear:Number(props.date?.slice(0,4)),preferAll:false});selected.value=next.id;year.value=next.year;},{immediate:true});
watch([selected,year],clear,{flush:'sync'});onBeforeUnmount(clear);
async function load(includeSourceMonths=false){clear();const current=token;busy.value=true;try{const r=await buildZiweiQuestionPeriodReading(props.candidate,props.interpretation,props.topicId,selected.value,yearChoice.value,props.timeIndex,props.date,{includeSourceMonths,shouldCancel:()=>token!==current,onProgress:p=>{if(token===current)progress.value=`已核对${p.done}／${p.total}日`;}});if(token===current&&r.status!=='cancelled')result.value=r;}catch(e){if(token===current)error.value=e.message;}finally{if(token===current)busy.value=false;}}
const changed=keys=>keys.map(k=>({decadal:'大限',yearly:'流年',monthly:'流月'}[k])).join('、');
function openSegment(segment,event){emit('select-date',{date:segment.start,scope:'monthly',destination:'query',returnElement:event?.currentTarget?.closest('.zqp')||null});}
</script>
<template>
 <details v-if="targets.length" class="zqp" aria-label="本项期限内的年月层阅读"><summary>把所问期限展开：逐段查看年月层联系</summary><p>逐日计算所选候选与查询时辰，再按本命、大限、流年及流月结构分段。可核对一个公历年，也可展开本项期限的全部可计算年份；流日、流时与具体事件结果继续单独核对。</p>
  <label>本次核对的事件或阶段<select v-model="selected"><option v-for="t in targets" :key="t.id" :value="t.id">{{t.label}}{{t.status==='held'?' · 待核':''}}</option></select></label>
  <p v-if="target?.status==='held'">{{target.reason}}</p><template v-else-if="target"><label>核对所问期限的范围<select v-model="year"><option v-if="target.years.length>1" value="all">整个所问期限（全部可计算年份）</option><option v-for="y in target.years" :key="y" :value="y">{{y}}年</option></select></label><p>本项可浏览范围：{{target.ranges.map(r=>r.from+' 至 '+r.to).join('；')}}。单份阅读针对当前候选；多候选可在下方另行对照。</p><button type="button" :disabled="busy" @click="load(false)">{{busy?'正在逐日核对…':year==='all'?'核对本项整个期限的年月联系':'核对本项所选年的年月联系'}}</button><button type="button" :disabled="busy" @click="load(true)">另核本项期限内的三种流月定位</button><button v-if="busy" type="button" @click="clear">取消逐日核对</button></template>
  <p v-if="busy" role="status">{{progress}}</p><p v-if="error" role="alert">{{error}}</p>
  <ZiweiPeriodComparisonControls :packet="packet" :interpretation="interpretation" :topic-id="topicId" :time-index="timeIndex" :date="date"/>
  <template v-if="result"><p v-if="result.rangeLimited">部分文字期限超出当前候选出生日期或1950—2099排盘范围，本次只核对上方可计算交集。</p><p v-if="result.includeSourceMonths">本次同时核对三种流月位置公式；{{result.sourceMonthKnownDays}}日的三项定位均可核对，其他日期的已知位置及待核条件分别保留。</p><p>本次核对{{result.year==='all'?'本项期限全部可计算范围内':result.year+'年中本项期限内'}}的{{result.requestedDays}}日；{{result.availableDays}}日的所列层次可核对，按结构分为{{result.segments.length}}段。不是事件发生日数或成功次数。</p><details v-for="s in result.segments" :key="s.id"><summary>{{s.start}} 至 {{s.end}} · {{s.status==='held'?'资料待核':s.scopes.find(l=>l.key==='monthly')?.ganzhi+'流月'}}</summary><p v-if="s.reason">{{s.reason}}</p><ZiweiPeriodSourceMonth :review="s.sourceMonth" :changed="s.sourceMonthChanged"/><p v-if="s.changedLayers.length">与上一连续段相比：{{changed(s.changedLayers)}}结构变化。</p><p v-else>本段按已算层次及虚岁分别定位；相同联系的持续不表示事件强度增加。</p><p>本段虚岁{{s.age}}；以下位置按段首日核对，固定使用所选查询时辰。</p><article v-for="l in s.scopes" :key="l.key"><h5>{{l.name}}{{l.ganzhi?' · '+l.ganzhi:''}}</h5><p>{{l.summary}}</p><ul v-if="l.focus.length"><li v-for="r in l.focus" :key="r.kind">{{r.star}}化{{r.kind}}：本命{{r.palace}}（{{r.branch}}）{{r.layerPalace?'／'+r.layerName+r.layerPalace:''}}；{{r.effect}}。{{r.relevanceLabel}}。</li></ul></article><details v-if="s.interactions.length"><summary>本段跨层重复与并存关系</summary><p v-for="r in s.interactions" :key="r.title">{{r.title}}。{{r.text}}</p></details><button type="button" @click="openSegment(s,$event)">查看 {{s.start}} 完整盘面与来源</button></details><p>{{result.boundary}}</p><p>位置与基础象意参考：<a href="https://docs.iztro.com/learn/horoscope" target="_blank" rel="noopener noreferrer">固定软件运限分层</a>、<a href="https://docs.iztro.com/learn/mutagen" target="_blank" rel="noopener noreferrer">四化说明</a>。筛选范围与分段阅读为观易的组织。</p></template>
 </details>
</template>
<style scoped>
.zqp{min-width:0;border-block:1px solid #ad8cbd30;margin:20px 0;padding:8px 0}.zqp>summary{scroll-margin-block:90px}.zqp summary{font-size:15px;line-height:1.9;color:#d0b3da;min-height:44px;padding:9px 0;cursor:pointer;overflow-wrap:anywhere}.zqp p,.zqp li{font-size:14px;line-height:1.95;color:#c2a9cd;overflow-wrap:anywhere}.zqp h5{font-size:15px;color:#dfc18f;font-weight:500;margin:14px 0 8px}.zqp label{display:grid;gap:8px;font-size:14px;color:#bea1cd;margin:15px 0}.zqp select{font:inherit;max-width:100%;min-height:44px;padding:8px;background:#17101e;color:#d8c1e4;border:1px solid #b69ac04a;border-radius:4px}.zqp button{font:inherit;font-size:14px;max-width:100%;min-height:44px;padding:8px 15px;background:#2c2034;color:#ddc6e6;border:1px solid #b69ac04a;border-radius:4px;margin:6px 12px 6px 0;cursor:pointer}.zqp button:disabled{opacity:.5;cursor:default}.zqp details{border-top:1px solid #ad8cbd25;margin-top:12px}.zqp a{color:#ceb0d8;text-decoration:underline}.zqp ul{padding-left:20px}
</style>
