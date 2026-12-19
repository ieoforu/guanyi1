// Wording and observable outcomes only; no admissions policy or chart rule.
export const ZIWEI_STUDY_EVENT={id:'exam',label:'考试与入学阶段',test:/考研|考公|考试|考编|考证|高考|中考|会考|艺考|联考|统考|复试|初试|录取|上岸|入学|学籍注册|新生注册|招生补录|院校补录|研究生调剂|院校调剂|调剂志愿|(?:考研|考公|考试|报考|招生).{0,10}(?:报名|缴费|资格审核|资格复核)|(?:大学|高校|院校|学校|研究生|本科|中学|小学|新生).{0,8}报到/,required:'指明考试或招生名称、阶段、期限及可观察的完成标准。',separate:'报名、资格审核、初试、进入复试、复试结果、调剂、拟录取、正式录取及入学分别定义。'};
const qualification=/资格审核|资格复核|资格审查/;
const provisional=/(?:拟(?:予以|予|被|正式)?|预)录取/;
const formal=/正式录取|最终录取|确认录取|录取通知书/;
export function studyStageRows(text,id='exam'){
 if(id!=='exam')return [];
 const value=String(text||''),rows=[],add=(key,label,met)=>{if(met)rows.push({key,label});};
 add('registration','考试报名',/报名|报考缴费|考试缴费/.test(value));
 add('qualification','资格审核',qualification.test(value));
 add('prelim','初试／笔试',/初试|笔试|国家线|复试线/.test(value));
 const entry=value.replace(/复试资格(?:审核|复核|审查)/g,'');
 add('retest-entry','进入复试',/进(?:入)?复试|复试资格|复试名单|参加复试/.test(entry));
 const result=value.replace(/复试资格(?:审核|复核|审查)?|复试名单|复试线/g,'');
 add('retest-result','复试结果',/复试.{0,8}(?:通过|成绩|合格|过关)|通过复试/.test(result));
 add('adjustment','调剂／补录阶段',/调剂|补录/.test(value));
 add('provisional-admission','拟录取',provisional.test(value));
 // A provisional notification is not a formal admission notification.
 const admission=value.replace(/(?:拟(?:予以|予|被|正式)?|预)录取(?:通知书|通知|名单|公示)?/g,'');
 add('admission','正式录取',formal.test(admission));
 if(/录取|入学通知书/.test(admission)&&!rows.some(r=>r.key==='admission'))add('admission-unspecified','录取（阶段未细分）',true);
 const enrolment=value.replace(/(?:新生)?入学(?:录取)?通知(?:书)?/g,'');
 add('enrolment','入学报到',/入学|报到|学籍注册|新生注册/.test(enrolment));
 if(/复试/.test(value)&&!rows.some(r=>r.key.startsWith('retest')||r.key==='prelim'||r.key==='qualification'))add('retest','复试（阶段未细分）',true);
 return rows;
}
export function studyStagesCorrespond(questionKey,criterionKey){
 return questionKey===criterionKey||questionKey==='admission-unspecified'&&['admission','provisional-admission'].includes(criterionKey)||questionKey==='retest'&&criterionKey.startsWith('retest');
}
export function studyStageUnspecified(questionStages,criterionStages){
 return questionStages.some(r=>['admission','provisional-admission'].includes(r.key))&&criterionStages.some(r=>r.key==='admission-unspecified')&&!criterionStages.some(r=>['admission','provisional-admission'].includes(r.key))||questionStages.some(r=>['retest-entry','retest-result'].includes(r.key))&&criterionStages.some(r=>r.key==='retest')&&!criterionStages.some(r=>['retest-entry','retest-result'].includes(r.key));
}
export const EXPLICIT_WORK_ENTRY=/入职|就职|到岗|工作报到|单位报到|(?:公司|单位|雇主|岗位|教师).{0,8}(?:报到|上班)/;
export function studyEnrolmentContext(text){return /入学|学籍|新生|录取|(?:大学|高校|院校|学校|研究生|本科|中学|小学).{0,8}报到/.test(text);}
export function matchesZiweiStudyEvent(definition,text){
 const explicitStudy=/考研|考公|考试|考编|考证|高考|中考|会考|艺考|联考|统考|复试|初试|录取|上岸|入学|学籍注册|新生注册|招生补录|院校补录|研究生调剂|院校调剂|调剂志愿/;
 return String(text).split(/[，,。；;！？?\n]/).some(clause=>definition.test.test(clause)&&(!EXPLICIT_WORK_ENTRY.test(clause)||explicitStudy.test(clause)));
}
export function studyReportedCompletion(text){return /(?:已经|早已|已)(?:被)?(?:拟(?:予以|予|正式)?录取|预录取|正式录取|录取|入学|注册入学|学籍注册|报名成功|成功报名|完成报名|完成入学|完成考试报名|取得复试资格|获得复试资格)/.test(text);}
export function reviewStudyOutcomeCriterion(question,criterion,{stageKey}={}){
 const receipt=/收到|拿到|取得|领取|签收/,document=/录取(?:结果)?通知(?:书)?|入学通知(?:书)?/;
 const clauses=text=>String(text).split(/[，,。；;\n]|但是|不过|然而|并且|而且|并|且/).map(s=>s.trim()).filter(Boolean);
 const receiptQuestions=clauses(question).filter(s=>receipt.test(s)&&document.test(s)&&!/(?:不要求|不必|无需|不用).{0,4}(?:收到|拿到|取得|领取|签收)/.test(s));
 for(const asked of receiptQuestions){
  const requested=studyStageRows(asked).filter(p=>!stageKey||studyStagesCorrespond(stageKey,p.key));
  if(!requested.length)continue;
  const relevant=clauses(criterion).filter(s=>studyStageRows(s).some(c=>requested.some(q=>studyStagesCorrespond(q.key,c.key))));
  // A different or unspecified stage is handled by the stage checker below.
  if(!relevant.length)continue;
  const completed=relevant.some(s=>document.test(s)&&receipt.test(s)&&!/(?:未|尚未|并未|没有|没能|还没).{0,4}(?:收到|拿到|取得|领取|签收)/.test(s)&&!/计划|准备|承诺|打算|将要|预计|安排|意向|拟(?:发|寄|领取|签收|收到)|将(?:发|寄|收到|领取)/.test(s));
  if(!completed)return {status:'result-mismatch',reason:'问题要求实际收到所指通知，标准目前只明确了计划、承诺、寄发、名单或尚未收到；请另写收到、领取或签收该阶段通知的完成条件，名单公示与寄发不自动等于本人收到。'};
 }
 if(stageKey&&stageKey!=='enrolment')return null;
 const actualQuestion=String(question).replace(/(?:入学|报到|注册).{0,4}(?:通知书|通知|安排|计划)/g,'');
 if(!/入学|报到|学籍注册|新生注册/.test(actualQuestion))return null;
 const notice=/通知|录取|安排|计划|准备|意向/.test(criterion),actual=/实际(?:入学|报到|到校|注册)|完成(?:入学|报到|学籍注册|新生注册)|办理(?:入学|报到|学籍注册)|正式(?:入学|报到)|已(?:经)?(?:入学|报到)/.test(criterion);
 if(notice&&!actual)return {status:'result-mismatch',reason:'问题关心实际入学或报到，标准目前只写了通知、录取或安排；请明确到校报到、入学手续或学籍注册的实际完成条件。'};
 return null;
}
