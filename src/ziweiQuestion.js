import {bindZiweiQuestionEventTimes} from './ziweiQuestionEventTime.js';
import {readZiweiQuestionTime} from './ziweiQuestionTime.js';
import {partitionZiweiQuestion} from './ziweiQuestionBackground.js';
import {reviewZiweiCriterion} from './ziweiCriterionReview.js';
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {ZIWEI_BUSINESS_EVENTS} from './ziweiBusinessQuestion.js';
import {ZIWEI_FAMILY_EVENTS,FAMILY_OTHER_MIND} from './ziweiFamilyQuestion.js';
import {isZiweiExplanationReviewQuestion} from './ziweiExplanationReview.js';
import {ZIWEI_STUDY_EVENT,studyEnrolmentContext,EXPLICIT_WORK_ENTRY} from './ziweiStudyQuestion.js';
import {bindZiweiStudyStageTimes} from './ziweiStudyStageTime.js';
import {ZIWEI_SALARY_EVENTS} from './ziweiSalaryQuestion.js';
import {ZIWEI_MOVE_EVENT} from './ziweiMoveQuestion.js';
import {bindZiweiMoveStageTimes} from './ziweiMoveStageTime.js';
import {ZIWEI_HOME_EVENT} from './ziweiHomeQuestion.js';
import {bindZiweiHomeStageTimes} from './ziweiHomeStageTime.js';
import {bindZiweiProductStageTimes} from './ziweiProductStageTime.js';
const eventDefinitions=[
 ...ZIWEI_FAMILY_EVENTS,
 ...ZIWEI_BUSINESS_EVENTS,
 {id:'promotion',label:'正式晋升',test:/晋升|升职|职级/,required:'正式职级或职务变化，以书面通知等明确事实为准。',separate:'仅加薪、代理职责或平级调岗不自动算晋升。'},
 {id:'offer',label:'录用通知',test:/录用|offer|工作邀约/i,required:'收到目标单位正式录用通知。',separate:'面试通过、口头意向与正式录用分别确认。'},
 {id:'onboard',label:'实际入职',test:/入职|报到/,required:'完成约定的实际入职或报到。',separate:'录用通知与实际入职不是同一结果。'},
 ZIWEI_STUDY_EVENT,
 ...ZIWEI_SALARY_EVENTS,
 {id:'payment',label:'实际回款',test:/回款|到账|欠款|收回.*钱|讨债|(?:收到|收回|收齐|实收).{0,8}(?:客户款|客户货款|客户欠款|货款|工程款|项目款|应收款)/,required:'约定款项在期限内实际到账。',separate:'承诺还款、部分回款与全额到账不能替代。'},
 {id:'relationship',label:'确认恋爱关系',test:/脱单|恋爱|确定关系|确认关系/,required:'双方明确确认恋爱关系。',separate:'认识新人、约会、单方好感分别看。'},
 {id:'reunion',label:'恢复关系',test:/复合|恢复关系/,required:'双方明确恢复所指关系。',separate:'重新联系、见面与恢复关系分别确认。'},
 {id:'marry',label:'婚姻阶段',criterionExample:'例如：2027年3月双方正式订婚，2027年5月完成婚姻登记；婚礼另写时间与完成标准。',test:/结婚|领证|登记婚姻|婚姻登记|婚礼|订婚/,required:'明确是订婚、登记还是婚礼。',separate:'关系确认、订婚、登记、共同居住不合并。'},
 ZIWEI_MOVE_EVENT,
 ZIWEI_HOME_EVENT,
 {id:'resign',label:'工作变动',test:/辞职|离职|跳槽|裁员|换工作/,required:'明确主动离职、解除合同还是更换雇主。',separate:'调岗、离职意向与实际劳动关系变化分别看。'},
];
export function interpretZiweiQuestion({question='',task='structure',criterion='',realContext='',topicName='',referenceDate='',structuredDecisionContext=false,backgroundOverrides=[]}){
 const text=String(question).trim();
 const events=eventDefinitions.filter(e=>matchesZiweiQuestionEvent(e,text)).map(({test,...e})=>e);
 const background=partitionZiweiQuestion(text,eventDefinitions,referenceDate,backgroundOverrides),{knownEvents,inquiryText}=background;
 const excludedParts=background.parts.filter(p=>p.role==='excluded');
 const isExplanationReview=isZiweiExplanationReviewQuestion(excludedParts.length?background.parts.filter(p=>p.role!=='excluded').map(p=>p.text).join('，'):text,task);
 const scopeUnspecified=Boolean(!isExplanationReview&&task!=='review'&&excludedParts.length&&!inquiryText.trim());
 const requestedEvents=eventDefinitions.filter(e=>matchesZiweiQuestionEvent(e,inquiryText)).map(({test,...e})=>e);
 if(knownEvents.some(e=>e.eventId==='exam')&&studyEnrolmentContext(knownEvents.filter(e=>e.eventId==='exam').map(e=>e.text).join('，'))&&/报到|入学|注册/.test(inquiryText)&&!EXPLICIT_WORK_ENTRY.test(inquiryText)&&!/公司|工商|营业执照|合伙/.test(inquiryText)){
  const index=requestedEvents.findIndex(e=>e.id==='onboard');if(index>=0)requestedEvents.splice(index,1);
  if(!requestedEvents.some(e=>e.id==='exam')){const {test,...event}=ZIWEI_STUDY_EVENT;requestedEvents.push(event);}
 }
 if(knownEvents.some(e=>e.eventId==='home')&&!requestedEvents.some(e=>e.id==='home')&&/放款|过户|交付|交房|入住|产权登记/.test(inquiryText)){
  const {test,...home}=eventDefinitions.find(e=>e.id==='home');requestedEvents.push(home);
 }
 const isMind=!isExplanationReview&&(FAMILY_OTHER_MIND.test(inquiryText)||/(?:他|她|对方).{0,12}(?:喜欢|爱我|爱不爱|认真|想法|故意|心里|动机)|故意针对/.test(inquiryText));
 const realDecision=!isExplanationReview&&!scopeUnspecified&&(task==='decision'||/该不该|应不应该|要不要|选哪|选择|是否应该/.test(inquiryText));
 const followUp=knownEvents.length>0&&requestedEvents.length===0&&Boolean(inquiryText);
 const needsEventDefinition=Boolean(!isExplanationReview&&!scopeUnspecified&&task!=='review'&&!isMind&&!realDecision&&(requestedEvents.length||task==='event'||followUp));
 const criterionActive=!scopeUnspecified&&(needsEventDefinition||(!isExplanationReview&&!text&&task!=='review'&&!realDecision&&!isMind));
 const time=readZiweiQuestionTime(inquiryText,criterionActive?criterion:'',referenceDate),years=time.years,requestedMonths=time.months;
 if(knownEvents.length||excludedParts.length)time.sources[0].label='待回答部分';
 const asksExact=!isExplanationReview&&(/哪(?:一)?个?月|几月|哪天|几号|何时|什么时候|多久/.test(inquiryText)||requestedMonths.length>0);
 const definitionReview=reviewZiweiCriterion({question:inquiryText,events:requestedEvents,criterion,definitions:eventDefinitions,enabled:needsEventDefinition});
 const eventTimes=needsEventDefinition?bindZiweiQuestionEventTimes({question:inquiryText,criterion,events:requestedEvents,definitions:eventDefinitions,referenceDate}):[];
 const studyStageTimes=needsEventDefinition?bindZiweiStudyStageTimes({question:inquiryText,criterion,events:requestedEvents,definitions:eventDefinitions,referenceDate}):[];
 const moveStageTimes=needsEventDefinition?bindZiweiMoveStageTimes({question:inquiryText,criterion,events:requestedEvents,definitions:eventDefinitions,referenceDate}):[];
 const homeStageTimes=needsEventDefinition?bindZiweiHomeStageTimes({question:inquiryText,criterion,events:requestedEvents,definitions:eventDefinitions,referenceDate}):[];
 const productStageTimes=needsEventDefinition?bindZiweiProductStageTimes({question:inquiryText,criterion,events:requestedEvents,definitions:eventDefinitions,referenceDate}):[];
 const missing=[];
 if(scopeUnspecified)missing.push('当前句子均未列为待回答内容，请补充这次要问什么，或在逐句用途中重新标注。');
 if(!text)missing.push(isExplanationReview?'请填写这次要复查的内容；下方原话与现实反馈单独填写。':'尚未填写具体问题，当前展示所选主题的结构阅读。');
 if(needsEventDefinition&&time.state==='missing')missing.push('需要明确观察期限；填写发生标准不等于已经填写期限。');
 missing.push(...time.issues);
 missing.push(...definitionReview.issues);
 for(const stage of [...studyStageTimes,...moveStageTimes,...homeStageTimes,...productStageTimes])for(const reason of stage.reasons)missing.push(stage.label+'：'+reason);
 if(needsEventDefinition&&!criterion.trim())missing.push('需要明确什么结果算发生；下方列出各事件的区别。');
 if(needsEventDefinition&&time.sources[1].years.length&&/^[\d\s年月日号./—\-至到内前后起止截止自从观察期年底年初今年明后]+$/.test(criterion.trim()))missing.push('发生标准里目前只有时间，请补充可观察的结果。');
 if(followUp&&needsEventDefinition&&!criterion.trim())missing.push('请明确后续关心哪件事；“顺利”需要具体完成标准。');
 if(!isExplanationReview&&knownEvents.length&&!inquiryText)missing.push('请补充这次想问的后续问题。');
 if(realDecision&&!realContext.trim()&&!structuredDecisionContext)missing.push('需要补充现实选项、成本和约束。');
 let answer;
 if(isExplanationReview)answer='这次先复查上次的解释。请在下方保留原话、当时的问题与标准，再对照输入、版本、出处、条件、其他可能结果及表述具体程度；你说明的现实反馈单列，不把当前依据自动当成上次依据，也不重写原判断。';
 else if(!text)answer=`当前查看“${topicName}”的盘面结构。填写问题后，可分清事件、时间和现实选择。`;
 else if(scopeUnspecified)answer='已保留本次明确不问的内容；目前尚无待回答的问题。请补充这次要问什么，或在逐句用途中重新标注；原有发生标准不会替你生成一个新问题。';
 else if(isMind)answer='这条问题涉及他人的想法。单人命盘不能确定亲属等他人的真实想法，也不能确定对方是否喜欢、是否认真或是否故意针对；可以整理可观察的互动事实，并另看本人的关系主题。';
 else if(task==='review')answer='这次先复查原始钟表记录、经度与时间校正，再核对换日、闰月、年界和四化表。下方可分别比较出生候选与安星算法，先定位差异，再比较解释。';
 else if(realDecision)answer=(realContext.trim()||structuredDecisionContext)?'这条问题涉及现实选择。已提供的现实条件与传统盘面分别查看，选择还要比较各选项的成本、收益与约束。':'这条问题涉及现实选择，请先补充选项与现实约束，再把盘面作为独立的传统阅读材料。';
 else if(definitionReview.issues.length)answer='问题与发生标准尚未对应，请先统一事件及阶段。原内容保留供修改，当前盘面可继续作为结构阅读，不据不对应的标准作事件判断。';
 else if(studyStageTimes.some(s=>s.status==='held'))answer='学业各阶段的期限或发生标准尚未分别对应，请按阶段明细核对；原文字保留，当前盘面不代答尚未明确的期限。';
 else if(moveStageTimes.some(s=>s.status==='held'))answer='迁移各阶段的期限或发生标准尚未分别对应，请按阶段明细核对；原文字保留，当前盘面不代答尚未明确的期限。';
 else if(homeStageTimes.some(s=>s.status==='held'))answer='房产各阶段的期限或发生标准尚未分别对应，请按阶段明细核对；原文字保留，当前盘面不代答尚未明确的期限。';
 else if(productStageTimes.some(s=>s.status==='held'))answer='本次事件各阶段的期限或发生标准尚未分别对应，请按阶段明细核对；原文字保留，当前盘面不代答尚未明确的期限。';
 else if(requestedEvents.length)answer=`这次待回答的是${requestedEvents.map(e=>e.label).join('、')}。${knownEvents.length?'你已说明的背景另列，不作为本次预测所得。':''}${requestedEvents.length>1?'这些结果分别处理，不能用其中一个发生代替另一个。':''}当前可以展开相关盘面依据；这些位置联系尚不足以单独确认事件会发生${asksExact?'，也不能直接锁定某月或某日':''}。`;
 else if(knownEvents.length)answer=followUp?criterion.trim()?'你已说明的事件或安排作为背景保留。后续过程按你填写的标准另行核对，不把已知安排或补充的现实资料计作命盘预测所得。':'你已说明的事件或安排作为背景保留。本次关注的是后续过程，需要先说明具体阶段、期限与完成标准；不能把已知安排当成一次预测命中。':'已保留你说明的背景。请补充这次想问什么；已发生或已安排的内容不会被当成待预测结果。';
 else answer='这条问题可先从所选主题的星系、宫位联系与分层四化理解；具体结果需要进一步明确事件与条件。';
 return {backgroundParts:background.parts,excludedParts,scopeUnspecified,isExplanationReview,eventTimes,studyStageTimes,moveStageTimes,homeStageTimes,productStageTimes,text,events,requestedEvents,knownEvents,inquiryText,backgroundBoundary:background.boundary,followUp,needsEventDefinition,criterionActive,definitionReview,years,requestedMonths,asksExact,isMind,realDecision,missing,answer,taskLabel:isExplanationReview?'解释复查':scopeUnspecified?'范围待明确':isMind?'他人动机':task==='review'?'排盘复查':realDecision?'现实选择':followUp?'后续过程':requestedEvents.length||task==='event'?'具体事件':knownEvents.length?'背景说明':asksExact?'时间问题':'结构解释',
  timeframe:time.caption,time,
  criterion:criterion.trim(),realContext:realContext.trim()};
}
