import {reviewZiweiFindingReferences,ziweiMethodReferenceRequirements} from './ziweiFindingReferences.js';
import {identifyZiweiMethod,buildZiweiMethodViews} from './ziweiMethodViews.js';
import {reviewZiweiQuestionContext} from './ziweiQuestionContext.js';
import {ZIWEI_EVENT_TOPICS,ZIWEI_EVENT_TOPIC_NAMES} from './ziweiEventTopics.js';
import {buildZiweiEventArgument} from './ziweiEventArgument.js';
import {ziweiQuestionStageSubject} from './ziweiQuestionStageCatalog.js';
import {isZiweiProductOrganization} from './ziweiReadingAttribution.js';
// These are distinctions between real outcomes, not chart-derived alternatives.
const outcomes={
 'family-communication':['恢复联系','完成一次沟通','达成双方约定'],'family-care':['照护意向','分工或计划','开始执行','约定期间实际落实'],'family-support':['支持意向或承诺','确认资助安排','部分实际收到','约定全额实际收到'],
 promotion:['正式职级或职务变化','代理职责','平级调岗','仅薪酬变化'],offer:['正式录用通知','口头意向或面试通过','实际入职'],onboard:['实际报到','仅收到录用','延期或未入职'],exam:['考试报名','资格审核','初试或笔试','进入复试','复试结果','调剂或补录','拟录取','正式录取','入学报到'],raise:['调整意向','薪酬标准正式生效','实际领取另核'],'salary-payment':['发放承诺或通知','部分实际收到','约定足额实际收到'],payment:['承诺或协议','首笔或部分回款','约定全额实际到账'],relationship:['认识或约会','单方好感','双方确认恋爱'],reunion:['恢复联系','见面','双方恢复关系'],marry:['订婚','婚姻登记','婚礼','共同居住'],move:['申请递交或受理','签证或居留许可获批','签证实际领取','出行通知与安排','实际出发或抵达','外派确认与实际到岗','搬家安排与实际迁居','实际定居或长期居住'],home:['房屋签约','贷款审批','实际放款','产权登记','权证领取','交付','入住'],resign:['离职意向','平级调岗','实际劳动关系或雇主变化'],
 'business-start':['创业意向','注册成立','营业执照领取','实际营业'],partnership:['合伙意向','协议签署','约定出资实缴','开始共同经营'],'business-performance':['经营收入','毛利润','净利润','盈亏平衡','利润分配或实际到账'],'business-exit':['退出协议','约定退出完成','清算或结算','退出款项实际到账'],
};
export {ziweiPendingRequirements} from './ziweiFindingReferences.js';
function traceFinding(result,f,requirements){
 const {referenceStatus,evidence,missingRefs,sourceChecks,unresolvedFacts,pending}=reviewZiweiFindingReferences(result,f,requirements);
 return {id:f.id,title:f.title,text:f.text,status:f.status,coverageKind:isZiweiProductOrganization(f)?'product-organization':f.coverageKind,referenceStatus,evidence,missingRefs,sourceChecks,unresolvedFacts,source:f.source||null,condition:f.condition||null,qualification:f.qualification||'本条尚未提供完整适用范围。',checks:f.checks||[],pending,
  boundary:'本条的已核原位、有限传统阅读及待核前提各自保留；它没有据此排除本题的其他现实结果。'};
}
export function reviewZiweiEventEvidence({interpretation,synthesis,topicId,date='',candidateCount=1}={}){
 const boundary='本节是观易对本次事件与现有依据的阅读组织，不新增作者规则。现实结果清单不是从命盘推导的预测；来源相同、两份资料相似或候选多数均不提高事件概率，不评分、不保存。';
 const inactive=()=>({status:'not-applicable',events:[],methods:[],boundary});
 if(!interpretation?.needsEventDefinition||interpretation.isMind||interpretation.realDecision||interpretation.isExplanationReview||interpretation.taskLabel==='排盘复查')return inactive();
 const held=reason=>({status:'held',reason,events:[],methods:[],boundary});
 if(!Array.isArray(synthesis?.findings)||!Array.isArray(synthesis?.evidence)||synthesis.status==='held')return held(synthesis?.reason||'当前综合阅读资料不足，先核对盘面。');
 const uniqueIds=rows=>rows.every(x=>typeof x?.id==='string'&&x.id)&&new Set(rows.map(x=>x.id)).size===rows.length;
 if(!uniqueIds(synthesis.findings)||!uniqueIds(synthesis.evidence)||synthesis.findings.some(f=>!Array.isArray(f.refs)||new Set(f.refs).size!==f.refs.length))return held('当前依据身份缺失或重复，暂不组织事件依据。');
 const context=reviewZiweiQuestionContext({result:interpretation,topicId,date}),sourceMethods=buildZiweiMethodViews(synthesis.findings,synthesis.evidence);
 const groups=[{id:'shared',title:'共同盘面与基础象意'},...sourceMethods.map(m=>({id:m.id,title:m.title,identity:m.identity,limitations:m.limitations}))];
 const methods=groups.map(g=>{const requirements=ziweiMethodReferenceRequirements(synthesis,g.id);return {...g,findings:synthesis.findings.filter(f=>identifyZiweiMethod(f.id)===g.id).map(f=>traceFinding(synthesis,f,requirements))};}).filter(g=>g.findings.length);
 const requested=interpretation.requestedEvents?.length?interpretation.requestedEvents:[{id:'unclassified',label:'尚未明确的后续事件'}];
 if(!uniqueIds(requested))return held('本次事件身份不足或重复，暂不组织事件依据。');
 const events=requested.map(e=>{
  const eventContext=context.eventContexts.find(t=>t.id===e.id),timing=eventContext?.context||context;
  const topics=ZIWEI_EVENT_TOPICS[e.id]||[],applicable=topics.includes(topicId),definition=interpretation.definitionReview?.rows?.find(r=>r.id===e.id),criterion=eventContext?eventContext.criterionClauses.join('，'):interpretation.criterion||'';
  const definitionStatus=!criterion?'missing':!definition?'unclassified':definition.status;
  const blockers=[...(eventContext?.reasons||[])];
  if(!topics.length)blockers.push('本次后续事件尚未明确，先说明具体阶段与完成标准。');
  else if(!applicable)blockers.push('当前主题不对应这项事件，先切到对应主题，不借用当前主题的条件作答。');
  if(definitionStatus!=='corresponding')blockers.push(definition?.reason||'本项事件与发生标准仍待明确或核对。');
  if(eventContext?eventContext.status==='held':interpretation.time?.state==='missing')blockers.push('本次观察期限尚未明确。');
  if(!context.currentDate)blockers.push('当前浏览日期无效，先核对日期再读运限依据。');
  if(timing.blocked)blockers.push('问题的阶段、标准或时间文字尚有待核内容。');
  if(timing.precise&&timing.window.status==='outside')blockers.push('当前浏览日不在所写的具体时间范围内，以下当前盘面不充作该期限依据。');
  if(timing.window.status==='boundary')blockers.push('当前浏览日在期限边界，是否包含当日尚未明确。');
  if(timing.hasYears&&!timing.yearMatches&&!timing.precise)blockers.push('当前浏览日不在所问年份内；以下保持当前日期的事实，不充作目标年份依据。');
  const stageContexts=(timing.stageContexts||[]).filter(s=>s.parentEventId===e.id).map(s=>{const reasons=[...s.reasons];if(!applicable)reasons.push('当前主题不对应'+ziweiQuestionStageSubject(e.id)+'阶段，请先切到'+(ZIWEI_EVENT_TOPIC_NAMES[topics[0]]||'对应主题')+'。');if(!context.currentDate)reasons.push('当前浏览日期无效。');if(s.context.window.status==='outside')reasons.push('当前浏览日不在本阶段的期限内，不充作该阶段期限依据。');if(s.context.window.status==='boundary')reasons.push('本阶段期限边界日是否包含尚未明确。');return {id:s.id,parentEventId:s.parentEventId,label:s.label,status:s.status,timeBindingStatus:s.timeBindingStatus||'unknown',questionClauses:s.questionClauses,criterionClauses:s.criterionClauses,definition:s.definition,timingCaption:s.context.caption,blockers:[...new Set(reasons)],outcomeStatus:'unresolved'};});
  return {stageContexts,studyStageContexts:stageContexts.filter(s=>s.parentEventId==='exam'),moveStageContexts:stageContexts.filter(s=>s.parentEventId==='move'),homeStageContexts:stageContexts.filter(s=>s.parentEventId==='home'),productStageContexts:stageContexts.filter(s=>!['exam','move','home'].includes(s.parentEventId)),timingCaption:timing.caption,timeBinding:eventContext?.status||null,id:e.id,label:e.label,criterion,definitionStatus,questionStages:definition?.questionStages||[],criterionStages:definition?.criterionStages||[],topicStatus:topics.length?(applicable?'corresponding':'mismatch'):'unknown',suggestedTopics:topics.map(id=>({id,name:ZIWEI_EVENT_TOPIC_NAMES[id]})),alternatives:outcomes[e.id]||[],blockers:[...new Set(blockers)],methodIds:applicable?methods.map(m=>m.id):[],
   // Current synthesis findings contain positions and finite traditional
   // conditions, not a verified discriminator between observable events.
   outcomeStatus:'unresolved',reason:'现有条目尚未提供能排除其他具体结果的完整事件区分规则，结论保留未决。'};
 });
 for(const event of events)event.argument=buildZiweiEventArgument({event,topicId,methods,flowMethodReview:synthesis.flowMethodReview,transformationScopeReview:synthesis.transformationScopeReview,date,candidateCount});
 return {status:'ready',events,methods,currentDate:date,contextCaption:context.caption,candidateNote:Number.isInteger(candidateCount)&&candidateCount>1?'这里只展开当前已选候选的依据；其余出生候选须另作综合比较，未因当前盘可读而排除。':'这里只展开当前已选出生资料与排盘口径的依据。',
  knownBackground:interpretation.knownEvents?.length?'你说明的已发生事件或安排不加入下面的命盘事实，也不计作推断结果。':'',boundary};
}
