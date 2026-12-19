// A derived comparison of recorded values, never an accuracy score. Original
// readings, feedback and their event history remain untouched.
import {auditTimingWindowChronology} from './qimenTimingChronology.js';
import {reviewFirstSealChronology} from './qimenFirstSealChronology.js';
import {parseQimenTimestamp,qimenBeijingDay as day} from './qimenTime.js';
const decided=['达成','部分达成','不达成'];
const outcomeComparison=(prediction,actual)=>prediction==='不判断'?'not-judged':!decided.includes(actual)?'pending':prediction===actual?'recorded-same':'recorded-different';
export {outcomeComparison as compareRecordedOutcome};
export const COMPARISON_LABELS={ 'not-judged':'没有作出判断',pending:'实际结果尚不能对照','recorded-same':'记录值一致，未认定命中','recorded-different':'记录值不同','no-window':'未给出应期窗口','no-event-date':'缺少可核对的实际发生日期','date-inside':'发生日期在所报窗口内，未认定命中','date-outside':'发生日期在所报窗口外'};
export function buildReadingComparison(record){
 const report=record.report,feedback=record.feedback||{},actuals=feedback.questionResults?.answers||[],readings=[],firstSealReview=reviewFirstSealChronology(record);
 for(const reading of record.readings||[]){
  const eventIndex=record.events?.findIndex(e=>e.type==='independent-reading'&&e.payload.reading.id===reading.id)??-1;
  const previousEvents=eventIndex<0?[]:record.events.slice(0,eventIndex);
  const common=[{id:'LOCAL-EVIDENCE',message:'本地摘要不能证明真实提交时间、结果未知或解读人与结果评定人的独立性。'}];
  common.push(...firstSealReview.issues);
  if(report.caseInfo.purpose==='界面测试')common.push({id:'TEST-ONLY',message:'界面测试例，排除于预测效果验证。'});
  else if(report.caseInfo.purpose!=='前瞻观察')common.push({id:'NOT-PROSPECTIVE',message:'原记录未标为前瞻观察，不能追认为前瞻样本。'});
  if(!record.seal||record.seal.legacy)common.push({id:'LEGACY-SEAL',message:'旧版或后来补封存，不能追认原始记录时间与完整性。'});
  if(!reading.resultUnknown)common.push({id:'RESULT-KNOWN',message:'解读人声明已知结果，不作为未知结果预测验证。'});
  const imported=day(reading.importedAt)===null?null:parseQimenTimestamp(reading.importedAt);
  if(eventIndex<0||imported===null)common.push({id:'IMPORT-NOT-BOUND',message:'缺少可对应的独立解读追加事件或有效导入时间。'});
  if(previousEvents.some(e=>['created','legacy-import','feedback'].includes(e.type)&&e.payload.feedback?.actual?.trim()))common.push({id:'FEEDBACK-BEFORE-IMPORT',message:'本地导入前已有整件事项回访，结果遮蔽及知情情况需要另核。'});
  const answers=reading.answers.map((a,i)=>{
   const q=report.questions[i],actual=actuals.find(x=>x.index===q.index&&x.question===q.question),gates=[];
   if(q.reasoning?.scopeIssues?.length)gates.push({id:'RULE-SCOPE-UNVERIFIED',message:'原报告已登记本题具体环节的判断方法尚未核定；独立解读引用了来源编号，仍须核对该来源是否真的支持本题。'});
   if(previousEvents.some(e=>['created','legacy-import','feedback'].includes(e.type)&&e.payload.feedback?.questionResults?.answers?.some(x=>x.index===q.index&&x.question===q.question&&x.outcome!=='未记录')))gates.push({id:'QUESTION-FEEDBACK-BEFORE-IMPORT',message:'导入前本题已有逐题回访，不能把后追加解读当成结果未知的事前预测。'});
   const outcome=actual?.outcome||'未记录',occurred=actual?.occurredOn||'',observed=actual?.observedOn||'';
   const timingChronology=auditTimingWindowChronology(a.timing,{writtenAt:reading.writtenAt,importedAt:reading.importedAt});
   gates.push(...timingChronology.gates);
   if(imported!==null){
    const importedDay=day(reading.importedAt),knownDay=['达成','部分达成'].includes(outcome)?occurred:outcome==='不达成'?observed:'';
    if(knownDay&&knownDay<importedDay)gates.push({id:'EVENT-BEFORE-IMPORT',message:'按当前回访日期，本题事件或最终结果早于本地导入；自报较早撰写时间不能补成事前导入证明。'});
    else if(knownDay&&knownDay===importedDay)gates.push({id:'SAME-DAY-ORDER-UNKNOWN',message:'本题只有日期，事件与导入在同一天，尚不能确定两者先后。'});
   }
   if(outcome==='不达成'&&observed&&observed<=report.caseInfo.deadline)gates.push({id:'EARLY-FAILURE-NEEDS-REVIEW',message:'不达成的核实日期未晚于原期限，是否已提前形成不可逆的终局须另行核实，不能仅因尚未发生计作失败。'});
   const timing=a.timing.status!=='给出窗口'?'no-window':!['达成','部分达成'].includes(outcome)||!occurred?'no-event-date':occurred>=a.timing.from&&occurred<=a.timing.to?'date-inside':'date-outside';
   return {index:q.index,question:q.question,prediction:a.outcome,baseline:a.baseline.outcome,actual:outcome,
    resultComparison:outcomeComparison(a.outcome,outcome),baselineComparison:outcomeComparison(a.baseline.outcome,outcome),
    timingComparison:timing,timingChronology,window:a.timing.status==='给出窗口'?{from:a.timing.from,to:a.timing.to}:null,occurredOn:occurred,observedOn:observed,
    evidence:actual?.evidence||'',actionChange:JSON.parse(JSON.stringify(a.actionChange)),gates,
    feedbackRevisions:(record.events||[]).filter(e=>e.type==='feedback'&&e.payload.feedback?.questionResults?.answers?.some(x=>x.index===q.index&&x.question===q.question&&x.outcome!=='未记录')).length,
    validatedHit:null};
  });
  readings.push({id:reading.id,reader:reading.reader,importedAt:reading.importedAt,gates:common,answers});
 }
 return {version:'GY-QM-READING-COMPARISON-0.4',firstSealReview,readings,accuracy:null,
  boundary:'这里只比较已经保存的逐题记录值。发生日期落在窗口内不代表成败、应期或整题预测命中；不判断不计为错误或正确。基线单独对照，不自动推定排盘优于现实信息。行动改变、结果凭证、独立性与真实时序仍需外部审核，当前不计算准确率。'};
}
