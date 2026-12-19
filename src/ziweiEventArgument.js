import {ZIWEI_EVENT_TOPICS} from './ziweiEventTopics.js';
import {reviewZiweiMethodChoices} from './ziweiMethodChoices.js';
import {ZIWEI_ARGUMENT_PROFILES} from './ziweiArgumentProfiles.js';
import {buildZiweiArgumentGaps} from './ziweiArgumentGaps.js';
import {isZiweiProductOrganization} from './ziweiReadingAttribution.js';
const backgroundIds=new Set(['source:wang:reading:context','source:wang:reading:paired','source:wang:reading:paired-contrast']);
const commonThemeIds=new Set(['anchor','balance','layer:origin','source:wang:reading:focus','source:wang:borrowing','source:wang:pairs','source:wang:flanking','source:wang:relationship-pairs','source:wang:referenced-pairs','source:feixing:relation:chain','source:feixing:relation:lu-ji']);
const timing=f=>f.id==='source:wang:money:layer-interaction'||/^source:wang:migration:(?:origin|decadal|yearly|matrix)$/.test(f.id)||f.id.startsWith('layer:')&&f.id!=='layer:origin'||f.id.startsWith('interaction:')||/^source:wang:(?:timing:|reading:(?:decadal|yearly|paired-decadal|paired-yearly))/.test(f.id)||f.id.startsWith('source:feixing:timing:');
export function ziweiArgumentFindingStep(id,topicId){
 if(backgroundIds.has(id))return 'background';
 if(timing({id}))return 'time';
 const prefixes=ZIWEI_ARGUMENT_PROFILES[topicId]?.prefixes||(topicId==='self'?['source:self:']:[]);
 if(commonThemeIds.has(id)||prefixes.some(prefix=>id.startsWith(prefix)))return 'theme';
 return null;
}

// Guanyi's argument organization, using the finite readings already produced by
// each source. A readable finding is never promoted to an event discriminator.
export function buildZiweiEventArgument({event,topicId,methods=[],flowMethodReview,transformationScopeReview,date,candidateCount=1}={}){
 const profile=ZIWEI_ARGUMENT_PROFILES[topicId];
 if(!profile||!ZIWEI_EVENT_TOPICS[event?.id]?.includes(topicId)||event.topicStatus!=='corresponding')return {status:'not-applicable'};
 const all=methods.filter(m=>event.methodIds.includes(m.id)).flatMap(m=>m.findings.map(f=>({...f,methodId:m.id,methodTitle:m.title})));
 const specific=f=>!isZiweiProductOrganization(f)&&ziweiArgumentFindingStep(f.id,topicId)&&f.coverageKind!=='method-common'&&(f.coverageKind==='topic-specific'||profile.prefixes.some(prefix=>f.id.startsWith(prefix))),dedicated=all.filter(specific);
 const sourceCoverage=dedicated.length?'limited-conditions':'shared-only';
 const pack=f=>({id:f.id,title:f.title,methodId:f.methodId,methodTitle:f.methodTitle,coverageKind:isZiweiProductOrganization(f)?'product-organization':f.coverageKind,
  status:f.referenceStatus==='ready'&&!f.pending.length?'limited':'held',referenceStatus:f.referenceStatus,
  facts:f.evidence,reading:f.text,source:f.source,condition:f.condition,checks:f.checks,qualification:f.qualification,pending:f.pending,missingRefs:f.missingRefs,sourceChecks:f.sourceChecks||[],unresolvedFacts:!!f.unresolvedFacts});
 const section=(id,title,test,boundary)=>{
  const entries=all.filter(test).map(pack);
  return {id,title,status:entries.length&&entries.every(e=>e.status==='limited')?'limited':'held',entries,boundary};
 };
 const steps=[
  section('background','先看全盘背景与命福两组',f=>ziweiArgumentFindingStep(f.id,topicId)==='background','父母、田宅和命福各自提供观察背景。当前星曜与四化位置不证明现实家庭支持，也不把外在处境和内在体验合成一项评价。'),
  section('theme',`再把整体背景带回${profile.name}条件`,f=>ziweiArgumentFindingStep(f.id,topicId)==='theme',profile.boundary),
  section('time','逐层核对当前日期的运限',f=>ziweiArgumentFindingStep(f.id,topicId)==='time','本命、阶段、流年、流月与其他位置公式保留层次身份；当前一日盘面不能代表整个观察期。'),
 ];
 const balance=all.find(f=>f.id==='balance'),constraints=balance?.evidence.filter(e=>e.roles.includes('制约或牵挂'))||[];
 const constraintsReady=balance?.referenceStatus==='ready';
 const restrictions={status:constraintsReady?'limited':'held',facts:constraints,
  summary:!constraintsReady?'主宫四正的制约检查仍待核，不能把资料不足当作没有制约。':constraints.length?'本题主宫四正保留以下制约或牵挂，与辅助信息并列核对。':'已检查的主宫四正未列出本组制约或牵挂；这不证明其他必要条件都满足。',
  boundary:profile.restriction+' 辅助与制约不按数量抵消。其他条文的待核前提与例外，保留在各自条目里。'};
 const unavailable=steps.some(s=>s.status==='held'),applicationHeld=event.blockers.length>0;
 const methodArguments=methods.filter(m=>m.id!=='shared'&&event.methodIds.includes(m.id)).map(m=>{
  const ownSteps=steps.map(s=>{const entries=s.entries.filter(e=>e.methodId===m.id&&!isZiweiProductOrganization(e));return {id:s.id,title:s.title,entries,status:!entries.length?'not-covered':entries.some(e=>e.status==='held')?'held':'limited'};});
  const organizationEntries=steps.flatMap(s=>s.entries).filter(e=>e.methodId===m.id&&isZiweiProductOrganization(e));
  const entries=ownSteps.flatMap(s=>s.entries),ownDedicated=all.filter(f=>f.methodId===m.id&&specific(f)),coverage=ownDedicated.length?'limited-conditions':'shared-only';
  const status=!entries.length?'not-covered':entries.some(e=>e.status==='held')?'partial':coverage==='shared-only'?'shared-only':'limited';
  return {id:m.id,title:m.title,identity:m.identity||'',steps:ownSteps,organizationEntries,sourceCoverage:coverage,status,applicationStatus:applicationHeld||coverage==='shared-only'?'held':status==='partial'?'partial':'limited',
   summary:!entries.length?'本资料尚未接入独立条目；观易的衔接整理另外保留，不计作本资料规则。':!ownDedicated.length?'本资料在本题只提供通用观察或位置关系，尚无专属主题条件。':status==='partial'?'本资料有专属主题的有限条目，部分引用或前提仍待核；其他资料不补齐本资料。':'本资料的已列主题条件可分别核对，仍不足以判定事件结果。',
   missingStepNote:'本资料未列出的步骤保持未接入；共同软件事实和另一资料的条目不自动变成本资料的规则。',outcomeStatus:'unresolved'};
 });
 return {status:'ready',topicId,topicName:profile.name,title:`从全盘到本题，逐步核对${profile.name}结论`,sourceCoverage,applicationStatus:applicationHeld||sourceCoverage==='shared-only'?'held':unavailable?'partial':'limited',steps,methodArguments,restrictions,methodChoices:reviewZiweiMethodChoices(transformationScopeReview,flowMethodReview,date),gapReview:buildZiweiArgumentGaps({event,steps,methodArguments}),
  contextBlockers:[...event.blockers],alternatives:event.alternatives.map(label=>({label,status:'not-excluded',reason:'现有有限阅读尚未提供完整条件来排除这一结果；本项也不表示盘面支持它。'})),
  candidateScope:'current-only',candidateNote:Number.isInteger(candidateCount)&&candidateCount>1?'本链只展开当前已选候选。下方“这些阅读，换一份候选还成立吗”按全盘背景、主题条件和时间层次另核其他候选；一致只表示所列依据相合，不替代出生资料确认。':'本链只针对当前出生资料与所选口径；没有其他候选对照，不能由此认定出生时刻或口径已经唯一确定。',
  timingNote:flowMethodReview?.status&&flowMethodReview.status!=='inactive'?flowMethodReview.summary+' '+flowMethodReview.decision:'当前没有完整的时间公式对照，不补猜跨体系的采用结果。',
  retained:applicationHeld?'本题的主题、标准或日期仍有待核处。以下已知结构可保留阅读，暂不充作目标期限的事件论证。':sourceCoverage==='shared-only'?'本题目前只有共同盘面与通用关系可读，专属主题条件尚未接入；不把它们当作本题事件规则。':unavailable?'可以保留已核的盘面事实和有限阅读；缺引用、未进入或尚缺前提的部分继续分别暂停。':`本次全盘背景、${profile.name}条件及所列运限可以逐项核对；最终事件仍需另有完整区分依据。`,
  conclusion:`“${event.label}”的结果仍保留未决。当前没有据上述联系选定某一现实结果，也没有补造发生年月。`,outcomeStatus:'unresolved',
  boundary:'这是观易按原方案组织的论证顺序，不是新增作者取舍公式。条目中的原位、条件、有限阅读及限制逐项对应；两份资料继续独立，不用共同引用、重复路径或多数候选增加结论强度。'};
}
