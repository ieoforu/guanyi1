import {readZiweiQuestionTime} from './ziweiQuestionTime.js';
import {compareZiweiQuestionWindow} from './ziweiQuestionWindow.js';
import {reviewZiweiFindingReferences} from './ziweiFindingReferences.js';
import {identifyZiweiMethod} from './ziweiMethodViews.js';
import {splitCriterion} from './ziweiCriterionReview.js';
const clean=x=>typeof x==='string'?x.trim():'';
function validCurrentDate(value){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);if(!m)return false;const [y,n,d]=m.slice(1).map(Number),x=new Date(Date.UTC(y,n-1,d));return y>=1950&&y<=2099&&x.getUTCFullYear()===y&&x.getUTCMonth()===n-1&&x.getUTCDate()===d;}
export const ZIWEI_EXPLANATION_CHECKS=Object.freeze([
 Object.freeze({id:'input',label:'输入与口径',prompt:'原始钟表、地点、历法、换日和四化表是否与当时相同？'}),
 Object.freeze({id:'source',label:'出处与版本',prompt:'当时引用哪份资料、哪条规则？正文、补注和软件位置是否分清？'}),
 Object.freeze({id:'conditions',label:'成立条件与例外',prompt:'必要条件是否齐备？有没有把资料缺失当成条件通过或不成立？'}),
 Object.freeze({id:'alternatives',label:'相反依据与其他结果',prompt:'同一依据是否也能解释调岗、加薪等其他结果？当时如何区分？'}),
 Object.freeze({id:'granularity',label:'结论具体程度',prompt:'原依据是否足以支持原话中的确定程度、事件、年份、月份或日期？'}),
 Object.freeze({id:'information',label:'现实资料的补充时间',prompt:'现实反馈或补充资料是否在原判断之后才提供？后补信息不充作事前判断依据。'}),
]);
export function isZiweiExplanationReviewQuestion(text,task){
 if(task==='explanation-review')return true;
 if(['review','decision'].includes(task))return false;
 return /(?:上次|之前|以前|原来|先前)[\s\S]{0,30}(?:没算中|没应验|算错|断错|不准|解释错|判断错|预测错|说错)|(?:复查|回看|核对).{0,12}(?:上次|之前|原来)(?:的)?(?:解释|判断|预测|结论|说法)|(?:上次|之前|原来)(?:的)?(?:解释|判断|预测|结论|说法).{0,12}(?:复查|核对|有误|不符|不同|矛盾|哪里|为什么)/.test(String(text||''));
}
export function createZiweiExplanationReviewDraft(){
 return {originalQuestion:'',originalStatement:'',originalCriterion:'',reportedOutcome:'',priorVersion:'',priorMethod:'unknown',priorReferenceDate:'',priorInput:'',priorBasis:'',addedContext:'',informationTiming:'unknown',findingId:'',checks:{}};
}
function currentBasis(synthesis,id){
 const held=reason=>({status:'held',reason,evidence:[]});
 if(!id)return held('选择一条当前依据，再与上次原话对照。');
 if(!synthesis||synthesis.status==='held'||!Array.isArray(synthesis.findings)||!Array.isArray(synthesis.evidence))return held('当前综合依据不足，先核对当前命盘。');
 const unique=rows=>rows.every(r=>r&&typeof r.id==='string'&&r.id)&&new Set(rows.map(r=>r.id)).size===rows.length;
 if(!unique(synthesis.findings)||!unique(synthesis.evidence))return held('当前依据身份缺失或重复，暂不指定对照条目。');
 const f=synthesis.findings.find(f=>f.id===id);
 if(!f)return held('所选条目不在当前主题依据中，请重新选择。');
 if(!Array.isArray(f.refs)||new Set(f.refs).size!==f.refs.length)return held('本条引用缺失或重复，暂缓依据对照。');
 const references=reviewZiweiFindingReferences(synthesis,f),referenceStatus=references.referenceStatus==='ready'&&references.pending.length?'held':references.referenceStatus;
 return {...references,status:referenceStatus,title:f.title,text:f.text,id:f.id,methodId:identifyZiweiMethod(f.id),source:f.source||null,qualification:f.qualification||'本条尚未提供完整适用范围。',checks:f.checks||[],reason:referenceStatus==='ready'?'这条当前依据可展开核对；它不自动支持上次原话的事件、程度或时间。':referenceStatus==='not-started'?'当前尚未进入本层，不能替代上次已发生时段的依据。':'当前条目或引用仍待核；保留已知事实，不据此补齐上次结论。'};
}
export function reviewZiweiExplanationRevision(draft,current={},synthesis){
 const d=draft||{},basis=currentBasis(synthesis,clean(d.findingId)),criterionParts=splitCriterion(clean(d.originalCriterion)),time=readZiweiQuestionTime(clean(d.originalQuestion),criterionParts.positive,clean(d.priorReferenceDate)),currentDateValid=validCurrentDate(clean(current.date)),window=currentDateValid?compareZiweiQuestionWindow(time.sources,clean(current.date)):{status:'held',hasConstraint:false,reason:'当前浏览日无效，暂不核对它是否对应原期限。'};
 const statementTime=readZiweiQuestionTime(clean(d.originalStatement),'',clean(d.priorReferenceDate)),statementSource={...statementTime.sources[0],id:'prior-statement',label:'上次解释原话'},hasStatementTime=Boolean(statementSource.window.windows.length||statementSource.window.unresolved||statementTime.issues.length),hasOriginalTime=time.sources.some(s=>s.window.windows.length||s.window.unresolved);
 const statementComparison=hasStatementTime&&hasOriginalTime?compareZiweiQuestionWindow([...time.sources,statementSource],clean(current.date)):{status:'unclassified',hasConstraint:false};
 const methods=['shared','wang-reference','zhang-reference'],priorMethod=methods.includes(d.priorMethod)?d.priorMethod:'unknown';
 const versionStatus=!clean(d.priorVersion)||!clean(current.version)?'unknown':clean(d.priorVersion)===clean(current.version)?'same-label':'different-label';
 const methodStatus=priorMethod==='unknown'||!basis.methodId?'unknown':priorMethod===basis.methodId?'same-label':'different-label';
 const issues=[];
 if(!currentDateValid)issues.push(window.reason);
 for(const [key,label] of [['originalQuestion','当时问的具体问题'],['originalStatement','上次解释原话'],['originalCriterion','当时的发生标准与期限'],['reportedOutcome','你现在观察到的事实'],['priorInput','当时采用的输入与口径'],['priorBasis','上次引用的规则与依据']])if(!clean(d[key]))issues.push('尚未填写'+label+'。');
 if(versionStatus==='unknown')issues.push('上次或当前版本未明确，不能认定已复现当时版本。');
 else if(versionStatus==='different-label')issues.push('上次与当前版本标签不同；当前盘面不作为旧版本已复现的证明。');
 if(methodStatus==='unknown')issues.push('上次资料身份或当前对照条目未明确。');
 else if(methodStatus==='different-label')issues.push('上次所用资料与当前条目身份不同，不能互相替代。');
 issues.push(...time.issues);
 if(hasStatementTime)issues.push(...statementTime.issues);
 if(statementComparison.status==='conflict')issues.push('上次原话与当时问题、标准的时间文字没有交集，请核对原时间表述。');
 else if(statementComparison.status==='held')issues.push('上次原话与原期限的时间对应仍待核，不默认把两者当作同一观察范围。');
 if(time.state==='missing')issues.push('当时问题的公历期限仍未明确。');
 if(basis.status!=='ready')issues.push(basis.reason);
 const informationTiming=['before','after'].includes(d.informationTiming)?d.informationTiming:'unknown';
 if(clean(d.addedContext)&&informationTiming==='unknown')issues.push('补充现实资料的时间尚未明确。');
 const checks=ZIWEI_EXPLANATION_CHECKS.map(c=>{const entry=d.checks?.[c.id]||{},statement=['same','difference','not-applicable'].includes(entry.status)?entry.status:'unknown',basis=clean(entry.basis),status=statement==='unknown'?'unknown':!basis?'basis-missing':statement==='same'?'reported-no-difference':statement==='difference'?'reported-difference':'reported-not-applicable';return {...c,status,basis};});
 return {status:'ready',original:{question:clean(d.originalQuestion),statement:clean(d.originalStatement),criterion:clean(d.originalCriterion),outcome:clean(d.reportedOutcome),input:clean(d.priorInput),basis:clean(d.priorBasis),version:clean(d.priorVersion),method:priorMethod,referenceDate:time.referenceDate,addedContext:clean(d.addedContext)},current:{version:clean(current.version),date:clean(current.date),topic:clean(current.topic)},currentDateValid,versionStatus,methodStatus,time,window,statementTime,statementComparison,hasStatementTime,excludedCriterion:criterionParts.excluded,basis,checks,issues:[...new Set(issues)],informationTiming,
  informationNote:clean(d.addedContext)?informationTiming==='after'?'这份现实资料由你标为原判断之后补充，单独保留，不加入原判断当时的依据。':informationTiming==='before'?'这份现实资料由你标为原判断之前已提供；仍需与上次原文及输入核实。':'补充时间待核，不默认属于原判断时已知的资料。':'尚未填写额外现实资料。',
  conclusionStatus:'unresolved',conclusion:'目前可对照上次原话、用户说明的反馈与当前条目；这些资料尚不足以自动确定误差原因，也不能用反馈倒写原判断。',
  boundary:'本次复查只在当前页面内使用，不保存原话、出生资料或反馈，不计算命中率与分数。用户反馈和手动标注不自动成为已核事实；同名版本或同名资料不证明原输入、代码和规则已复现。当前依据只说明当前条目支持到哪一步，不代表原预测正确、错误或已经证明有效。'};
}
