<script setup>
import {ref,shallowRef,computed,watch,markRaw,onBeforeUnmount,nextTick} from 'vue';
import {buildProfessionalChart,buildProfessionalChartAsync,professionalFormInput,professionalPeriods,palaceFlights,periodTransformations} from '../ziweiProfessionalChart.js';
import {PROFESSIONAL_TOPICS} from '../ziweiTopicCatalog.js';
import {ZIWEI_BRANCH_POSITIONS} from '../ziweiBase.js';
import {readZiweiPalace} from '../ziweiPalaceReading.js';
import ZiweiBirthFields from './ZiweiBirthFields.vue';
import {reviewZiweiPeriodFlightSource} from '../ziweiPeriodFlightSource.js';
import ZiweiFlightLines from './ZiweiFlightLines.vue';
import ZiweiTrineLines from './ZiweiTrineLines.vue';
import ZiweiLifeOverview from './ZiweiLifeOverview.vue';
import {buildZiweiPalaceLifeReading,ziweiTransformationReading} from '../ziweiLifeReading.js';
import ZiweiLazyPanel from './ZiweiLazyPanel.vue';
import ZiweiRangeCoverage from './ZiweiRangeCoverage.vue';
import ZiweiStarNoteBasis from './ZiweiStarNoteBasis.vue';
import {ZIWEI_FLIGHT_COLORS} from '../ziweiFlightRoutes.js';
import ZiweiPeriodBasis from './ZiweiPeriodBasis.vue';
import ZiweiMonthStepper from './ZiweiMonthStepper.vue';
import ZiweiSourceBorrowing from './ZiweiSourceBorrowing.vue';
import ZiweiSourcePairs from './ZiweiSourcePairs.vue';
import ZiweiSourceFlanking from './ZiweiSourceFlanking.vue';
import ZiweiSourceRelationshipPairs from './ZiweiSourceRelationshipPairs.vue';
import ZiweiEmptyPalaceReading from './ZiweiEmptyPalaceReading.vue';
import ZiweiStructureReading from './ZiweiStructureReading.vue';
import {interpretZiweiQuestion} from '../ziweiQuestion.js';
import {resolveZiweiDecadeTarget} from '../ziweiDecadeYearNavigation.js';
import {firstZiweiQueryDate} from '../ziweiPeriodBasis.js';
import {shiftZiweiQuery,ZIWEI_QUERY_HOURS} from '../ziweiQueryNavigation.js';
import ZiweiStarLookup from './ZiweiStarLookup.vue';
import {buildZiweiStarLookup,resolveZiweiStarLookupSelection} from '../ziweiStarLookup.js';
import {reviewZiweiBirthCalendar} from '../ziweiBirthCalendar.js';
import ZiweiLeapMonthBasis from './ZiweiLeapMonthBasis.vue';
import {reviewZiweiBoardLayer,describeZiweiBoardPalace} from '../ziweiBoardLayer.js';
import ZiweiNatalPairComparison from './ZiweiNatalPairComparison.vue';
import {ziweiNatalCandidateOption} from '../ziweiNatalPairComparison.js';
import {resolveZiweiNatalPairNavigation} from '../ziweiNatalPairNavigation.js';
import {resolveZiweiTopicPalaceNavigation,resolveZiweiMigrationOriginReturn,loadZiweiMigrationNavigation,buildZiweiMigrationOriginContext,resolveZiweiLayerPalaceReturn,loadZiweiLayerPalaceNavigation,buildZiweiLayerPalaceContext} from '../ziweiTopicPalaceNavigation.js';
import {revealZiweiReading} from '../ziweiReadingNavigation.js';
import ZiweiMigrationOriginContext from './ZiweiMigrationOriginContext.vue';
import ZiweiNatalMetadataReview from './ZiweiNatalMetadataReview.vue';
import ZiweiLayerPalaceContext from './ZiweiLayerPalaceContext.vue';
import ZiweiLayerStarContext from './ZiweiLayerStarContext.vue';
import {loadZiweiLayerStarNavigation,resolveZiweiLayerStarReturn,buildZiweiLayerStarContext} from '../ziweiLayerStarIdentity.js';
import ZiweiPalaceNavigator from './ZiweiPalaceNavigator.vue';
import {buildZiweiBoardNavigation,resolveZiweiBoardNavigation} from '../ziweiBoardNavigation.js';
import {reviewZiweiNatalMetadata,ziweiNatalMetadataValue} from '../ziweiNatalMetadata.js';
import {withZiweiCalculationScope} from '../ziweiCalculationScope.js';
const defaults=()=>({calendarType:'solar',date:'',time:'',birthSecond:'',gender:'',lunarYear:'',lunarMonth:1,lunarDay:1,isLeapMonth:false,province:'',city:'',longitude:'',timeZone:'Asia/Shanghai',recordBasis:'legal-clock',calculationBasis:'true-solar',dayBoundary:'compare',leapRule:'split',algorithm:'zhongzhou',transformationTable:'software',yearDivide:'normal',horoscopeDivide:'normal',ageDivide:'normal',rangeEnd:''});
const flightSource=ref('palace');
const showFlightLines=ref(false),flightKinds=ref(['禄','权','科','忌']);
const form=ref(defaults()),packet=ref(null),selectedId=ref(''),selectedBranch=ref(null),isDemo=ref(true),error=ref(''),notice=ref('');
const building=ref(false),buildProgress=ref('');let buildToken=0,stopBuildYield=null;
function cancelBuild(message='排盘已取消，可重新提交出生资料。'){
 buildToken++;stopBuildYield?.();building.value=false;buildProgress.value='';if(message)notice.value=message;
}
function waitForBuildYield(paint){
 return new Promise(resolve=>{
  let frame=null,timer=null,finished=false;
  const finish=()=>{if(finished)return;finished=true;if(frame!==null)cancelAnimationFrame(frame);if(timer!==null)clearTimeout(timer);if(stopBuildYield===finish)stopBuildYield=null;resolve();};
  stopBuildYield=finish;
  if(paint&&typeof requestAnimationFrame==='function')frame=requestAnimationFrame(()=>{frame=null;timer=setTimeout(finish,0);});else timer=setTimeout(finish,0);
 });
}
let boardActive=true;
onBeforeUnmount(()=>{boardActive=false;cancelBuild('');clearNatalPairReturn();clearTopicPalaceReturn();});
const view=ref('standard'),scope=ref('origin'),periodDate=ref('2026-11-27'),periodTime=ref(0),periods=ref(null),periodError=ref(''),topic=ref('career'),tab=ref('reading'),question=ref(''),task=ref('structure'),criterion=ref(''),realContext=ref('');
const register=shallowRef([]),contentTabs=ref(null);
function openVerification(){
 tab.value='verify';
 nextTick(()=>{
  if(tab.value==='verify')revealZiweiReading(contentTabs.value?.querySelector('[aria-pressed="true"]'));
 });
}
const periodNavigationNote=ref('');
const periodDateElement=ref(null);
const periodReturnElement=ref(null);
const natalPairReturn=shallowRef(null),palaceReadingElement=ref(null);let natalPairToken=0;
const topicPalaceReturn=shallowRef(null),topicReturnPending=ref(false),topicContentElement=ref(null),palaceReadingContentElement=ref(null);let topicPalaceToken=0;
const queryStep=ref('year'),queryStepLabel=computed(()=>({year:'一年',month:'一个月',day:'一日',hour:'一时段'}[queryStep.value]));
const candidate=computed(()=>packet.value?.candidates.find(c=>c.id===selectedId.value));
const chart=computed(()=>candidate.value?.chart);
const metadataByCandidate=computed(()=>new Map((packet.value?.candidates||[]).map(c=>[c,withZiweiCalculationScope(()=>reviewZiweiNatalMetadata(c))])));
const natalMetadata=computed(()=>metadataByCandidate.value.get(candidate.value));
const metadataValue=(c,key)=>ziweiNatalMetadataValue(metadataByCandidate.value.get(c),key);
const metadataGender=c=>metadataValue(c,'gender')==='待核'?'排盘性别待核':metadataValue(c,'gender')+'命';
const metadataBureau=c=>metadataValue(c,'fiveElementsClass')==='待核'?'五行局待核':metadataValue(c,'fiveElementsClass');
const birthCalendar=computed(()=>reviewZiweiBirthCalendar(packet.value));
const starLookup=computed(()=>buildZiweiStarLookup(candidate.value)),chartElement=ref(null);
const cycleDetailsOpen=ref(false),cycleDetailsElement=ref(null),locatedCycle=ref('');
const starReading=shallowRef(null);let starReadingToken=0;
function clearStarReading(){starReadingToken++;starReading.value=null;}
watch([packet,candidate,selectedBranch,tab],clearStarReading,{flush:'sync'});
onBeforeUnmount(clearStarReading);
function currentStarReading(){
 const source=starReading.value;
 if(!boardActive||!source||source.candidate!==candidate.value||source.model!==starLookup.value||tab.value!=='reading'||source.target.branchIndex!==selectedBranch.value)return null;
 return resolveZiweiStarLookupSelection(candidate.value,starLookup.value,source.row)?source:null;
}
const starReadingContext=computed(()=>currentStarReading());
const isLookupStar=(name,kind)=>starReadingContext.value?.target.name===name&&starReadingContext.value.target.kind===kind;
async function readLookupStar({row,returnElement}={}){
 clearStarReading();const current=candidate.value,model=starLookup.value,target=resolveZiweiStarLookupSelection(current,model,row);
 if(!boardActive||!target)return;
 selectedBranch.value=target.branchIndex;tab.value='reading';
 if(target.kind==='adjective')view.value='all';else if(target.kind==='support'&&view.value==='simple')view.value='standard';
 locatedCycle.value=target.listType==='cycle'?target.field:'';
 if(target.listType==='cycle'||target.kind==='adjective')cycleDetailsOpen.value=true;
 const source={candidate:current,model,row,target,returnElement};starReading.value=source;const token=starReadingToken;
 await nextTick();
 if(token!==starReadingToken||currentStarReading()!==source)return;
 const nodes=[...(palaceReadingContentElement.value?.querySelectorAll(target.listType==='cycle'?'[data-cycle-field]':'[data-reading-star]')||[])].filter(node=>node.isConnected!==false&&(target.listType==='cycle'?node.getAttribute('data-cycle-field')===target.field:node.getAttribute('data-reading-star')===target.name&&node.getAttribute('data-reading-kind')===target.kind));
 if(nodes.length===1)revealZiweiReading(nodes[0]);
}
function returnToStarLookup(){
 const source=currentStarReading(),element=source?.returnElement;
 if(element?.isConnected&&typeof element.focus==='function'&&typeof element.scrollIntoView==='function')revealZiweiReading(element);
 clearStarReading();
}
watch(()=>[candidate.value,selectedBranch.value],()=>{cycleDetailsOpen.value=false;locatedCycle.value='';},{flush:'sync'});
function toggleCycleDetails(event){if(event.target===cycleDetailsElement.value)cycleDetailsOpen.value=event.target.open;}
async function selectStar(row){
 const current=candidate.value,target=resolveZiweiStarLookupSelection(current,starLookup.value,row);if(!target)return;
 clearBoardReadingReturn();
 clearStarReading();
 selectedBranch.value=target.branchIndex;tab.value='reading';
 if(target.kind==='adjective')view.value='all';else if(target.kind==='support'&&view.value==='simple')view.value='standard';
 locatedCycle.value=target.listType==='cycle'?target.field:'';
 if(target.listType==='cycle')cycleDetailsOpen.value=true;
 await nextTick();
 if(candidate.value!==current||selectedBranch.value!==target.branchIndex||!resolveZiweiStarLookupSelection(current,starLookup.value,row))return;
 const element=target.listType==='cycle'?cycleDetailsElement.value?.querySelector(`[data-cycle-field="${target.field}"]`):chartElement.value?.querySelector(`[data-branch-index="${target.branchIndex}"]`);element?.focus({preventScroll:true});element?.scrollIntoView({block:'nearest'});
}
const palaces=computed(()=>chart.value?.palaces||[]);
const selected=computed(()=>palaces.value.find(p=>p.branchIndex===selectedBranch.value));
const related=computed(()=>selected.value?[4,8,6].map(n=>(selected.value.branchIndex+n)%12):[]);
const reading=computed(()=>chart.value&&selected.value?readZiweiPalace(chart.value,selectedBranch.value,{bodyFlagStatus:natalMetadata.value?.fields.bodyFlags.status}):null);
const lifeDetail=computed(()=>buildZiweiPalaceLifeReading(reading.value));
const flights=computed(()=>candidate.value&&selected.value?palaceFlights(candidate.value,selectedBranch.value):[]);
const boardLayer=computed(()=>reviewZiweiBoardLayer(scope.value,periods.value));
const activePeriod=computed(()=>boardLayer.value.status==='ready'?periods.value?.[scope.value]:null);
const activeLayerBranch=computed(()=>palaces.value.find(p=>p.index===activePeriod.value?.index)?.branchIndex);
const selectedTrineLabel=computed(()=>selected.value ? palaceIdentity(selected.value).context+'的三方四正' : '三方四正');
const transformations=computed(()=>candidate.value&&activePeriod.value?periodTransformations(candidate.value,activePeriod.value):[]);
const boardNavigation=computed(()=>buildZiweiBoardNavigation(candidate.value,boardLayer.value,natalMetadata.value?.status==='held'?'held':natalMetadata.value?'ready':'held'));
const boardReadingReturn=shallowRef(null);let boardReadingToken=0;
function clearBoardReadingReturn(){boardReadingToken++;boardReadingReturn.value=null;}
watch([packet,candidate,selectedBranch,tab,periodDate,periodTime,scope,starReading,topicPalaceReturn,natalPairReturn],clearBoardReadingReturn,{flush:'sync'});
onBeforeUnmount(clearBoardReadingReturn);
function boardNavigationTarget(row){return boardActive?resolveZiweiBoardNavigation(candidate.value,boardNavigation.value,row):null;}
function selectBoardNavigation(row){const p=boardNavigationTarget(row);if(p){clearBoardReadingReturn();selectPalace(p);}}
async function locateBoardNavigation(row){
 const current=candidate.value,p=boardNavigationTarget(row);if(!p||selectedBranch.value!==p.branchIndex)return;
 clearBoardReadingReturn();const token=boardReadingToken;await nextTick();
 if(token!==boardReadingToken||candidate.value!==current||selectedBranch.value!==p.branchIndex||!boardNavigationTarget(row))return;
 const node=chartElement.value?.querySelector(`[data-branch-index="${p.branchIndex}"]`);
 if(node?.isConnected){node.focus({preventScroll:true});node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});}
}
async function readBoardNavigation({row,returnElement,from}={}){
 const current=candidate.value,model=boardNavigation.value,p=boardNavigationTarget(row);if(!p||selectedBranch.value!==p.branchIndex)return;
 clearBoardReadingReturn();clearStarReading();clearTopicPalaceReturn();clearNatalPairReturn();tab.value='reading';
 const source={candidate:current,model,row,returnElement,returnLabel:from==='board'?'返回所选宫':'返回宫位选择'};boardReadingReturn.value=source;const token=boardReadingToken;await nextTick();
 if(token!==boardReadingToken||!currentBoardReadingReturn())return;
 const node=palaceReadingElement.value;if(node?.isConnected){node.focus({preventScroll:true});node.scrollIntoView({block:'start',behavior:'auto'});}
}
function currentBoardReadingReturn(){
 const s=boardReadingReturn.value;return s&&boardActive&&tab.value==='reading'&&s.candidate===candidate.value&&s.model===boardNavigation.value&&s.row.branchIndex===selectedBranch.value&&boardNavigationTarget(s.row)?s:null;
}
function returnToBoardNavigation(){const s=currentBoardReadingReturn();if(s?.returnElement?.isConnected)revealZiweiReading(s.returnElement);clearBoardReadingReturn();}
function readBoardPalace(p,event){if(!palaces.value.includes(p))return;return readBoardNavigation({row:boardNavigation.value.rows.find(r=>r.branchIndex===p.branchIndex),returnElement:event?.currentTarget,from:'board'});}
const periodFlight=computed(()=>candidate.value?reviewZiweiPeriodFlightSource(candidate.value,periodDate.value,Number(periodTime.value),periods.value,scope.value):{status:'held',flights:[]});
const shownFlights=computed(()=>flightSource.value==='period'?periodFlight.value.flights:flights.value);
watch(scope,layer=>{if(layer==='origin')flightSource.value='palace';});
const activeTopic=computed(()=>PROFESSIONAL_TOPICS.find(t=>t.id===topic.value)||PROFESSIONAL_TOPICS[0]);
const scopeLabels=computed(()=>({origin:'本命',decadal:periods.value?.decadal?.name||'大限',age:'小限',yearly:'流年',monthly:'流月',daily:'流日',hourly:'流时'}));
const firstPeriodDate=computed(()=>{
 if(!candidate.value)return '';
 try{return firstZiweiQueryDate(candidate.value.options,Number(periodTime.value));}
 catch{return '';}
});
const periodYears=computed(()=>{
 const year=Number(periodDate.value.slice(0,4)),birth=Number(firstPeriodDate.value.slice(0,4));
 if(!year||!birth)return [];
 const start=Math.max(birth,Math.min(year-3,2093));
 return Array.from({length:Math.min(7,2100-start)},(_,i)=>start+i);
});
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const questionReferenceDate=ref(today()),decisionContextReady=ref(false);
const backgroundOverrides=ref([]);
watch(()=>[question.value,task.value],()=>{backgroundOverrides.value=[];},{flush:'sync'});
const questionIntent=computed(()=>interpretZiweiQuestion({question:question.value,task:task.value,criterion:criterion.value,realContext:realContext.value,topicName:PROFESSIONAL_TOPICS.find(t=>t.id===topic.value)?.name||'',referenceDate:questionReferenceDate.value,structuredDecisionContext:decisionContextReady.value,backgroundOverrides:backgroundOverrides.value}));
watch([candidate,questionIntent,periodTime,topic,tab],()=>{periodReturnElement.value=null;},{flush:'sync'});
watch([packet,candidate,selectedBranch,tab,periodDate,periodTime,scope],clearNatalPairReturn,{flush:'sync'});
// Decision drafts clear on unmount; that derived readiness change is not a new
// question. Watch the user's actual context while preserving that privacy rule.
watch([packet,candidate,selectedBranch,topic,question,task,criterion,realContext,questionReferenceDate,backgroundOverrides,periodDate,periodTime,scope],clearTopicPalaceReturn,{flush:'sync'});
watch(tab,value=>{if(value!=='reading'&&!(value==='topic'&&topicReturnPending.value))clearTopicPalaceReturn();},{flush:'sync'});
function clearTopicPalaceReturn(){topicPalaceToken++;topicPalaceReturn.value=null;topicReturnPending.value=false;}
function currentTopicPalaceReturn(){
 const source=topicPalaceReturn.value;
 if(!boardActive||!source||source.candidate!==candidate.value||source.topicId!==topic.value||selectedBranch.value!==source.branchIndex)return null;
 const query={date:periodDate.value,timeIndex:Number(periodTime.value)};
 const valid=source.navigationKind==='layer-star'?resolveZiweiLayerStarReturn(candidate.value,topic.value,source.request,query,periods.value):source.navigationKind==='layer-palace'?resolveZiweiLayerPalaceReturn(candidate.value,topic.value,source.request,query,periods.value):source.navigationKind==='migration-origin'?resolveZiweiMigrationOriginReturn(candidate.value,topic.value,source.request,query):resolveZiweiTopicPalaceNavigation(candidate.value,topic.value,source.request);
 return valid?.status==='ready'?source:null;
}
const migrationOriginContext=computed(()=>tab.value==='reading'&&currentTopicPalaceReturn()?.navigationKind==='migration-origin'?buildZiweiMigrationOriginContext(candidate.value,topic.value,topicPalaceReturn.value,{date:periodDate.value,timeIndex:Number(periodTime.value)}):null);
const layerPalaceContext=computed(()=>tab.value==='reading'&&currentTopicPalaceReturn()?.navigationKind==='layer-palace'?buildZiweiLayerPalaceContext(candidate.value,topic.value,topicPalaceReturn.value,{date:periodDate.value,timeIndex:Number(periodTime.value)},periods.value):null);
const layerStarContext=computed(()=>tab.value==='reading'&&currentTopicPalaceReturn()?.navigationKind==='layer-star'?buildZiweiLayerStarContext(candidate.value,topic.value,topicPalaceReturn.value,{date:periodDate.value,timeIndex:Number(periodTime.value)},periods.value):null);
const readingIdentity=computed(()=>layerStarContext.value?layerStarContext.value.layerName+layerStarContext.value.star+'化'+layerStarContext.value.kind+'／本命'+layerStarContext.value.palaceName:layerPalaceContext.value?layerPalaceContext.value.layerName+layerPalaceContext.value.layerPalace+'／本命'+layerPalaceContext.value.palaceName:selected.value?palaceIdentity(selected.value).context:'');
const layerPalaceRestore=computed(()=>topicReturnPending.value&&tab.value==='topic'&&['layer-palace','layer-star'].includes(currentTopicPalaceReturn()?.navigationKind)?topicPalaceReturn.value.request:null);
const isLayerStar=(name,kind)=>layerStarContext.value?.star===name&&layerStarContext.value.category===kind;
function locateLayerStarBasis(){
 const context=layerStarContext.value;if(!boardActive||!context)return;
 const nodes=[...(palaceReadingContentElement.value?.querySelectorAll('[data-reading-star]')||[])].filter(n=>n.isConnected!==false&&n.getAttribute('data-reading-star')===context.star&&n.getAttribute('data-reading-kind')===context.category);
 if(nodes.length===1)revealZiweiReading(nodes[0]);
}
function locateMigrationOriginBasis(){
 const context=migrationOriginContext.value;if(!boardActive||!context)return;
 const nodes=[...(palaceReadingContentElement.value?.querySelectorAll('[data-reading-star]')||[])].filter(node=>node.getAttribute('data-reading-star')===context.star&&node.isConnected);
 if(nodes.length===1)revealZiweiReading(nodes[0]);
}
function returnToMigrationOriginContext(){
 if(boardActive&&migrationOriginContext.value)revealZiweiReading(palaceReadingContentElement.value?.querySelector('[data-origin-context]'));
}
async function openTopicPalace(request){
 if(!boardActive||tab.value!=='topic')return;
 const target=resolveZiweiTopicPalaceNavigation(candidate.value,topic.value,request);
 if(target.status!=='ready'){notice.value=target.reason;return;}
 await showTopicPalace(target,request);
}
async function openMigrationPalace(request){
 if(!boardActive||tab.value!=='topic'||request?.candidate!==candidate.value||request?.topicId!==topic.value)return;
 clearTopicPalaceReturn();const token=topicPalaceToken,current=candidate.value,currentTopic=topic.value,currentPeriods=periods.value,query={date:periodDate.value,timeIndex:Number(periodTime.value)};
 try{
  const {resolveZiweiMigrationOriginNavigation}=await loadZiweiMigrationNavigation();
  if(!boardActive||token!==topicPalaceToken||tab.value!=='topic'||candidate.value!==current||topic.value!==currentTopic||periods.value!==currentPeriods)return;
  const target=resolveZiweiMigrationOriginNavigation(current,currentTopic,request,currentPeriods,query);
  if(target.status!=='ready'){notice.value=target.reason;return;}
  await showTopicPalace(target,target.request);
 }catch{if(boardActive&&token===topicPalaceToken)notice.value='原位阅读暂未载入，请从当前对照重试。';}
}
async function openLayerPalace(request){
 if(!boardActive||tab.value!=='topic'||request?.candidate!==candidate.value||request?.topicId!==topic.value)return;
 clearTopicPalaceReturn();const token=topicPalaceToken,current=candidate.value,currentTopic=topic.value,currentPeriods=periods.value,query={date:periodDate.value,timeIndex:Number(periodTime.value)};
 try{
  const {resolveZiweiLayerPalaceNavigation}=await loadZiweiLayerPalaceNavigation();
  if(!boardActive||token!==topicPalaceToken||tab.value!=='topic'||candidate.value!==current||topic.value!==currentTopic||periods.value!==currentPeriods)return;
  const target=resolveZiweiLayerPalaceNavigation(current,currentTopic,request,currentPeriods,query);
  if(target.status!=='ready'){notice.value=target.reason;return;}
  await showTopicPalace(target,target.request);
 }catch{if(boardActive&&token===topicPalaceToken)notice.value='运限原位阅读暂未载入，请从当前层次重试。';}
}
async function openLayerStar(request){
 if(!boardActive||tab.value!=='topic'||request?.candidate!==candidate.value||request?.topicId!==topic.value)return;
 clearTopicPalaceReturn();const token=topicPalaceToken,current=candidate.value,currentTopic=topic.value,currentPeriods=periods.value,query={date:periodDate.value,timeIndex:Number(periodTime.value)};
 try{
  const {resolveZiweiLayerStarNavigation}=await loadZiweiLayerStarNavigation();
  if(!boardActive||token!==topicPalaceToken||tab.value!=='topic'||candidate.value!==current||topic.value!==currentTopic||periods.value!==currentPeriods)return;
  const target=resolveZiweiLayerStarNavigation(current,currentTopic,request,currentPeriods,query);
  if(target.status!=='ready'){notice.value=target.reason;return;}
  if(target.request.category==='support'&&view.value==='simple')view.value='standard';
  await showTopicPalace(target,target.request);
  if(topicPalaceReturn.value?.request===target.request&&tab.value==='reading')locateLayerStarBasis();
 }catch{if(boardActive&&token===topicPalaceToken)notice.value='时间四化原位暂未载入，请从当前条目重试。';}
}
async function showTopicPalace(target,request){
 clearTopicPalaceReturn();selectedBranch.value=target.branchIndex;tab.value='reading';
 const token=topicPalaceToken;
 topicPalaceReturn.value={...target,request};
 await nextTick();
 if(token!==topicPalaceToken||tab.value!=='reading'||!currentTopicPalaceReturn())return;
 const element=palaceReadingElement.value;
 if(!element?.isConnected)return;
 element.focus({preventScroll:true});element.scrollIntoView({block:'start',behavior:'auto'});
}
function returnToTopicPalace(){
 if(tab.value!=='reading'||!currentTopicPalaceReturn()){clearTopicPalaceReturn();return;}
 topicReturnPending.value=true;tab.value='topic';
}
function topicPanelReady(payload){
 if(payload?.kind!=='topic'||!topicReturnPending.value||tab.value!=='topic')return;
 const source=currentTopicPalaceReturn();
 if(!source){clearTopicPalaceReturn();return;}
 const selector=source.navigationKind==='layer-star'?`[data-layer-star="${source.returnKey}"]`:source.navigationKind==='layer-palace'?`[data-layer-palace="${source.returnKey}"]`:source.navigationKind==='migration-origin'?`[data-migration-origin="${source.returnKey}"]`:`[data-topic-branch="${source.branchIndex}"]`;
 const button=topicContentElement.value?.querySelector(selector);
 if(['migration-origin','layer-palace','layer-star'].includes(source.navigationKind)){revealZiweiReading(button);clearTopicPalaceReturn();return;}
 if(button?.isConnected){button.focus({preventScroll:true});button.scrollIntoView({block:'start',behavior:'auto'});}
 clearTopicPalaceReturn();
}
function clearNatalPairReturn(){natalPairToken++;natalPairReturn.value=null;}
async function openNatalPairPalace(payload){
 if(!boardActive)return;
 const target=resolveZiweiNatalPairNavigation(packet.value,payload?.request,payload?.row,payload?.index);
 if(target.status!=='ready'){notice.value=target.reason;return;}
 clearNatalPairReturn();
 const questionContext=questionIntent.value;
 selectedId.value=target.candidateId;selectedBranch.value=target.branchIndex;tab.value='reading';
 const token=natalPairToken,date=periodDate.value,hour=periodTime.value,layer=scope.value,currentPeriods=periods.value;
 await nextTick();
 if(!boardActive||token!==natalPairToken||candidate.value!==target.candidate||selectedBranch.value!==target.branchIndex||tab.value!=='reading'||questionIntent.value!==questionContext||periodDate.value!==date||periodTime.value!==hour||scope.value!==layer||periods.value!==currentPeriods||resolveZiweiNatalPairNavigation(packet.value,payload.request,payload.row,payload.index).status!=='ready')return;
 const element=palaceReadingElement.value,source=payload.returnElement;
 if(!element?.isConnected)return;
 if(source?.isConnected&&source.matches?.('.znp-branch'))natalPairReturn.value={...payload,candidate:target.candidate};
 element.focus({preventScroll:true});element.scrollIntoView({block:'start',behavior:'auto'});
}
function returnToNatalPair(){
 const source=natalPairReturn.value;
 if(!boardActive||!source?.returnElement?.isConnected||candidate.value!==source.candidate||resolveZiweiNatalPairNavigation(packet.value,source.request,source.row,source.index).status!=='ready'){clearNatalPairReturn();return;}
 const heading=source.returnElement.querySelector?.('summary');
 if(!heading){clearNatalPairReturn();return;}
 source.returnElement.open=true;heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'auto'});
}
function setBackgroundRole(value){
 if(value?.question!==question.value.trim())return;
 const part=questionIntent.value.backgroundParts.find(p=>p.id===value?.id&&p.text===value.text);
 if(!part||!['auto','question','occurred','planned','excluded'].includes(value.role)||!part.eventIds.length&&!(part.automaticRole==='excluded'&&['auto','question','excluded'].includes(value.role)))return;
 backgroundOverrides.value=backgroundOverrides.value.filter(o=>o.id!==part.id);
 if(value.role!=='auto')backgroundOverrides.value.push({id:part.id,text:part.text,question:question.value.trim(),role:value.role});
}
const criterionPlaceholder=computed(()=>questionIntent.value.requestedEvents.find(e=>e.criterionExample)?.criterionExample||'例如：2027年内收到正式改变职级的书面通知；仅加薪不算。');
periodDate.value=today();
watch(form,()=>{cancelBuild('');showFlightLines.value=false;flightSource.value='palace';flightKinds.value=['禄','权','科','忌'];packet.value=null;selectedId.value='';selectedBranch.value=null;periods.value=null;error.value='';notice.value='资料已更改，请重新排盘。';isDemo.value=false;},{deep:true,flush:'sync'});
watch(selectedId,()=>{showFlightLines.value=false;flightSource.value='palace';selectedBranch.value=chart.value?.palaces.find(p=>p.name==='命宫')?.branchIndex??null;calculatePeriod();},{flush:'sync'});
async function selectTiming(payload){
 periodError.value='';periodNavigationNote.value='';
 const current=candidate.value,date=payload?.date,hour=Number(periodTime.value),targetScope=payload?.scope,wantsQuery=payload?.destination==='query',returnElement=payload?.returnElement;
 const questionContext=questionIntent.value,requestedTab=tab.value;
 let next;
 try{
  if(!current)throw new Error('请先选择当前出生候选。');
  if(!Object.hasOwn(scopeLabels.value,targetScope))throw new Error('请选择有效的盘面层次。');
  next=professionalPeriods(current,date,hour);
 }catch(e){periodError.value='本次未切换盘面：'+e.message;return;}
 periodDate.value=date;periods.value=markRaw(next);scope.value=targetScope;
 if(payload.reanchor)focusLayerPalace();
 if(!wantsQuery)return;
 await nextTick();
 // A date jump may recreate the period reader and remove its source button.
 // Focus only the committed request, never a newer chart or query after it.
 if(!boardActive||candidate.value!==current||periodDate.value!==date||Number(periodTime.value)!==hour||periods.value!==next||scope.value!==targetScope||questionIntent.value!==questionContext||tab.value!==requestedTab)return;
 periodReturnElement.value=returnElement?.isConnected?returnElement:null;
 const element=periodDateElement.value;
 if(!element?.isConnected)return;
 element.focus({preventScroll:true});element.scrollIntoView({block:'center',behavior:'auto'});
}
function returnToPeriodReading(){
 const element=periodReturnElement.value;
 if(!boardActive||!element?.isConnected){periodReturnElement.value=null;return;}
 const target=element.querySelector?.('summary');
 if(!target){periodReturnElement.value=null;return;}
 element.open=true;
 target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'auto'});
}
async function create(){
 cancelBuild('');const token=buildToken;building.value=true;let paint=true;
 error.value='';notice.value='';isDemo.value=false;packet.value=null;selectedId.value='';
 try{
  const submitted=professionalFormInput(form.value);
  const result=await buildProfessionalChartAsync(submitted,{shouldCancel:()=>token!==buildToken,yieldControl:()=>{const first=paint;paint=false;return waitForBuildYield(first);},onProgress:p=>{if(token===buildToken)buildProgress.value=`${p.phase==='samples'?'已核对时间范围':'已生成候选盘'} ${p.processed}/${p.total}`;}});
  if(token!==buildToken||result.status==='cancelled')return;
  if(result.status==='failed'){error.value=result.error.message;return;}
  scope.value='origin';tab.value='natal';
  packet.value=markRaw(result.packet);
  if(packet.value.candidates.length===1){
   selectedId.value=packet.value.candidates[0].id;
   await nextTick();
   if(token===buildToken)chartElement.value?.scrollIntoView?.({block:'start',behavior:'auto'});
  }
 }catch(e){if(token===buildToken)error.value=e.message;}finally{if(token===buildToken){building.value=false;buildProgress.value='';}}
}
function demo(){cancelBuild('');error.value='';notice.value='';isDemo.value=true;packet.value=null;selectedId.value='';try{packet.value=markRaw(buildProfessionalChart({...defaults(),date:'1990-06-15',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101,calculationBasis:'true-solar'}));selectedId.value=packet.value.candidates[0].id;}catch(e){error.value=e.message;}}
function clear(){register.value=[];form.value=defaults();question.value='';criterion.value='';realContext.value='';questionReferenceDate.value=today();error.value='';notice.value='本页出生资料及结果已清空。';}
function calculatePeriod(reanchor=false){periods.value=null;periodError.value='';periodNavigationNote.value='';if(!candidate.value)return;try{periods.value=markRaw(professionalPeriods(candidate.value,periodDate.value,Number(periodTime.value)));if(reanchor&&scope.value!=='origin')focusLayerPalace();}catch(e){periodError.value=e.message;scope.value='origin';}}
function stepQuery(amount){
 periodError.value='';periodNavigationNote.value='';
 if(!candidate.value){periodError.value='请先选择当前出生候选。';return;}
 try{
  const target=shiftZiweiQuery(periodDate.value,Number(periodTime.value),queryStep.value,amount);
  const next=professionalPeriods(candidate.value,target.date,target.timeIndex);
  // Commit only after the target is calculable for this candidate, retaining
  // the previous query and layer when a range/birth boundary rejects a step.
  periodDate.value=target.date;periodTime.value=target.timeIndex;periods.value=markRaw(next);periodNavigationNote.value=target.note;
  if(['decadal','yearly'].includes(scope.value))focusLayerPalace();
 }catch(e){periodError.value='本次未切换日期或时辰：'+e.message;}
}
function chooseDecade(d){
 periodNavigationNote.value='';
 if(!candidate.value?.decades.includes(d)){periodError.value='当前候选的大限条目已改变，请重新选择。';return;}
 const target=resolveZiweiDecadeTarget(candidate.value,d.index,Number(periodTime.value));
 if(target.status!=='ready'){periodError.value=target.reason;return;}
 periodDate.value=target.entry.date;calculatePeriod();
 if(periods.value?.decadal?.name==='大限'&&periods.value.decadal.index===target.decade.index){chooseBoardScope('decadal');periodNavigationNote.value=`已打开 ${target.entry.date}，沿用当前查询时辰核对 ${target.decade.ageRange.join('—')} 岁大限；此入口只核一日。`;}
}
function selectPalace(p){clearBoardReadingReturn();selectedBranch.value=p.branchIndex;}
function openLifePalace(branch){
 if(!palaces.value.some(p=>p.branchIndex===branch))return;
 scope.value='origin';
 tab.value='reading';
 nextTick(()=>{
  selectedBranch.value=branch;
  nextTick(()=>revealZiweiReading(palaceReadingElement.value));
 });
}
function choosePeriodYear(year){
 const first=firstPeriodDate.value;
 if(!first||!Number.isInteger(year)||year<Number(first.slice(0,4)))return;
 const date=`${year}-07-01`;
 selectTiming({date:date<first?first:date,scope:'yearly',reanchor:true});
}
function chooseBoardScope(layer){
 scope.value=layer;
 focusLayerPalace();
}
function focusLayerPalace(){
 const branch=scope.value==='origin'?palaces.value.find(p=>p.name==='命宫')?.branchIndex:activeLayerBranch.value;
 if(Number.isInteger(branch))selectedBranch.value=branch;
}
function candidateLabel(c){
 return ziweiNatalCandidateOption(c,packet.value?.candidates.indexOf(c),packet.value?.splitMinute)+` · 命宫${metadataValue(c,'life')}`;
}
function palaceIdentity(p){return describeZiweiBoardPalace(p,boardLayer.value);}
function displayedName(p){return palaceIdentity(p).displayName;}
function periodMarks(p,star){return transformations.value.filter(t=>t.star===star.name&&t.branch===p.branch).map(t=>t.kind);}
function fmt(v){return v?.replace('T',' ')||'—';}
function minutes(v){return `${v>=0?'+':''}${v.toFixed(2)} 分钟`;}
demo();
</script>

<template>
  <section id="zw-chart" class="zp" aria-labelledby="zp-title">
    <header class="zp-heading"><div><p class="zp-eyebrow">观易 · 紫微排盘</p><h2 id="zp-title">落笔生辰，星曜归位。</h2></div><p>一份生辰，多种口径。<br>从十二宫，读到自己的问题。</p></header>
    <form class="zp-form" @submit.prevent="create">
      <ZiweiBirthFields v-model="form">
      <p v-if="form.ageDivide==='birthday'" class="zp-note">普通月出生按普通月过生日。闰月出生遇同名闰月时按闰月，否则按普通月。生日次日加岁，每年一次。</p>
      <p class="zp-note">单次太阳时排盘若只填到分钟，遇到跨时辰或跨日会列出候选。已知整分可填 0 秒。时间范围最多24小时，按分钟检查时辰、日期及夏令时分歧。安星算法与四化表分别选择；两套算法不代表已完成两位作者的全部论命体系。</p></ZiweiBirthFields>
      <div class="zp-form-actions"><button class="zp-primary" type="submit" :disabled="building">{{building?'正在排盘…':'生成命盘'}}</button><button v-if="building" type="button" class="zp-text" @click="cancelBuild()">取消排盘</button><button type="button" class="zp-text" @click="demo">查看示例</button><button type="button" class="zp-text" @click="clear">清空资料</button><span>本页计算，不保存、不上传</span></div>
      <p v-if="building" class="zp-note" role="status">{{buildProgress||'正在准备排盘…'}}；完成后再选择或查看候选盘。</p>
      <p v-if="error" class="zp-error" role="alert">{{error}}</p><p v-if="notice" class="zp-note" role="status">{{notice}}</p>
    </form>

    <div v-if="packet?.candidates.length&&packet?.unavailableCandidates?.length" class="zp-message zp-partial" role="status"><p v-for="item in packet.unavailableCandidates" :key="item.firstTime+item.policy">{{fmt(item.firstTime)}} · {{item.reason}} 可用候选盘见下方。</p></div>
    <p v-if="packet?.splitMinute&&packet.candidates.length===1" class="zp-note" role="status">{{packet.reason}}</p>
    <div v-if="packet?.status==='held'" class="zp-message" role="status"><h3>先核实出生记录</h3><p>{{packet.reason}}</p></div>
    <div v-if="packet?.candidates.length>1" class="zp-candidates"><h3>保留了 {{packet.candidates.length}} 份候选盘</h3><p>{{packet.reason}}</p><label>选择一份查看<select v-model="selectedId"><option disabled value="">请选择候选盘</option><option v-for="c in packet.candidates" :key="c.id" :value="c.id">{{candidateLabel(c)}}</option></select></label><div class="zp-candidate-summary"><span v-for="c in packet.candidates" :key="c.id"><template v-if="packet.splitMinute">原记录 {{c.recordRangeStart.slice(11)}}–{{c.recordRangeEnd.slice(11)}} · </template>命宫{{metadataValue(c,'life')}}／身宫{{metadataValue(c,'body')}} · {{c.time.hour}} · {{c.time.policyLabel}}</span></div></div>

<template v-if="chart">
      <div class="zp-board-label" :class="{'with-reader':selected&&view!=='all'}"><span v-if="isDemo">教学示例</span><span>{{scopeLabels[scope]}}盘</span><span>点宫位看三方四正</span></div>
      <div class="zp-board-wrap"><div ref="chartElement" class="zp-board" :class="{'zp-all':view==='all'}" role="group" aria-label="紫微十二宫命盘">
        <div v-for="p in palaces" :key="p.branchIndex" class="zp-palace-slot" :class="{'has-reader':selectedBranch===p.branchIndex}" :style="{gridRow:ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],gridColumn:ZIWEI_BRANCH_POSITIONS[p.branchIndex][1]}"><button type="button" class="zp-palace" :data-branch-index="p.branchIndex" :class="{'is-selected':selectedBranch===p.branchIndex,'is-related':related.includes(p.branchIndex),'is-period':activePeriod?.index===p.index}" :aria-label="palaceIdentity(p).accessibleName" :aria-describedby="scope!=='origin'?'zp-board-layer':undefined" :aria-pressed="selectedBranch===p.branchIndex" @click="selectPalace(p)">
          <span class="zp-palace-top"><span>{{p.ganzhi}}</span><i v-if="natalMetadata?.fields.bodyFlags.status==='ready'&&p.isBody">身</i><i v-if="natalMetadata?.fields.originalFlags.status==='ready'&&p.isOriginalPalace" class="zp-origin">来因</i></span>
          <span class="zp-major"><span v-for="s in p.majorStars" :key="s.name" class="zp-star"><strong>{{s.name}}</strong><small>{{s.brightness}}</small><b v-if="s.mutagen" :class="'mut-'+s.mutagen">{{s.mutagen}}</b><em v-for="m in periodMarks(p,s)" :key="m">{{scopeLabels[scope]}}{{m}}</em></span><small v-if="!p.majorStars.length" class="zp-empty">无主星</small></span>
          <span v-if="view!=='simple'" class="zp-minor"><span v-for="s in p.supportStars" :key="s.name" :class="s.type">{{s.name}}<small v-if="s.brightness">{{s.brightness}}</small><b v-if="s.mutagen" :class="'mut-'+s.mutagen">{{s.mutagen}}</b><em v-for="m in periodMarks(p,s)" :key="m">{{scopeLabels[scope]}}{{m}}</em></span></span>
          <span v-if="view==='all'" class="zp-adjectives">{{p.adjectiveStars.map(s=>s.name).join(' · ')}}<br>{{p.changsheng12}} · {{p.boshi12}} · {{p.jiangqian12}} · {{p.suiqian12}}</span>
          <span v-if="activePeriod?.stars?.[p.index]?.length" class="zp-flow-stars">{{activePeriod.stars[p.index].map(s=>s.name).join(' ')}}</span>
          <span class="zp-palace-bottom"><strong>{{displayedName(p)}}</strong><span v-if="boardLayer.status==='ready'">本{{p.name}}</span><small>{{p.decadal.range[0]}}—{{p.decadal.range[1]}}</small></span>
        </button><button v-if="selectedBranch===p.branchIndex" type="button" class="zp-palace-read" :data-palace="displayedName(p)" :disabled="!boardNavigation.rows.some(r=>r.branchIndex===p.branchIndex&&r.status==='ready')" :aria-label="'在盘面打开'+palaceIdentity(p).context+'的细读'" @click="readBoardPalace(p,$event)">细读</button></div>
        <ZiweiTrineLines v-if="selected" :branch-index="selectedBranch" :related="related" :label="selectedTrineLabel"/>
        <ZiweiFlightLines v-if="showFlightLines&&(flightSource==='palace'||periodFlight.status==='ready')" :period-model="flightSource==='period'?periodFlight:null" :flights="flights" :branch-index="selectedBranch" :kinds="flightKinds"/><div class="zp-center"><span class="zp-center-symbol" aria-hidden="true">✦</span><p class="zp-center-brand">观 易</p><h3>紫微斗数</h3><p>{{metadataGender(candidate)}} · {{metadataBureau(candidate)}}</p><p>{{fmt(candidate.time.calculationTime).slice(0,16)}}<br>{{metadataValue(candidate,'lunarDate')}} · {{metadataValue(candidate,'time')}}</p><p class="zp-fourpillars">{{metadataValue(candidate,'chineseDate')}}</p><dl><div><dt>命宫</dt><dd>{{metadataValue(candidate,'life')}}</dd><dt>身宫</dt><dd>{{metadataValue(candidate,'body')}}</dd></div><div><dt>命主</dt><dd>{{metadataValue(candidate,'soul')}}</dd><dt>身主</dt><dd>{{metadataValue(candidate,'bodyStar')}}</dd></div></dl><p v-if="periods" class="zp-center-period">{{periodDate}}<br>{{scopeLabels[scope]}} · 虚岁{{periods.age.nominalAge}}</p><span class="zp-center-tip">选一宫 · 观其三方四正</span></div>
      </div></div>
      <div class="zp-board-legend"><span><i class="legend-selected"/>所选宫</span><span><i class="legend-related"/>三合 · 对宫</span><span v-if="activePeriod"><i class="legend-period"/>当前运限命宫</span><p>庙旺为所选表中的星曜状态；禄权科忌分层显示，不作吉凶分数。</p></div>
      <div v-if="transformations.length" class="zp-transforms"><span>{{scopeLabels[scope]}}四化</span><p v-for="t in transformations" :key="t.kind"><b :class="'mut-'+t.kind">{{t.kind}}</b>{{t.star}}<small>{{t.palace}} · {{t.branch}}</small></p></div>

      <div class="zp-period-panel">
        <div class="zp-period-header">
          <h3>大限与流年</h3>
          <div class="zp-query">
            <label class="zp-query-step">步进<select v-model="queryStep" aria-label="运限步进单位"><option value="year">公历年</option><option value="month">公历月</option><option value="day">公历日</option><option value="hour">时辰时段</option></select></label>
            <button type="button" :aria-label="'前'+queryStepLabel" @click="stepQuery(-1)">−</button>
            <label class="zp-sr" for="zp-period-date">运限公历日期</label>
            <span class="zp-picker zp-date">
              <input ref="periodDateElement" id="zp-period-date" v-model="periodDate" type="date" min="1950-01-01" max="2099-12-31" @input="calculatePeriod(true)">
              <span aria-hidden="true" class="zp-value" :class="{empty:!periodDate}">{{periodDate || '选择日期'}}</span>
            </span>
            <button type="button" :aria-label="'后'+queryStepLabel" @click="stepQuery(1)">+</button>
            <label class="zp-query-hour">时辰<select v-model.number="periodTime" @change="calculatePeriod(true)"><option v-for="(h,i) in ZIWEI_QUERY_HOURS" :key="i" :value="i">{{h}}时</option></select></label>
          </div>
        </div>
        <p v-if="queryStep==='month'" class="zp-note">此处按公历月份移动查询日期；月底不足同日时取目标月末。流月仍按当前运限年月界计算，不把公历月初当作流月起点。</p><p v-if="queryStep==='hour'" class="zp-note">按早子（00:00—01:00）、丑至亥、晚子（23:00—24:00）的钟表顺序逐段移动。晚子之后是次日早子，不按十三个等长时辰计算。</p><button v-if="periodReturnElement" type="button" class="zp-period-return" @click="returnToPeriodReading">返回期限阅读</button><p v-if="periodError" class="zp-error" role="alert">{{periodError}}</p><p v-if="periodNavigationNote" class="zp-note" role="status">{{periodNavigationNote}}</p><div class="zp-rail-heading">大限 <small>按虚岁</small></div><div class="zp-decades" role="group" aria-label="大限选择"><button v-for="d in candidate.decades" :key="d.index" type="button" :disabled="d.yearRange[0]>2099" :aria-pressed="periods?.decadal.name==='大限'&&periods?.decadal.index===d.index" @click="chooseDecade(d)"><strong>{{d.ageRange[0]}}—{{d.ageRange[1]}}岁</strong><span>{{d.heavenlyStem}}{{d.earthlyBranch}} · {{d.palaceName.replace('仆役','交友')}}</span></button></div><div v-if="periodYears.length" class="zp-rail-heading">流年 <small>按公历年打开查询</small></div><div v-if="periodYears.length" class="zp-years" role="group" aria-label="流年选择"><button v-for="year in periodYears" :key="year" type="button" :aria-pressed="scope==='yearly'&&periodDate.startsWith(String(year))" @click="choosePeriodYear(year)">{{year}}<small>年</small></button></div><div class="zp-scope" role="group" aria-label="命盘层次"><button v-for="(label,key) in scopeLabels" :key="key" type="button" :disabled="key!=='origin'&&!periods" :aria-pressed="scope===key" @click="chooseBoardScope(key)">{{label}}</button></div><p v-if="periods" class="zp-note">{{periods.lunarDate}} · 虚岁 {{periods.age.nominalAge}} · 当前{{scopeLabels[scope]}}{{activePeriod?'：'+activePeriod.heavenlyStem+activePeriod.earthlyBranch:''}}。运限查询采用所选公历日期及钟表时辰，未追加出生地太阳时校正。</p></div>

      <ZiweiMonthStepper v-if="scope==='monthly'&&periods" label="主盘相邻流月切换" :candidate="candidate" :date="periodDate" :time-index="Number(periodTime)" @select-date="selectTiming"/>
      <ZiweiPeriodBasis v-if="periods" :candidate="candidate" :date="periodDate" :time-index="Number(periodTime)" :periods="periods"/>
      <div class="zp-chart-tools"><span>盘面显示</span><div class="zp-segment" role="group" aria-label="星曜显示"><button type="button" :aria-pressed="view==='simple'" @click="view='simple'">主星</button><button type="button" :aria-pressed="view==='standard'" @click="view='standard'">主辅星</button><button type="button" :aria-pressed="view==='all'" @click="view='all'">全星曜</button></div></div>
      <p v-if="boardLayer.status!=='origin'" id="zp-board-layer" class="zp-note" role="status">{{boardLayer.status==='ready'?`当前${boardLayer.label}宫名叠在本命地支宫位上；主星、辅星与基础象意沿本命原位，本层流曜和四化分别标示。`:boardLayer.reason}}</p>
      <ZiweiStarLookup :model="starLookup" @select-star="selectStar" @read-star="readLookupStar" @clear-reading="clearStarReading"/>
      <div class="zp-flight-controls"><button type="button" :aria-pressed="showFlightLines" @click="showFlightLines=!showFlightLines">{{showFlightLines?'隐藏四化连线':'显示四化连线'}}</button><div v-if="showFlightLines" role="group" aria-label="飞化连线来源"><button type="button" :aria-pressed="flightSource==='palace'" @click="flightSource='palace'">所选本命宫干</button><button type="button" :aria-pressed="flightSource==='period'" :disabled="periodFlight.status!=='ready'" @click="flightSource='period'">当前运限四化</button></div><div v-if="showFlightLines" role="group" aria-label="飞化连线种类"><button v-for="(color,kind) in ZIWEI_FLIGHT_COLORS" :key="kind" type="button" :aria-pressed="flightKinds.includes(kind)" :style="{color}" @click="flightKinds=flightKinds.includes(kind)?flightKinds.filter(k=>k!==kind):[...flightKinds,kind]">{{kind}}线</button></div><p v-if="showFlightLines&&flightSource==='palace'">本命{{selected?.name}}（{{selected?.ganzhi}}）宫干 · {{packet.input.transformationTable==='transcription'?'王氏补注四化表':'iztro 通行四化表'}}。箭头指向承化星的本命落宫；运限四化另列。</p><p v-if="showFlightLines&&flightSource==='period'&&periodFlight.status==='ready'">{{periodFlight.label}} · {{periodDate}} · 当前排盘口径。{{periodFlight.boundary}}</p><p v-if="showFlightLines&&periodFlight.status!=='ready'">{{periodFlight.reason}}</p><ul v-if="showFlightLines" class="zp-flight-text"><li v-for="f in shownFlights.filter(f=>flightKinds.includes(f.kind))" :key="f.kind" :style="{color:ZIWEI_FLIGHT_COLORS[f.kind]}">{{f.from}}{{flightSource==='palace'?selected?.heavenlyStem+'干':''}} → {{f.star}}化{{f.kind}} → {{f.to}}（{{f.toBranch}}）<template v-if="f.layerPalace">／本层{{f.layerPalace}}</template>{{f.self?' · 本宫自化':''}}</li></ul><p v-if="showFlightLines&&!flightKinds.length">请选择要显示的连线种类。</p></div><ZiweiPalaceNavigator :model="boardNavigation" :selected-branch="selectedBranch" :full="view==='all'" @select-palace="selectBoardNavigation" @read-palace="readBoardNavigation" @locate-palace="locateBoardNavigation"/>
      <nav ref="contentTabs" class="zp-tabs" aria-label="命盘内容"><button v-for="(label,key) in {natal:'本命盘解读',reading:'宫位细读',flight:'宫干飞化',topic:'主题解读',verify:'前瞻检验',compare:'口径复查'}" :key="key" type="button" :aria-pressed="tab===key" @click="tab=key">{{label}}</button></nav>
      <ZiweiLifeOverview v-if="tab==='natal'" :chart="chart" :candidate="candidate" :candidate-count="packet.candidates.length" @read-palace="openLifePalace"/>
      <section v-if="tab==='reading'&&reading" ref="palaceReadingContentElement" class="zp-detail" aria-live="polite"><header ref="palaceReadingElement" class="zp-reading-target" tabindex="-1" role="group" :aria-label="readingIdentity+'，本命细读'"><p class="zp-eyebrow">{{selected.ganzhi}} · {{readingIdentity}}<span v-if="natalMetadata?.fields.bodyFlags.status==='ready'&&selected.isBody"> · 身宫</span></p><h3>{{reading.theme.title}}</h3></header><section class="zp-related-focus" aria-label="所选宫的三方四正"><h4>三方四正</h4><p>{{selectedTrineLabel}}。点击可切换宫位细读。</p><div class="zp-related"><button v-for="(b,i) in related" :key="b" type="button" @click="selectedBranch=b"><small>{{i===2?'对宫':'三合'}}</small>{{palaceIdentity(palaces.find(p=>p.branchIndex===b)).context}} · {{palaces.find(p=>p.branchIndex===b)?.ganzhi}}</button></div></section><button v-if="boardReadingReturn" type="button" class="zp-period-return" @click="returnToBoardNavigation">{{boardReadingReturn.returnLabel}}</button><button v-if="natalPairReturn" type="button" class="zp-period-return" @click="returnToNatalPair">返回双候选对照</button><button v-if="topicPalaceReturn" type="button" class="zp-period-return" @click="returnToTopicPalace">{{topicPalaceReturn.returnLabel||('返回'+topicPalaceReturn.topicName+' · '+topicPalaceReturn.palaceName+'入口')}}</button><ZiweiMigrationOriginContext :context="migrationOriginContext" @locate-star="locateMigrationOriginBasis"/><ZiweiLayerPalaceContext :context="layerPalaceContext" :board-layer-name="scopeLabels[scope]"/><ZiweiLayerStarContext :context="layerStarContext" :board-layer-name="scopeLabels[scope]" @locate-star="locateLayerStarBasis"/><p v-if="activePeriod" class="zp-note">{{scopeLabels[scope]}}宫名与连线沿用当前运限。星曜象意按本命{{selected.name}}原位展开。</p><p class="zp-lead">{{reading.facts}}</p><p>{{reading.theme.intro}}</p><p v-if="lifeDetail.pair">{{lifeDetail.pair}}</p><p v-else>{{reading.readingAngle}}</p>
        <div class="zp-application"><h4>{{lifeDetail.check.subject}} · 现实核对</h4><p>{{lifeDetail.check.observe}}</p><p class="zp-note">{{lifeDetail.check.alternative}}</p></div><div class="zp-star-readings"><article v-for="s in lifeDetail.stars" :key="s.name" :data-reading-star="s.name" data-reading-kind="major" tabindex="-1" :class="{'zp-origin-star':migrationOriginContext?.star===s.name||isLayerStar(s.name,'major'),'zp-lookup-star':isLookupStar(s.name,'major')}" :aria-label="s.name+'的本命象意与状态'"><small v-if="migrationOriginContext?.star===s.name" class="zp-origin-marker">本次核对原星</small><small v-if="isLayerStar(s.name,'major')" class="zp-origin-marker">本次时间四化原星</small><h4>{{s.name}}<small>{{s.tag}}</small></h4><p>{{s.text}}</p><p v-if="s.example" class="zp-reading-example">{{s.example}}</p><p v-if="s.brightnessReading"><strong>{{s.brightness}}</strong> · {{s.brightnessReading}}</p><p v-if="s.frictionReading">{{s.frictionReading}}</p><ZiweiStarNoteBasis :note="s"/><button v-if="isLayerStar(s.name,'major')" type="button" class="zp-period-return" @click="returnToTopicPalace">{{topicPalaceReturn.returnLabel}}</button><button v-if="isLookupStar(s.name,'major')" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{s.name}}</button><button v-if="migrationOriginContext?.star===s.name" type="button" class="zp-period-return" @click="returnToMigrationOriginContext">返回本次原位核对</button></article></div><section class="zp-reading-four" aria-label="所选宫的四化"><h4>这一宫的四化</h4><p v-if="!lifeDetail.changes.length">本宫没有标出生年禄、权、科、忌。若三方有关联，展开相应宫位可逐一核对。</p><p v-for="s in lifeDetail.changes" :key="s.name">{{s.transformationReading}}</p><template v-if="activePeriod"><p class="zp-note">{{scopeLabels[scope]}}四化按当前运限另列。</p><p v-if="!transformations.some(t=>t.branch===selected.branch)">本宫没有当前运限的四化落点。</p><p v-for="t in transformations.filter(t=>t.branch===selected.branch)" :key="t.kind">{{scopeLabels[scope]}} · {{ziweiTransformationReading(t.star,t.kind,displayedName(selected))}}</p></template></section><p>{{reading.combinationNote}}</p><ZiweiEmptyPalaceReading v-if="!selected.majorStars.length" :chart="chart" :branch-index="selectedBranch"/><details v-if="selected.supportStars.length" :open="lifeDetail.friction.length>0"><summary>同宫辅星与煞曜</summary><div class="zp-star-readings"><article v-for="s in lifeDetail.supports" :key="s.name" :data-reading-star="s.name" data-reading-kind="support" tabindex="-1" :class="{'zp-origin-star':migrationOriginContext?.star===s.name||isLayerStar(s.name,'support'),'zp-lookup-star':isLookupStar(s.name,'support')}" :aria-label="s.name+'的本命象意与状态'"><small v-if="migrationOriginContext?.star===s.name" class="zp-origin-marker">本次核对原星</small><small v-if="isLayerStar(s.name,'support')" class="zp-origin-marker">本次时间四化原星</small><h4>{{s.name}}<small>{{selected.supportStars.find(x=>x.name===s.name)?.brightness}}</small></h4><p>{{s.text}}</p><p v-if="s.example" class="zp-reading-example">{{s.example}}</p><p v-if="s.brightnessReading"><strong>{{s.brightness}}</strong> · {{s.brightnessReading}}</p><p v-if="s.frictionReading">{{s.frictionReading}}</p><ZiweiStarNoteBasis :note="s"/><button v-if="isLayerStar(s.name,'support')" type="button" class="zp-period-return" @click="returnToTopicPalace">{{topicPalaceReturn.returnLabel}}</button><button v-if="isLookupStar(s.name,'support')" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{s.name}}</button><button v-if="migrationOriginContext?.star===s.name" type="button" class="zp-period-return" @click="returnToMigrationOriginContext">返回本次原位核对</button></article></div></details><details class="zp-reading-sources"><summary>展开文献依据与组合条件</summary><ZiweiStructureReading :chart="chart" :branch-index="selectedBranch"/><ZiweiSourceBorrowing :chart="chart" :branch-index="selectedBranch"/><ZiweiSourcePairs :chart="chart" :branch-index="selectedBranch"/><ZiweiSourceFlanking :chart="chart" :branch-index="selectedBranch"/><ZiweiSourceRelationshipPairs :chart="chart" :branch-index="selectedBranch"/></details><details ref="cycleDetailsElement" :open="cycleDetailsOpen" @toggle="toggleCycleDetails"><summary>杂曜、神煞与小限</summary><p>杂曜按本命软件清单逐项列出；本栏未登记各星专属象意，不由星名推断事件。</p><ul v-if="selected.adjectiveStars.length" class="zp-adjective-list"><li v-for="(s,i) in selected.adjectiveStars" :key="s.name+':'+i" :data-reading-star="s.name" data-reading-kind="adjective" tabindex="-1" :class="{'zp-lookup-star':isLookupStar(s.name,'adjective')}"><span>{{s.name}} · 本命{{selected.name}}（{{selected.ganzhi}}）</span><button v-if="isLookupStar(s.name,'adjective')" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{s.name}}</button></li></ul><p v-else>本宫无已排杂曜。</p><p data-cycle-field="changsheng12" tabindex="-1" class="zp-cycle-entry" :class="{'is-located':locatedCycle==='changsheng12'}">长生十二神（软件清单）：{{selected.changsheng12||'本项资料待核'}}<button v-if="starReadingContext?.target.field==='changsheng12'" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{starReadingContext.target.name}}</button></p><p data-cycle-field="boshi12" tabindex="-1" class="zp-cycle-entry" :class="{'is-located':locatedCycle==='boshi12'}">博士十二神（软件清单）：{{selected.boshi12||'本项资料待核'}}<button v-if="starReadingContext?.target.field==='boshi12'" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{starReadingContext.target.name}}</button></p><p data-cycle-field="jiangqian12" tabindex="-1" class="zp-cycle-entry" :class="{'is-located':locatedCycle==='jiangqian12'}">将前（软件清单）：{{selected.jiangqian12||'本项资料待核'}}<button v-if="starReadingContext?.target.field==='jiangqian12'" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{starReadingContext.target.name}}</button></p><p data-cycle-field="suiqian12" tabindex="-1" class="zp-cycle-entry" :class="{'is-located':locatedCycle==='suiqian12'}">岁前（软件清单）：{{selected.suiqian12||'本项资料待核'}}<button v-if="starReadingContext?.target.field==='suiqian12'" type="button" class="zp-period-return" @click="returnToStarLookup">返回查星结果 · {{starReadingContext.target.name}}</button></p><p>小限虚岁：{{selected.ages.join('、')}}。</p></details><p class="zp-note">本段为传统基础象意。组合取舍、具体事件和现实结果需要额外依据；不把单星说明相加成个人定论。</p></section>

      <section v-if="tab==='flight'&&selected" class="zp-detail"><header><p class="zp-eyebrow">本命{{selected.name}} · {{selected.heavenlyStem}}干</p><h3>从一宫，看四化去向。</h3></header><p>点击任一宫，查看该本命宫天干所引出的四化。与生年四化、运限四化分别展示。</p><div class="zp-flights"><button v-for="f in flights" :key="f.kind" type="button" @click="selectedBranch=f.toBranchIndex"><b :class="'mut-'+f.kind">化{{f.kind}}</b><span>{{f.from}} · {{f.fromBranch}}<small>{{f.star}}</small></span><span class="zp-flight-line" aria-hidden="true"/><strong>{{f.to}} · {{f.toBranch}}<small>{{f.self?'同宫自化':'飞入目标宫'}}</small></strong></button></div><p class="zp-note">这里计算宫干四化的星曜与落宫，不将单条飞化路径直接解释成晋升、婚期或他人的动机。</p><ZiweiLazyPanel kind="flight" label="宫干飞化依据" :candidate="candidate" :branch-index="selectedBranch"/></section>

      <section v-if="tab==='topic'&&candidate" ref="topicContentElement" class="zp-detail"><header><p class="zp-eyebrow">围绕你的问题</p><h3>选择主题，核对具体问题</h3></header><div class="zp-topic-picker" role="group" aria-label="主题选择"><button v-for="t in PROFESSIONAL_TOPICS" :key="t.id" type="button" :aria-pressed="topic===t.id" @click="topic=t.id">{{t.name}}</button></div><div class="zp-question"><label>想问的问题<textarea v-model="question" rows="2" :placeholder="activeTopic.prompt"/></label><label>这次要看什么<select v-model="task"><option value="structure">传统结构解释</option><option value="event">具体事件与时间</option><option value="decision">现实选择比较</option><option value="review">排盘差异复查</option><option value="explanation-review">上次解释复查</option></select></label><label>提问参考日期<input v-model="questionReferenceDate" type="date" min="1950-01-01" max="2099-12-31"><small>今年、明年及本月、下个月按此日期解释，不随运限浏览改变。</small></label><label v-if="task==='event'||questionIntent.needsEventDefinition||criterion.trim()">期限与什么结果算发生<textarea v-model="criterion" rows="2" :placeholder="criterionPlaceholder"/></label><label v-if="task==='decision'||questionIntent.realDecision||realContext.trim()">现实选项、成本与约束<textarea v-model="realContext" rows="2" placeholder="列出已有条件，便于与传统解释分别考虑。"/></label></div><ZiweiLazyPanel kind="topic" @verify="openVerification" label="主题解读" :candidate="candidate" :packet="packet" :periods="periods" :date="periodDate" :time-index="Number(periodTime)" :topic="topic" :interpretation="questionIntent" :question="question" :task="task" :criterion="criterion" :real-context="realContext" :reference-date="questionReferenceDate" :decision-context-ready="decisionContextReady" @set-background-role="setBackgroundRole" @select-date="selectTiming" @select-topic="topic=$event" @context-ready="decisionContextReady=$event" @open-palace="openTopicPalace" @open-migration-palace="openMigrationPalace" @open-layer-palace="openLayerPalace" @open-layer-star="openLayerStar" :layer-palace-return="layerPalaceRestore" @ready="topicPanelReady"/></section>

      <ZiweiLazyPanel v-if="tab==='verify'" kind="verify" label="前瞻检验" :candidate="candidate" :candidate-count="packet.candidates.length" :demo="isDemo" :incomplete="Boolean(packet.invalidSamples||packet.unavailableCandidates?.length)" :topic="topic" :records="register" :requested-events="questionIntent.requestedEvents" @update-records="register=$event"/>
      <section v-if="tab==='compare'" class="zp-detail"><header><p class="zp-eyebrow">同一出生资料 · 分别计算</p><h3>每一处差异，都有来处。</h3></header><ZiweiLazyPanel kind="compare" label="口径复查" :candidate="candidate" :packet="packet" :interpretation="questionIntent" :topic-id="topic" :date="periodDate" :time-index="Number(periodTime)" @select-topic="topic=$event"/></section>
      <details class="zp-chart-advanced"><summary>校正明细与候选盘复查</summary>
      <details class="zp-correction"><summary>时间校正明细 <span>{{candidate.time.hour}}</span></summary><p v-if="birthCalendar?.status==='held'" class="zp-note">农历原输入待核：{{birthCalendar.reason}}</p><dl><div v-if="birthCalendar?.status==='ready'"><dt>原输入农历日期与钟表时间</dt><dd>{{birthCalendar.inputLabel}}</dd></div><div><dt>{{birthCalendar?.status==='ready'?'折合公历钟表记录':'原始钟表记录'}}</dt><dd>{{fmt(candidate.recordRangeStart)}}<template v-if="candidate.recordRangeStart!==candidate.recordRangeEnd"> 至 {{fmt(candidate.recordRangeEnd)}}</template></dd></div><div><dt>记录时区与偏移</dt><dd>{{packet.civil.timeZone}} · UTC{{candidate.time.recordOffset}}</dd></div><div><dt>北京时间</dt><dd>{{fmt(candidate.time.standardTime)}}</dd></div><div v-if="candidate.time.localTime"><dt>出生地钟表时间</dt><dd>{{fmt(candidate.time.localTime)}}</dd></div><template v-if="candidate.time.solar"><div><dt>经度校正（相对东经120°）</dt><dd>{{minutes(candidate.time.solar.longitudeCorrectionMinutes)}}</dd></div><div><dt>当日均时差</dt><dd>{{minutes(candidate.time.solar.equationOfTimeMinutes)}}</dd></div><div><dt>地方平太阳时</dt><dd>{{fmt(candidate.time.solar.meanSolarTime)}}</dd></div><div><dt>真太阳时</dt><dd>{{fmt(candidate.time.solar.trueSolarTime)}}</dd></div></template><div class="zp-adopted"><dt>本盘采用时间</dt><dd>{{fmt(candidate.time.calculationTime)}} · {{candidate.time.hour}}</dd></div><div v-if="birthCalendar?.status==='ready'"><dt>软件采用的农历日期</dt><dd>{{metadataValue(candidate,'lunarDate')}}</dd></div></dl><p v-if="birthCalendar?.status==='ready'" class="zp-note">农历先折合公历钟表记录，再进行时区与太阳时校正；校正和换日可能改变本盘采用的农历日期。闰月安星按本次所选口径另行处理。</p><p class="zp-note">太阳时按出生经度与当日均时差换算；显示到秒便于核对，不表示出生记录或地区代表坐标具有秒级精度。先校正时间，再应用所选换日、闰月和年界规则。</p></details>

      <ZiweiNatalMetadataReview :review="natalMetadata"/><ZiweiLeapMonthBasis :candidate="candidate"/>
      
    <ZiweiRangeCoverage :packet="packet"/>
    <p v-if="packet?.invalidSamples" class="zp-message" role="status">所填时间范围中有 {{packet.invalidSamples}} 个采样点没有对应的真实钟表时刻，未将它们排盘。请核实原始记录；其余候选不代表出生时刻已经确认。</p>
      </details>
    </template>
    <div v-else-if="!packet" class="zp-idle"><span aria-hidden="true">✦</span><h3>星盘，始于你的生辰。</h3><p>填写资料，选择出生地区与时间基准。</p></div>
    <ZiweiNatalPairComparison v-if="packet?.candidates.length>1" :packet="packet" allow-open @open-palace="openNatalPairPalace" @clear-return="clearNatalPairReturn"/>
    <p class="zp-privacy">出生资料与问题只在当前页面内使用。刷新或离开后不保留；不建立命例档案，不评分。</p>
  </section>
</template>

<style src="./ziweiChartShell.css"></style>
<style src="./ziweiMobile.css"></style>
