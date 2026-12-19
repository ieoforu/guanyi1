<script setup>
import {computed,ref,shallowRef,watch,nextTick,onBeforeUnmount} from 'vue';
import ZiweiTopicGuide from './ZiweiTopicGuide.vue';
import {reviewReadingChart} from '../ziweiReadingLens.js';
import {analyzeZiweiLayers} from '../ziweiDynamics.js';
import {buildTopicReading} from '../ziweiTopicReading.js';
import ZiweiQuestionAnswer from './ZiweiQuestionAnswer.vue';
import ZiweiDecisionComparison from './ZiweiDecisionComparison.vue';
import ZiweiTopicSynthesis from './ZiweiTopicSynthesis.vue';
import ZiweiTalentSourceReading from './ZiweiTalentSourceReading.vue';
import ZiweiRelationship from './ZiweiRelationship.vue';
import ZiweiPartnershipSourceReading from './ZiweiPartnershipSourceReading.vue';
import ZiweiFeixingReview from './ZiweiFeixingReview.vue';
import ZiweiTiming from './ZiweiTiming.vue';
import ZiweiSourceReading from './ZiweiSourceReading.vue';
import ZiweiCareerSourceReading from './ZiweiCareerSourceReading.vue';
import ZiweiRomanceSourceReading from './ZiweiRomanceSourceReading.vue';
import ZiweiTopicAnalysis from './ZiweiTopicAnalysis.vue';
import ZiweiTopicReadingNav from './ZiweiTopicReadingNav.vue';
import ZiweiTopicReadingSection from './ZiweiTopicReadingSection.vue';
import {ZIWEI_TOPIC_READING_SECTIONS,ZIWEI_NO_READING_SECTIONS} from '../ziweiTopicReadingSections.js';
import {revealZiweiReading} from '../ziweiReadingNavigation.js';
const props=defineProps({candidate:Object,packet:Object,periods:Object,date:String,timeIndex:Number,topic:String,interpretation:Object,question:String,task:String,criterion:String,realContext:String,referenceDate:String,decisionContextReady:Boolean,layerPalaceReturn:Object});
defineEmits(['verify','select-date','select-topic','set-background-role','context-ready','open-palace','open-migration-palace','open-layer-palace','open-layer-star']);
const chart=computed(()=>props.candidate?.chart);
const query=computed(()=>({date:props.date,timeIndex:Number(props.timeIndex)}));
const verified=computed(()=>props.candidate&&reviewReadingChart(props.candidate));
const report=computed(()=>{
 if(!props.candidate)return null;
 if(verified.value.status!=='ready')return {...verified.value,limit:'请按当前资料重新生成命盘。'};
 return buildTopicReading(props.candidate,props.topic,props.periods,query.value);
});
const analysis=computed(()=>analyzeZiweiLayers(props.candidate,props.topic,props.periods,query.value));
const readingSections=computed(()=>{const value=report.value;return value&&value.status!=='held'?ZIWEI_TOPIC_READING_SECTIONS:ZIWEI_NO_READING_SECTIONS;});
const readingNavigationElement=ref(null),readingNavigationReturn=shallowRef(null),readingSectionNodes=new Map();let readingNavigationToken=0,readingNavigationActive=true;
const readingSection=id=>ZIWEI_TOPIC_READING_SECTIONS.find(s=>s.id===id);
function clearReadingNavigation(){readingNavigationToken++;readingNavigationReturn.value=null;}
watch([()=>props.candidate,()=>props.packet,()=>props.periods,()=>props.date,()=>props.timeIndex,()=>props.topic,()=>props.interpretation,()=>props.question,()=>props.task,()=>props.criterion,()=>props.realContext,()=>props.referenceDate,()=>props.decisionContextReady,readingSections],clearReadingNavigation,{flush:'sync'});
onBeforeUnmount(()=>{readingNavigationActive=false;clearReadingNavigation();readingSectionNodes.clear();});
function setReadingSectionNode({id,element}={}){if(!readingSection(id))return;if(!element){readingSectionNodes.delete(id);return;}if(readingNavigationActive)readingSectionNodes.set(id,element);}
function currentReadingNavigationSource(element,id){return element?.isConnected&&readingNavigationElement.value?.contains(element)&&element.matches?.('.ztrn button')&&element.getAttribute('data-reading-destination')===id;}
function currentReadingSectionNode(element,id){return element?.isConnected&&element.getAttribute('data-reading-section')===id&&readingSectionNodes.get(id)===element;}
async function navigateReadingSection({id,returnElement}={}){
 if(!readingNavigationActive||!readingSections.value.some(s=>s.id===id)||!currentReadingNavigationSource(returnElement,id))return;
 const target=readingSectionNodes.get(id);if(!currentReadingSectionNode(target,id))return;
 clearReadingNavigation();const token=readingNavigationToken;await nextTick();
 if(!readingNavigationActive||token!==readingNavigationToken||!readingSections.value.some(s=>s.id===id)||!currentReadingNavigationSource(returnElement,id)||!currentReadingSectionNode(target,id))return;
 if(revealZiweiReading(target))readingNavigationReturn.value={id,returnElement};
}
function returnToReadingNavigation(){
 const source=readingNavigationReturn.value;
 if(readingNavigationActive&&source&&readingSections.value.some(s=>s.id===source.id)&&currentReadingNavigationSource(source.returnElement,source.id))revealZiweiReading(source.returnElement);
 clearReadingNavigation();
}
</script>
<template>
<section v-if="report?.status==='held'" class="zp-topic-held" role="status">
<h4>本命资料需要重新核对</h4>
<p>{{report.reason}}</p>
<p>{{report.limit}}</p>
</section>
<template v-else-if="report">
<ZiweiTopicReadingSection :section="readingSection('overview')" :active="readingNavigationReturn?.id==='overview'" @heading="setReadingSectionNode" @return-navigation="returnToReadingNavigation"/>
<ZiweiQuestionAnswer @set-background-role="$emit('set-background-role',$event)" :interpretation="interpretation" :question="question" :task="task" :criterion="criterion" :real-context="realContext" :topic-name="report.topic.name" :topic-id="topic" :reference-date="referenceDate" :date="date" :birth-date="candidate.options.dateStr" @select-topic="$emit('select-topic',$event)" @select-date="$emit('select-date',$event)"/>
<ZiweiDecisionComparison v-if="interpretation.taskLabel==='现实选择'" :question="question" :real-context="realContext" @context-ready="$emit('context-ready',$event)"/>
<ZiweiTopicGuide @select-date="$emit('select-date',$event)" :candidate="candidate" :report="report" :analysis="analysis" :interpretation="interpretation" :date="date" :time-index="timeIndex" :count="packet.candidates.length" :incomplete="Boolean(packet.invalidSamples||packet.unavailableCandidates?.length)"/>
<button v-if="['career','money'].includes(topic)" type="button" class="zg-verify" @click="$emit('verify')">查看下月前瞻检验规则 ↗</button>
<ZiweiRelationship v-if="topic==='relationship'" :primary="candidate" :primary-input="packet.input" :date="date" :time-index="timeIndex"/>
<div ref="readingNavigationElement">
<ZiweiTopicReadingNav :sections="readingSections" :active-key="readingNavigationReturn?.id" @navigate="navigateReadingSection"/>
</div>
<details class="zg-more" :open="task==='explanation-review'" ><summary>主题论证与逐条依据</summary>
<ZiweiTopicReadingSection :section="readingSection('argument')" :active="readingNavigationReturn?.id==='argument'" @heading="setReadingSectionNode" @return-navigation="returnToReadingNavigation"/>
<ZiweiTopicSynthesis :analysis="analysis" @open-migration-palace="$emit('open-migration-palace',$event)" @select-date="$emit('select-date',$event)" :interpretation="interpretation" @select-topic="$emit('select-topic',$event)" :candidate="candidate" :report="report" :periods="periods" :candidate-count="packet.candidates.length" :packet="packet" :date="date" :time-index="Number(timeIndex)"/>
<ZiweiTalentSourceReading v-if="topic==='self'" :candidate="candidate"/>
<ZiweiPartnershipSourceReading v-if="topic==='business'" :candidate="candidate" :question="question"/>
<p v-if="topic==='family'" class="zp-note">飞星家道条文在此只核田宅为体的背景与路径；上方家庭主题的子女、父母等入口继续分别观察，不由家道推断亲子沟通、照护责任或生育健康。</p>
<p v-if="topic==='money'" class="zp-note">后天财产条文以田宅为体，收入、经营盈亏与实际回款继续分别核对；原文要求研究的性格取舍条件尚未核定，不据路径判断财务结果。</p>
<ZiweiFeixingReview v-if="['home','career','study','family','money'].includes(topic)" :candidate="candidate" :branch-index="chart.palaces.find(p=>p.name===(['home','family','money'].includes(topic)?'田宅':topic==='study'?'父母':'兄弟'))?.branchIndex" :initial-profile="topic==='home'?'property':topic==='family'?'family-background':topic==='money'?'earned-wealth':topic==='study'?'study':'career-achievement'"/>
</details>
<details class="zg-more" ><summary>年月、运限与出生候选</summary>
<ZiweiTopicReadingSection :section="readingSection('timing')" :active="readingNavigationReturn?.id==='timing'" @heading="setReadingSectionNode" @return-navigation="returnToReadingNavigation"/>
<ZiweiTiming @open-layer-star="$emit('open-layer-star',$event)" :restore-palace="layerPalaceReturn" @open-layer-palace="$emit('open-layer-palace',$event)" :candidate="candidate" :packet="packet" :periods="periods" :date="date" :time-index="timeIndex" :topic-id="topic" @select-date="$emit('select-date',$event)"/>
</details>
<details class="zg-more" ><summary>文献与口径对照</summary>
<ZiweiTopicReadingSection :section="readingSection('sources')" :active="readingNavigationReturn?.id==='sources'" @heading="setReadingSectionNode" @return-navigation="returnToReadingNavigation"/>
<ZiweiSourceReading :candidate="candidate" :topic="report.topic" :periods="periods" :date="date" :time-index="Number(timeIndex)"/>
<ZiweiCareerSourceReading v-if="topic==='career'" :candidate="candidate" :packet="packet"/>
<ZiweiRomanceSourceReading v-if="['romance','marriage'].includes(topic)" :candidate="candidate"/>
</details>
<details class="zg-more" ><summary>本命宫位与星曜组合</summary>
<ZiweiTopicReadingSection :section="readingSection('natal')" :active="readingNavigationReturn?.id==='natal'" @heading="setReadingSectionNode" @return-navigation="returnToReadingNavigation"/>
<ZiweiTopicAnalysis :report="report"/>
<div class="zp-topic-facts">
<button v-for="p in report.facts" :key="p.branchIndex" type="button" :data-topic-branch="p.branchIndex" :aria-label="'查看本命'+p.name+'的宫位细读'" @click="$emit('open-palace',{candidate,topicId:topic,branchIndex:p.branchIndex})">
<small>{{p.ganzhi}}</small>
<strong>{{p.name}}</strong>
<span>{{p.majorStars.map(s=>s.name).join('、')||'无主星'}}</span>
</button>
</div>
</details>
<details class="zg-more" ><summary>适用条件与解读限度</summary>
<ZiweiTopicReadingSection :section="readingSection('limits')" :active="readingNavigationReturn?.id==='limits'" @heading="setReadingSectionNode" @return-navigation="returnToReadingNavigation"/>
<div class="zp-layers">
<article v-for="l in report.layers" :key="l.name">
<h4>{{l.name}}</h4>
<p>{{l.text}}</p>
</article>
</div>
<h4>把几种可能分开</h4>
<p>{{report.topic.alternatives}}</p>
<p>{{report.limit}}</p>
<details>
<summary>本次解释的条件与依据</summary>
<ul>
<li v-for="c in report.conditions" :key="c.name">{{c.name}}：{{c.status}}</li>
</ul>
<p>主题宫位组织与上述综合顺序是观易的阅读框架；星曜、宫位、四化和运限位置由所选排盘口径计算。两者身份分别说明。</p>
</details>
</details>
</template>
</template>

<style scoped>
.zg-more{margin:0;border-top:1px solid #aa90b844;padding:0}
.zg-more>summary,.zg-verify{font:inherit;font-size:16px;cursor:pointer;line-height:1.65;min-height:48px;color:#e3c797;padding:16px 4px}
.zg-more[open]>summary{color:#f4d7a8}.zg-more[open]{padding-bottom:20px}
.zg-verify{background:none;border:0;padding:4px 0;text-align:left}

p,li{font-size:15px;line-height:2.05;color:#baa8c6;max-width:1000px;overflow-wrap:anywhere}h4{font-size:18px;font-weight:500;color:#dfc18f;line-height:1.9}details{border-top:1px solid #a689b52b;padding-top:8px;margin-top:22px;min-width:0}summary{min-height:44px;padding:10px 0;font-size:15px;line-height:1.9;color:#ccb0d5;cursor:pointer;overflow-wrap:anywhere}summary:focus-visible,button:focus-visible{outline:2px solid #deb98b;outline-offset:3px}a{color:#d3b3df;text-decoration:underline;text-underline-offset:3px}.zp-note{font-size:13px}.zp-lead{font-size:17px;color:#dbc9e4}.zp-message{padding:24px;border-left:2px solid #d6b386;background:#251b2133;margin-top:24px}.zp-topic-facts{display:flex;flex-wrap:wrap;gap:12px 30px;margin:27px 0}.zp-topic-facts button{display:grid;text-align:left;gap:5px;padding:14px 18px;background:#24182d66;border:1px solid #b091bf2b;min-width:135px;color:#cebadb;font:inherit;font-size:14px;min-height:44px;cursor:pointer}.zp-topic-facts strong{font-size:18px;font-weight:400}.zp-topic-facts small{color:#a78db6;font-size:12px}.zp-layers{display:grid;grid-template-columns:repeat(3,1fr);gap:25px;border-block:1px solid #b397c32b;margin:25px 0;padding:22px 0}.zp-layers h4{color:#ddbf95}.zp-layers p{font-size:14px;margin-bottom:0}@media(max-width:600px){p,li{font-size:15px}.zp-layers{grid-template-columns:1fr;gap:20px}.zp-topic-facts{gap:10px}.zp-topic-facts button{flex:1;min-width:120px}}
.zp-topic-facts button{scroll-margin-top:90px}
</style>



