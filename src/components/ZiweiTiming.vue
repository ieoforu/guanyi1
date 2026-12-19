<script setup>
import {ref,computed,watch,markRaw,nextTick,onBeforeUnmount} from 'vue';
import ZiweiSourceTiming from './ZiweiSourceTiming.vue';
import ZiweiFeixingTiming from './ZiweiFeixingTiming.vue';
import ZiweiFeixingYear from './ZiweiFeixingYear.vue';
import ZiweiFeixingChildhood from './ZiweiFeixingChildhood.vue';
import ZiweiFeixingDecade from './ZiweiFeixingDecade.vue';
import ZiweiFeixingDynamicBody from './ZiweiFeixingDynamicBody.vue';
import ZiweiFeixingYearComparison from './ZiweiFeixingYearComparison.vue';
import ZiweiSourceMonthComparison from './ZiweiSourceMonthComparison.vue';
import ZiweiCandidateFacet from './ZiweiCandidateFacet.vue';
import ZiweiComparisonContext from './ZiweiComparisonContext.vue';
import {buildZiweiComparisonContext} from '../ziweiComparisonContext.js';
import ZiweiMonthStepper from './ZiweiMonthStepper.vue';
import ZiweiLuChildhoodReview from './ZiweiLuChildhoodReview.vue';
import ZiweiLuSmallLimitReview from './ZiweiLuSmallLimitReview.vue';
import ZiweiLuDecadeReview from './ZiweiLuDecadeReview.vue';
import ZiweiLuFlowStemsReview from './ZiweiLuFlowStemsReview.vue';
import {analyzeZiweiLayers,compareZiweiCandidatesAsync} from '../ziweiDynamics.js';
import {buildZiweiMonthCalendarAsync} from '../ziweiMonthCalendar.js';
import {buildZiweiJointCalendar} from '../ziweiJointCalendar.js';
import {buildZiweiDecadeYearNavigation} from '../ziweiDecadeYearNavigation.js';
import {resolveZiweiLayerPalaceReturn,ziweiLayerPalaceKey} from '../ziweiTopicPalaceNavigation.js';
import {resolveZiweiLayerStarReturn,ziweiLayerStarKey} from '../ziweiLayerStarIdentity.js';
const props=defineProps({candidate:Object,packet:Object,periods:Object,date:String,timeIndex:Number,topicId:{type:String,default:'career'},restorePalace:Object});
const emit=defineEmits(['select-date','open-layer-palace','open-layer-star']);
const analysis=computed(()=>analyzeZiweiLayers(props.candidate,props.topicId,props.periods,{date:props.date,timeIndex:props.timeIndex}));
const year=ref(Number(props.date?.slice(0,4))||2026),calendar=ref(null),busy=ref(false),calendarProgress=ref(''),error=ref(''),sensitivity=ref(null),selectedLayer=ref('yearly');
const selectedScope=computed(()=>analysis.value.scopes.find(s=>s.key===selectedLayer.value));
watch(()=>[props.restorePalace,analysis.value],()=>{const r=props.restorePalace,resolve=r?.navigationKind==='layer-star'?resolveZiweiLayerStarReturn:resolveZiweiLayerPalaceReturn;if(resolve(props.candidate,props.topicId,r,{date:props.date,timeIndex:props.timeIndex},props.periods))selectedLayer.value=r.layerKey;},{immediate:true,flush:'sync'});
function openLayerStar(layer,row){
 if(layer!==selectedScope.value||layer.status!=='ready'||!layer.rows.includes(row))return;
 const hits=props.candidate.chart.palaces.filter(p=>p.branchIndex===row.branchIndex&&p.name===row.palace);if(hits.length!==1)return;
 emit('open-layer-star',{navigationKind:'layer-star',candidate:props.candidate,topicId:props.topicId,date:props.date,timeIndex:props.timeIndex,layerKey:layer.key,kind:row.kind,star:row.star,branchIndex:row.branchIndex,palaceName:row.palace,ganzhi:hits[0].ganzhi});
}
function openLayerPalace(layer,p){
 if(layer!==selectedScope.value||layer.status!=='ready'||!layer.themePalaces.includes(p))return;
 const hits=props.candidate.chart.palaces.filter(t=>t.branch===p.branch&&t.name===p.natalName&&t.ganzhi===p.ganzhi);if(hits.length!==1)return;
 emit('open-layer-palace',{navigationKind:'layer-palace',candidate:props.candidate,topicId:props.topicId,date:props.date,timeIndex:props.timeIndex,layerKey:layer.key,layerPalace:p.layerName,branchIndex:hits[0].branchIndex,palaceName:p.natalName,ganzhi:p.ganzhi});
}
const candidateBusy=ref(false),candidateProgress=ref(''),candidateError=ref(''),comparisonContext=ref(null);let candidateToken=0,stopCandidateYield=null;
function clearSensitivity(){candidateToken++;stopCandidateYield?.();sensitivity.value=null;comparisonContext.value=null;candidateBusy.value=false;candidateProgress.value='';candidateError.value='';}
function waitForCandidateYield(paint){
 return new Promise(resolve=>{
  let frame=null,timer=null,finished=false;
  const finish=()=>{if(finished)return;finished=true;if(frame!==null)cancelAnimationFrame(frame);if(timer!==null)clearTimeout(timer);if(stopCandidateYield===finish)stopCandidateYield=null;resolve();};
  stopCandidateYield=finish;
  if(paint)frame=requestAnimationFrame(()=>{frame=null;timer=setTimeout(finish,0);});else timer=setTimeout(finish,0);
 });
}
const loadToken=ref(0);
let stopCalendarWait=null;
function clearCalendar(){loadToken.value++;stopCalendarWait?.();calendar.value=null;busy.value=false;calendarProgress.value='';error.value='';}
function waitForCalendarPaint(){
 return new Promise(resolve=>{
  let frame=null,timer=null,finished=false;
  const finish=()=>{if(finished)return;finished=true;if(frame!==null)cancelAnimationFrame(frame);if(timer!==null)clearTimeout(timer);if(stopCalendarWait===finish)stopCalendarWait=null;resolve();};
  stopCalendarWait=finish;
  frame=requestAnimationFrame(()=>{frame=null;timer=setTimeout(finish,0);});
 });
}
const joint=ref(null),jointBusy=ref(false),jointProgress=ref('');let jointToken=0;
function clearJoint(){jointToken++;joint.value=null;jointBusy.value=false;jointProgress.value='';}
watch(()=>[props.packet,props.timeIndex,props.topicId,year.value],clearJoint);
onBeforeUnmount(()=>{clearCalendar();clearJoint();clearSensitivity();});
async function loadJoint(){
 const token=++jointToken;jointBusy.value=true;joint.value=null;jointProgress.value='';error.value='';
 try{const result=await buildZiweiJointCalendar(props.packet,props.topicId,Number(year.value),props.timeIndex,{shouldCancel:()=>token!==jointToken,onProgress:p=>{if(token===jointToken)jointProgress.value=p.phase==='calendar-boundaries'?`候选${p.candidate}/${p.candidates} · 月段边界 ${p.done}/${p.total}`:`${p.phase==='calendars'?'核对候选月段':'比较共同日期段'} ${p.done}/${p.total}`;}});if(token===jointToken&&result.status==='ready')joint.value=markRaw(result);}catch(e){if(token===jointToken)error.value=e.message;}finally{if(token===jointToken){jointBusy.value=false;jointProgress.value='';}}
}
async function selectJoint(s){selectSegment(s);await nextTick();compareCandidates();}
const jointStatus=s=>s.status==='held'?(s.hasDifferences?'部分待核，已核项目有差异':'资料待核'):s.status==='same'?'所列事实一致':'存在差异';
const sourceMonthStatus=s=>!s||s.status==='held'?(s?.hasDifferences?'部分待核，已核项目有差异':'资料待核'):s.status==='same'?'所列条件与位置一致':'条件或位置有差异';
const nativeRowStatus=r=>r.status==='held'?(r.hasDifferences?'部分待核，已核项目有差异':'部分资料不足'):r.consistent?'所列项目一致':'存在差异';
const jointFacetStatus=f=>f.name+(f.status==='held'?(f.hasDifferences?'待核，已核候选有差异':'待核'):'有差异');
watch(()=>analysis.value.scopes.map(s=>s.key),keys=>{if(!keys.includes(selectedLayer.value))selectedLayer.value='origin';},{immediate:true});
watch(()=>[props.candidate,props.timeIndex],()=>{clearCalendar();});
watch(()=>props.date,date=>{const n=Number(date?.slice(0,4));if(n&&n!==year.value){year.value=n;calendar.value=null;}});
watch(()=>[props.candidate,props.timeIndex,props.date,props.topicId,props.packet],clearSensitivity);
watch(year,clearCalendar);
async function loadCalendar(){
 clearCalendar();const token=loadToken.value,candidate=props.candidate,requestedYear=Number(year.value),timeIndex=props.timeIndex;busy.value=true;
 try{
  await nextTick();if(token!==loadToken.value)return;
  // Render the pending state first, and release both queued callbacks on a
  // candidate/year/hour change or unmount. Never begin a stale calculation.
  await waitForCalendarPaint();if(token!==loadToken.value)return;
  const result=await buildZiweiMonthCalendarAsync(candidate,requestedYear,timeIndex,{shouldCancel:()=>token!==loadToken.value,onProgress:p=>{if(token===loadToken.value)calendarProgress.value=`${p.year}年 · 已核对${p.done}/${p.total}个候选边界`;}});if(token===loadToken.value&&result.status!=='cancelled')calendar.value=markRaw(result);
 }catch(e){if(token===loadToken.value)error.value=e.message;}finally{if(token===loadToken.value){busy.value=false;calendarProgress.value='';}}
}
async function compareCandidates(){
 clearSensitivity();const token=candidateToken;candidateBusy.value=true;let paint=true;
 try{
  const context=buildZiweiComparisonContext(props.packet,props.date,props.timeIndex);
  const result=await compareZiweiCandidatesAsync(props.packet,props.topicId,props.date,props.timeIndex,{includeShortPeriods:true,shouldCancel:()=>token!==candidateToken,yieldControl:()=>{const first=paint;paint=false;return waitForCandidateYield(first);},onProgress:p=>{if(token===candidateToken)candidateProgress.value=`${({periods:'核对候选运限','native-palaces':'核对主题宫位',sources:'核对独立资料'})[p.phase]||'核对候选'} ${p.done}/${p.total}`;}});
  if(token===candidateToken&&result.status==='ready'){sensitivity.value=markRaw(result.comparison);comparisonContext.value=markRaw(context);}
 }catch(e){if(token===candidateToken)candidateError.value=e.message;}finally{if(token===candidateToken){candidateBusy.value=false;candidateProgress.value='';}}
}
function selectSegment(s){selectedLayer.value='monthly';emit('select-date',{date:s.start,scope:'monthly'});}
const annualNavigation=computed(()=>buildZiweiDecadeYearNavigation(props.candidate,props.date,props.timeIndex,props.periods));
function selectYear(entry){if(!annualNavigation.value.entries.some(e=>e.date===entry?.date))return;year.value=entry.year;selectedLayer.value='yearly';emit('select-date',{date:entry.date,scope:'yearly'});}
</script>
<template>
 <section class="zy-timing" aria-label="年月分层解读">
  <header><p class="zy-overline">{{analysis.topic.name}} · 时间层次</p><h3>把年份与月份，放回全盘。</h3></header>
  <p class="zy-note">{{date}} · 当前阅读{{selectedScope?.name||'本命'}}</p><p class="zy-summary" aria-live="polite">{{selectedScope?.summary||analysis.summary}}</p>
  <p v-if="analysis.queryBasis?.status==='ready'&&analysis.scopes.some(s=>s.status==='ready')" class="zy-note">本次查询：{{analysis.queryBasis.date}} · {{analysis.queryBasis.hour}}；采用日期 {{analysis.queryBasis.effectiveDate}}。宫名、干支及四化按当前候选与所选表核对。</p>
  <div class="zy-layer-tabs" role="group" aria-label="解读时间层次"><button v-for="l in analysis.scopes" :key="l.key" type="button" :aria-pressed="selectedLayer===l.key" @click="selectedLayer=l.key">{{l.name}}<small>{{l.status==='ready'?l.ganzhi:l.status==='not-started'?'尚未进入':'待核'}}</small></button></div>
  <article v-for="l in analysis.scopes.filter(s=>s.key===selectedLayer)" :key="l.key" class="zy-layer">
   <p v-if="l.status!=='ready'" role="status">{{l.reason}}</p><p v-else-if="l.key==='origin'">先看出生盘的星曜与四化，再叠加运限。</p><p v-else>{{l.ganzhi}}{{l.name}}命宫落本命{{l.landing}}。本层宫名与本命宫名分别看。</p>
   <dl class="zy-transforms"><div v-for="r in l.rows" :key="r.kind" :class="{'is-topic':r.relevant}"><dt><button type="button" class="zy-star-origin" :data-layer-star="ziweiLayerStarKey({layerKey:l.key,kind:r.kind})" @click="openLayerStar(l,r)">查看{{l.name}}{{r.star}}化{{r.kind}}的本命原位</button><small>本命{{r.palace}} · {{r.branch}}<template v-if="r.layerPalace">／{{l.name}}{{r.layerPalace}}</template></small></dt><dd><small class="zy-frame-label">{{r.relevanceLabel}}</small>{{r.relevant?r.effect:'本命与本层宫名均未直接对应所列主题入口，沿其他宫位联系继续看。'}}</dd></div></dl>
   <p v-if="l.status==='ready'&&l.key!=='origin'" class="zy-note">高亮分别检查本命宫名和{{l.name}}宫名；同一颗四化星即使两者均有关，也只保留一行，不叠加次数或强度。</p>
   <details v-if="l.themePalaces?.length"><summary>本层主题宫位叠到哪里</summary><div v-for="p in l.themePalaces" :key="p.layerName" class="zy-layer-palace"><p>{{l.name}}{{p.layerName}}叠本命{{p.natalName}}（{{p.ganzhi}}）。</p><button type="button" :data-layer-palace="ziweiLayerPalaceKey({layerKey:l.key,layerPalace:p.layerName})" @click="openLayerPalace(l,p)">查看{{l.name}}{{p.layerName}}的本命原位 · {{p.natalName}}</button></div></details>
  </article>
  <details class="zy-interactions"><summary>本命与运限，哪些信息重复或并存</summary><template v-if="analysis.interactions.length"><article v-for="(r,i) in analysis.interactions" :key="i"><h4>{{r.title}}</h4><p>{{r.text}}</p><p class="zy-note" v-for="f in r.facts" :key="f.layerKey">{{f.layerName}}{{f.star}}化{{f.kind}}：本命{{f.palace}}<template v-if="f.layerPalace">／{{f.layerName}}{{f.layerPalace}}</template> · {{f.relevanceLabel}}。</p></article></template><p v-else>已完整核对的层次中，未见这组“同星重复／不同化”或“跨层禄忌同宫”结构；不据此判断主题没有变化。</p><p v-if="analysis.incompleteLayers.length" class="zy-note">{{analysis.incompleteLayers.join('、')}}资料不足，未纳入重复或并存结构的完整核对。</p></details>
  <div class="zy-years" v-if="annualNavigation.status!=='not-started'"><h4>按当前大限核对公历年入口</h4><p v-if="annualNavigation.status==='held'" class="zy-note">{{annualNavigation.reason}}</p><template v-else><div role="group" aria-label="流年选择"><button v-for="entry in annualNavigation.entries" :key="entry.year" type="button" :aria-pressed="Number(date?.slice(0,4))===entry.year" @click="selectYear(entry)">{{entry.year}}年<small>打开 {{entry.date}}</small></button></div><p class="zy-note">{{annualNavigation.boundary}}</p></template></div>
  <ZiweiMonthStepper :candidate="candidate" :date="date" :time-index="timeIndex" @select-date="v=>{selectedLayer='monthly';emit('select-date',v)}"/>
  <div class="zy-calendar-head"><h4>公历年内的流月分段</h4><div><label>浏览年份<input v-model.number="year" type="number" min="1950" max="2099"></label><button type="button" :disabled="busy" @click="loadCalendar">{{busy?'正在计算…':'展开全年月段'}}</button><button v-if="busy" type="button" @click="clearCalendar">取消全年月段</button></div></div>
  <p v-if="busy" role="status" class="zy-note">{{calendarProgress||'正在准备全年月段核对…'}}</p>
  <p v-if="error" class="zy-error" role="alert">{{error}}</p>
  <template v-if="calendar"><p class="zy-note">{{calendar.year}}年 · {{calendar.basis}} · {{calendar.note}}</p><div class="zy-months" role="group" aria-label="流月日期范围"><button v-for="s in calendar.segments" :key="s.id" type="button" :aria-pressed="date>=s.start&&date<=s.end" @click="selectSegment(s)"><span>{{s.label}}</span><strong>{{s.ganzhi}}月<small>月命入本命{{s.monthPalace}}</small></strong><small>{{s.start}} — {{s.end}}</small></button></div></template>
  <section v-if="packet.candidates.length>1" class="zy-joint" aria-label="候选全年共同分段"><h4>把所有候选放在同一条年历上</h4><p class="zy-note">采用上方浏览年份 {{year}} 与所选运限时辰，合并各候选实际换月及运限边界。每段按起日核对软件盘面、指定文献流月与飞星资料年度，各自列状态；可同步日期，再展开该日的候选依据。</p><button type="button" :disabled="jointBusy" @click="loadJoint">{{jointBusy?'正在共同分段…':'比较全年共同分段'}}</button><button v-if="jointBusy" type="button" @click="clearJoint">取消全年比较</button><p v-if="jointProgress" role="status" class="zy-note">{{jointProgress}}</p><template v-if="joint"><p class="zy-note" v-for="c in joint.candidates" :key="c.id">{{c.label}}：{{c.time}} · {{c.policy}}</p><details v-for="s in joint.segments" :key="s.id" class="zy-joint-segment"><summary>{{s.start}} — {{s.end}} · 软件盘面：{{jointStatus(s)}} · 王氏文献流月：{{sourceMonthStatus(s.sourceMonth)}} · 飞星资料流月：{{sourceMonthStatus(s.sourceFeixingMonth)}} · 飞星资料年度：{{sourceMonthStatus(s.sourceFeixingYear)}} · 大限与跨层取舍：{{sourceMonthStatus(s.sourceFeixingLayers)}}</summary><p class="zy-note" v-for="(c,i) in s.states" :key="c.candidateId">候选{{i+1}}：{{c.available?c.label:c.reason}}</p><p v-if="s.reason">{{s.reason}}</p><p v-for="r in s.rows" :key="r.name">{{r.name}}：{{r.facets.filter(f=>f.status!=='same').map(jointFacetStatus).join('、')||'所列项目一致'}}。</p><ZiweiSourceMonthComparison :review="s.sourceMonth"/><ZiweiSourceMonthComparison :review="s.sourceFeixingMonth"/><ZiweiFeixingYearComparison :review="s.sourceFeixingYear"/><ZiweiFeixingYearComparison :review="s.sourceFeixingLayers"/><button type="button" @click="selectJoint(s)">查看 {{s.start}} 候选依据</button></details><p class="zy-note">{{joint.boundary}}</p></template></section>
  <div v-if="packet.candidates.length>1" class="zy-sensitivity"><h4>出生时间分歧，会改变这一主题吗</h4><p>逐份比较主题宫位、三方四正的主辅杂曜及庙旺、生年四化，以及所选日期及时辰的阶段（童限／大限）、流年、流月、流日、流时宫位和四化。日时层仅核当前软件查询点，文献公式的待核独立保留。只在当前页面展示。</p><button type="button" :disabled="candidateBusy" @click="compareCandidates">{{candidateBusy?'正在比较候选盘…':'比较 '+packet.candidates.length+' 份候选盘'}}</button><button v-if="candidateBusy" type="button" @click="clearSensitivity">取消候选比较</button><p v-if="candidateProgress" role="status" class="zy-note">{{candidateProgress}}</p><p v-if="candidateError" role="alert" class="zy-error">{{candidateError}}</p><template v-if="sensitivity"><ZiweiComparisonContext :context="comparisonContext"/><p v-for="(cause,i) in sensitivity.causes" :key="i"><strong>{{cause.kind==='birth-data'?'出生资料分歧':'规则口径分歧'}}</strong>：{{cause.text}}</p><ZiweiSourceMonthComparison :review="sensitivity.sourceMonth"/><ZiweiSourceMonthComparison :review="sensitivity.sourceFeixingMonth"/><ZiweiFeixingYearComparison :review="sensitivity.sourceFeixingYear"/><ZiweiFeixingYearComparison :review="sensitivity.sourceFeixingLayers"/><article v-for="r in sensitivity.rows" :key="r.name"><h4>{{r.name}} <small>{{nativeRowStatus(r)}}</small></h4><p v-for="(v,i) in r.values" :key="v.candidateId">候选{{i+1}}：{{v.text}}</p><ZiweiCandidateFacet v-for="f in r.facets" :key="f.key" :facet="f" :palace-name="r.name"/></article><p class="zy-note">{{sensitivity.boundary}}</p></template></div>
  <ZiweiLuDecadeReview :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiLuSmallLimitReview :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiLuChildhoodReview :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiLuFlowStemsReview :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiSourceTiming :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiFeixingChildhood :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiFeixingDecade :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiFeixingYear :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><ZiweiFeixingDynamicBody :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods" :topic-id="topicId"/><ZiweiFeixingTiming :candidate="candidate" :date="date" :time-index="timeIndex" :periods="periods"/><p class="zy-note">{{analysis.boundary}}</p><p class="zy-source">依据：<a v-for="s in analysis.sources" :key="s.url" :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a>。主题取舍与分层阅读顺序为观易的产品框架。</p>
 </section>
</template>
<style scoped>
.zy-timing{padding:32px 0 8px;border-top:1px solid #b99ac636;margin-top:28px}.zy-overline{font-size:13px;letter-spacing:.12em;color:#b69ac6;margin:0 0 12px}.zy-timing h3{font:400 28px/1.7 var(--serif);color:#e6cee7;margin:0 0 20px}.zy-timing h4{font-size:16px;font-weight:500;color:#dac1e3;margin:0}.zy-timing p{font-size:15px;line-height:2;color:#b6a2c4}.zy-timing .zy-summary{font-size:17px;color:#dfcde7}.zy-timing button,.zy-timing input{font:inherit}.zy-timing button{cursor:pointer}.zy-timing button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zy-layer-tabs{display:flex;flex-wrap:wrap;gap:20px;border-bottom:1px solid #b899c42b;margin-top:23px}.zy-layer-tabs button{border:0;border-bottom:2px solid transparent;background:none;min-height:46px;padding:8px 4px;color:#af95bf;font-size:15px}.zy-layer-tabs button[aria-pressed=true]{border-bottom-color:#daba8d;color:#e6c596}.zy-layer-tabs small{font-size:12px;margin-left:10px}.zy-layer{padding:12px 0}.zy-transforms{margin:20px 0}.zy-transforms>div{display:grid;grid-template-columns:230px 1fr;gap:25px;padding:14px 0;border-top:1px solid #a88bb925;font-size:14px;line-height:1.9}.zy-transforms dt{color:#c0a5cd}.zy-transforms .is-topic dt{color:#dfbe8f}.zy-transforms dt small{display:block;font-size:13px;color:#a48caf}.zy-transforms dd{color:#b7a3c4;margin:0}.zy-timing details{border-top:1px solid #ae8fbe30;padding:8px 0;margin-top:16px}.zy-timing summary{font-size:15px;min-height:44px;padding:9px 0;color:#cbb0d5;cursor:pointer}.zy-interactions article,.zy-sensitivity article{padding:17px 0;border-top:1px solid #aa8cbd26}.zy-interactions article p{margin-bottom:0}.zy-years{margin:27px 0}.zy-years>div{display:flex;gap:8px 16px;flex-wrap:wrap;margin-top:15px}.zy-years button{background:none;border:0;border-bottom:1px solid transparent;color:#b09ac0;font-size:14px;min-height:42px;padding:5px 0}.zy-years button[aria-pressed=true]{border-bottom-color:#dfbd8b;color:#e6c698}.zy-calendar-head{display:flex;justify-content:space-between;align-items:center;gap:20px;margin:30px 0 20px}.zy-calendar-head>div{display:flex;gap:18px;align-items:end}.zy-calendar-head label{display:grid;gap:7px;color:#b49ac3;font-size:13px}.zy-calendar-head input{min-height:44px;width:110px;max-width:100%;border:1px solid #b191c049;background:#100c17;border-radius:4px;color:#dfcde7;padding:7px 12px;font-size:15px}.zy-calendar-head button,.zy-sensitivity>button{min-height:44px;border:1px solid #b69ac04a;background:#2c2034;color:#ddc6e6;padding:8px 17px;border-radius:4px;font-size:14px}.zy-calendar-head button:disabled{opacity:.5;cursor:default}.zy-months{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;border:1px solid #ad8abc30;margin:20px 0 28px;background:#ad8abc30}.zy-months button{border:0;background:#17111e;color:#bea6cc;display:grid;text-align:left;gap:8px;padding:17px 18px;min-width:0;font-size:13px}.zy-months button[aria-pressed=true]{background:#302136;box-shadow:inset 0 0 0 1px #d4b183}.zy-months button>strong{font-size:18px;font-weight:400;color:#ddbd8f}.zy-months button small{font-size:12px;line-height:1.9;white-space:normal}.zy-months strong small{display:block;color:#b89cc7;margin-top:4px}.zy-timing .zy-note,.zy-timing .zy-source{font-size:13px;color:#a18bad;line-height:1.9}.zy-source a{color:#ceb0da;text-decoration:underline;text-underline-offset:3px;margin-inline:5px}.zy-sensitivity{margin:28px 0;padding:24px 0;border-top:1px solid #b395c12c}.zy-sensitivity article h4 small{font-size:13px;color:#d4b58b;margin-left:12px}.zy-sensitivity article p{font-size:14px;overflow-wrap:anywhere}.zy-error{color:#e8b596!important}@media(max-width:650px){.zy-timing h3{font-size:25px}.zy-transforms>div{grid-template-columns:1fr;gap:8px}.zy-calendar-head{display:block}.zy-calendar-head>div{margin-top:18px;flex-wrap:wrap}.zy-months{grid-template-columns:1fr 1fr}.zy-months button{padding:14px 12px}.zy-months button>strong{font-size:17px}.zy-layer-tabs{gap:16px}.zy-layer-tabs small{margin-left:6px}.zy-timing .zy-summary{font-size:16px}}@media(max-width:360px){.zy-months{grid-template-columns:1fr}}
.zy-frame-label{display:block;font-size:12px;color:#c8ab94;margin-bottom:4px}
.zy-joint{border-top:1px solid #ae8fbe30;padding:24px 0;margin-top:24px}.zy-joint button{min-height:44px;border:1px solid #b69ac04a;background:#2c2034;color:#ddc6e6;padding:8px 14px;border-radius:4px;font-size:14px;margin:5px 12px 5px 0}.zy-joint button:disabled{opacity:.5;cursor:default}.zy-joint-segment summary{overflow-wrap:anywhere}.zy-joint-segment p{font-size:14px;overflow-wrap:anywhere}
.zy-years button{min-width:0;max-width:100%;min-height:44px;overflow-wrap:anywhere}.zy-years button small{display:block;font-size:12px;line-height:1.7}
</style>




<style scoped>
.zy-layer-palace{min-width:0;border-top:1px solid #ae8fbe25;padding:10px 0}.zy-layer-palace p{margin:0 0 8px;font-size:13px;overflow-wrap:anywhere}.zy-layer-palace button{max-width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere;border:1px solid #b69ac04a;border-radius:4px;padding:8px 12px;font-size:13px;line-height:1.9;background:#2c2034;color:#ddc6e6;scroll-margin-top:90px}
</style>

<style scoped>
.zy-star-origin{min-width:0;max-width:100%;min-height:44px;border:1px solid #b69ac04a;border-radius:4px;padding:8px 12px;background:#2c2034;color:#ddc6e6;font-size:13px;line-height:1.9;text-align:left;white-space:normal;overflow-wrap:anywhere;scroll-margin-top:90px}
</style>
