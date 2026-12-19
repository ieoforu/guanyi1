<script setup>
import {computed,shallowRef,watch,onBeforeUnmount} from 'vue';
import ZiweiSynthesisSensitivity from './ZiweiSynthesisSensitivity.vue';
import ZiweiMethodSources from './ZiweiMethodSources.vue';
import ZiweiMethodOverview from './ZiweiMethodOverview.vue';
import ZiweiCitationLink from './ZiweiCitationLink.vue';
import ZiweiEventEvidenceReview from './ZiweiEventEvidenceReview.vue';
import ZiweiExplanationReview from './ZiweiExplanationReview.vue';
import ZiweiFlowMethodReview from './ZiweiFlowMethodReview.vue';
import ZiweiTransformationScopes from './ZiweiTransformationScopes.vue';
import ZiweiMigrationMatrix from './ZiweiMigrationMatrix.vue';
import {buildZiweiMigrationMatrixView} from '../ziweiMigrationMatrixView.js';
import ZiweiQuestionPeriodReading from './ZiweiQuestionPeriodReading.vue';
import {PROFESSIONAL_VERSION} from '../ziweiProfessionalChart.js';
import {analyzeZiweiLayers} from '../ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../ziweiTopicSynthesis.js';
import {reviewZiweiStructureReadings} from '../ziweiStructureReview.js';
import ZiweiSourceChecks from './ZiweiSourceChecks.vue';
import {revealZiweiReading} from '../ziweiReadingNavigation.js';
const props=defineProps({candidate:Object,analysis:Object,report:Object,periods:Object,packet:Object,date:String,timeIndex:Number,interpretation:Object,candidateCount:{type:Number,default:1}});
defineEmits(['select-topic','select-date','open-migration-palace']);
const result=computed(()=>synthesizeZiweiTopic(props.report,props.analysis||analyzeZiweiLayers(props.candidate,props.report.topic.id,props.periods,{date:props.date,timeIndex:props.timeIndex}),props.candidateCount));
const reviews=computed(()=>new Map(reviewZiweiStructureReadings(result.value).map(r=>[r.findingId,r])));
const findingReview=f=>reviews.value.get(f.id);
const basis=f=>findingReview(f).evidence;
const pending=f=>findingReview(f).pending;
const migrationMatrix=f=>buildZiweiMigrationMatrixView(f,findingReview(f));
const sections=computed(()=>{
 const methods=result.value.methods||[],assigned=new Set(methods.flatMap(m=>m.findingIds));
 return [{id:'shared',title:'本题共同盘面与基础象意',summary:'按当前候选及查询日期展示计算位置；以下分别进入两份资料的有限条件核对。',findings:result.value.findings.filter(f=>!assigned.has(f.id))},...methods.map(m=>({...m,findings:result.value.findings.filter(f=>m.findingIds.includes(f.id))}))];
});
const findingNodes=new Map();
const methodNodes=new Map();
const methodReturn=shallowRef(null),findingReturn=shallowRef(null);let active=true;
function clearReadingReturns(){methodReturn.value=null;findingReturn.value=null;}
watch(()=>[props.candidate,props.report,props.report?.topic?.id,props.periods,props.packet,props.date,props.timeIndex,props.interpretation,props.candidateCount],clearReadingReturns,{flush:'sync'});
onBeforeUnmount(()=>{active=false;clearReadingReturns();methodNodes.clear();findingNodes.clear();});
function returnElementMatches(element,selector,attribute,id){
 return element?.isConnected===true&&element.matches?.(selector)&&element.getAttribute?.(attribute)===id&&typeof element.focus==='function'&&typeof element.scrollIntoView==='function';
}
function setMethodNode(id,node){if(node&&active)methodNodes.set(id,node);else methodNodes.delete(id);}
function locateMethod(payload){
 if(!active)return;
 const id=typeof payload==='string'?payload:payload?.id;
 if(!result.value.methods?.some(m=>m.id===id)||!revealZiweiReading(methodNodes.get(id)))return;
 findingReturn.value=null;
 methodReturn.value=returnElementMatches(payload?.returnElement,'.zmo button','data-method-id',id)?{id,element:payload.returnElement}:null;
}
function returnToMethod(){
 const source=methodReturn.value;
 if(active&&source&&result.value.methods?.some(m=>m.id===source.id)&&returnElementMatches(source.element,'.zmo button','data-method-id',source.id))revealZiweiReading(source.element);
 clearReadingReturns();
}
function setFindingNode(id,node){if(node&&active)findingNodes.set(id,node);else findingNodes.delete(id);}
function locateFinding(payload){
 if(!active)return;
 const id=typeof payload==='string'?payload:payload?.findingId;
 if(!result.value.findings.some(f=>f.id===id)||!revealZiweiReading(findingNodes.get(id)))return;
 const owner=result.value.methods?.find(m=>m.findingIds.includes(id));
 if(methodReturn.value?.id!==owner?.id)methodReturn.value=null;
 findingReturn.value=returnElementMatches(payload?.returnElement,'.zms-uses button','data-finding-id',id)?{id,element:payload.returnElement}:null;
}
function returnToFindingSource(){
 const source=findingReturn.value;
 if(active&&source&&result.value.findings.some(f=>f.id===source.id)&&returnElementMatches(source.element,'.zms-uses button','data-finding-id',source.id))revealZiweiReading(source.element);
 findingReturn.value=null;
}
const methodStatus=s=>s==='not-covered'?'本主题尚未接入':s==='partial'?'部分条件待核':s==='shared-only'?'仅通用关系可核对':'有限条件可核对';
</script>
<template>
 <ZiweiExplanationReview v-if="interpretation?.isExplanationReview" :question="interpretation.text" :candidate="candidate" :topic="report.topic.name" :date="date" :version="PROFESSIONAL_VERSION" :synthesis="result"/>
 <ZiweiEventEvidenceReview :interpretation="interpretation" :synthesis="result" :topic-id="report.topic.id" :date="date" :candidate-count="candidateCount" @select-topic="$emit('select-topic',$event)"/>
 <ZiweiFlowMethodReview :review="result.flowMethodReview"/>
 <ZiweiQuestionPeriodReading :packet="packet" :candidate="candidate" :interpretation="interpretation" :topic-id="report.topic.id" :date="date" :time-index="timeIndex" @select-date="$emit('select-date',$event)"/>
 <ZiweiTransformationScopes :review="result.transformationScopeReview"/>
 <ZiweiSynthesisSensitivity v-if="packet?.candidates.length>1" :packet="packet" :topic-id="report.topic.id" :date="date" :time-index="timeIndex"/>
 <ZiweiMethodOverview :methods="result.methods" :reviews="[...reviews.values()]" @locate-method="locateMethod"/>
 <details class="zsy" aria-label="主题综合阅读"><summary>把这一主题的依据连起来</summary><p class="zsy-note">观易结构阅读 · {{result.candidateNote}}</p><p class="zsy-note">“已列引用可核对”只指当前登记的事实与引用；原条目状态、必要前提和运限是否进入分别标明。</p><p v-if="result.status==='held'" role="status">{{result.reason}}</p><section v-for="s in sections" :key="s.id" :ref="node=>setMethodNode(s.id,node)" tabindex="-1" :aria-label="s.title" class="zsy-method"><h3>{{s.title}}</h3><button v-if="methodReturn?.id===s.id" type="button" class="zsy-return" :aria-label="'返回本题资料覆盖中的'+s.title" @click="returnToMethod">返回本题资料覆盖</button><p>{{s.summary}}</p><template v-if="s.id!=='shared'"><p class="zsy-note">{{methodStatus(s.status)}}</p><details><summary>本资料当前覆盖与待核范围</summary><p>{{s.identity}}</p><ZiweiMethodSources :method="s" @locate="locateFinding"/><p>主题覆盖：{{s.coverage}}</p><ul><li v-for="l in s.limitations" :key="l">{{l}}</li></ul></details></template><article v-for="f in s.findings" :key="f.id" :ref="node=>setFindingNode(f.id,node)" tabindex="-1" :aria-label="f.title"><header><h4>{{f.title}}</h4><span class="zsy-statuses"><small v-for="badge in findingReview(f).badges" :key="badge.kind">{{badge.label}}</small></span></header><div v-if="findingReturn?.id===f.id" class="zsy-return-actions"><button type="button" class="zsy-return" :aria-label="'返回'+f.title+'的出处定位'" @click="returnToFindingSource">返回出处定位</button><button v-if="methodReturn?.id===s.id" type="button" class="zsy-return" :aria-label="'直接返回本题资料覆盖中的'+s.title" @click="returnToMethod">返回本题资料覆盖</button></div><p>{{f.text}}</p><details><summary>这条阅读依据什么，有哪些限制</summary><ZiweiSourceChecks :checks="findingReview(f).sourceChecks"/><p v-if="findingReview(f).missingRefs.length" class="zsy-note">本条部分引用尚未完整对应；已有可定位的依据分别保留，没有补齐缺项。</p><p v-if="findingReview(f).unresolvedFacts" class="zsy-note">本条引用中有明确待核的事实状态，其他已列依据不代为解除。</p><template v-if="migrationMatrix(f)"><ZiweiMigrationMatrix :finding="f" :review="findingReview(f)" :candidate="candidate" @open-origin="$emit('open-migration-palace',$event)"/><details class="zsy-raw-references"><summary>逐项原始事实与引用</summary><ul><li v-for="e in basis(f)" :key="e.id">{{e.text}}<small>{{e.roles.join('／')}}</small><ZiweiCitationLink :source="e.source"/></li></ul></details></template><template v-else><ul><li v-for="e in basis(f)" :key="e.id">{{e.text}}<small>{{e.roles.join('／')}}</small><ZiweiCitationLink :source="e.source"/></li></ul></template><details v-if="pending(f).length"><summary>本条仍待核的条件</summary><ul><li v-for="p in pending(f)" :key="p.id+p.text">{{p.text}}</li></ul></details><details v-if="f.checks?.length"><summary>逐项位置与状态</summary><ul><li v-for="c in f.checks" :key="c.id">{{c.text}}</li></ul></details><p class="zsy-note">位置来自当前候选的计算。{{f.qualification}}</p><p v-if="f.source?.identity" class="zsy-note">{{f.source.identity}}</p><p v-if="f.source" class="zsy-note">条目出处：<ZiweiCitationLink :source="f.source"/><span v-if="f.source.locator"> · {{f.source.locator}}</span><span v-if="f.source.pages?.length"> · PDF文件页 {{f.source.pages.join('、')}}；网络重排本与印本版次对应未核</span>。</p></details></article><p v-if="s.boundary" class="zsy-note">{{s.boundary}}</p></section><p class="zsy-note">{{result.boundary}}</p></details>
</template>
<style scoped>
.zsy{border-block:1px solid #b699c42e;margin:26px 0;padding:9px 0}.zsy summary{font-size:15px;line-height:1.9;color:#d1b4dc;cursor:pointer;min-height:44px;padding:9px 0}.zsy-method{margin-top:28px;border-top:1px solid #ae8dbe35;padding-top:18px}.zsy-method h3{font-size:18px;font-weight:500;line-height:1.8;color:#dfc6e7;margin:0 0 14px;overflow-wrap:anywhere}.zsy article{padding:22px 0;border-top:1px solid #ae8dbe25}.zsy header{display:flex;justify-content:space-between;gap:14px;align-items:center}.zsy h4{font-size:17px;font-weight:500;color:#e0c28f;margin:0}.zsy p{font-size:15px;line-height:2;color:#c2aacd;overflow-wrap:anywhere}.zsy .zsy-note{font-size:13px;color:#a48bad}.zsy header small{font-size:12px;color:#bd9bab;white-space:nowrap}.zsy article details{border-top:1px solid #ae8dbe20;margin-top:15px;padding-top:7px}.zsy li{font-size:14px;color:#bda5c9;line-height:1.9;margin:14px 0;overflow-wrap:anywhere}.zsy ul{padding-left:22px}.zsy li small{display:block;color:#aa8cb6;font-size:12px}.zsy a{font-size:12px;color:#cdb0d8;text-decoration:underline;text-underline-offset:3px}@media(max-width:600px){.zsy header{align-items:start}.zsy h4{font-size:16px}}
.zsy article{scroll-margin-top:90px}.zsy article:focus{outline:1px solid #deb98b;outline-offset:3px}
.zsy header{flex-wrap:wrap;align-items:flex-start}.zsy h4{min-width:0;max-width:100%;overflow-wrap:anywhere}.zsy-statuses{display:flex;flex-wrap:wrap;gap:4px 10px;min-width:0;max-width:100%}.zsy .zsy-statuses small{white-space:normal;overflow-wrap:anywhere;line-height:1.7}
.zsy-method{scroll-margin-top:90px}.zsy-method:focus-visible{outline:2px solid #dfbd8b;outline-offset:4px}
.zsy-return-actions{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.zsy .zsy-return{min-height:44px;max-width:100%;padding:8px 12px;border:1px solid #b699c43d;border-radius:4px;background:#2d2035;color:#dec5e7;font:inherit;font-size:13px;line-height:1.9;overflow-wrap:anywhere;cursor:pointer}.zsy .zsy-return:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>



