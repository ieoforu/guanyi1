import {natalQuestionFields} from './qimenNatal.js';
import {questionCriterionFields} from './qimenQuestionCriteria.js';
import {isQimenGregorianDate as date} from './qimenDeadline.js';
import {parseQimenTimestamp} from './qimenTime.js';
export function readingBinding(c){return {id:c.id,ruleVersion:c.ruleVersion,reportVersion:c.reportVersion,question:c.question,chart:c.chart,rules:c.rules,sources:c.sources,conflicts:c.conflicts,modernReference:c.modernReference};}
export function readingCase(record){const r=record.report;return {id:record.id,ruleVersion:r.profile,reportVersion:r.reportVersion||'未记录',question:{category:r.caseInfo.category,methodCase:r.caseInfo.methodCase||'',questions:r.questions.map(q=>q.question),knownSituation:r.caseInfo.situation||'',deadline:r.caseInfo.deadline,success:r.caseInfo.success,...natalQuestionFields(r.caseInfo),...questionCriterionFields(r)},chart:r.chart,rules:r.rulesSnapshot||[],sources:r.sourcesSnapshot||[],conflicts:r.conflictsSnapshot||[],modernReference:r.modernStudy?.reference||null};}
const outcomes=['达成','部分达成','不达成','不判断'];
const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
export function validateReading(reading,report){
 if(reading?.schema!=='GY-QM-READING-1'||!text(reading.id,100)||!text(reading.reader,100)||!text(reading.method,500)||typeof reading.resultUnknown!=='boolean'||parseQimenTimestamp(reading.writtenAt)===null)throw new Error('独立解读缺少编号、解读人、方法、知情声明或带时区的ISO撰写时间。');
 if(!/^[a-f0-9]{64}$/.test(reading.caseDigest||'')||!Array.isArray(reading.answers)||reading.answers.length!==report.questions.length)throw new Error('独立解读的绑定摘要或逐题数量不完整。');
 const sources=new Set([...(report.rulesSnapshot||[]).map(x=>x.id),...(report.sourcesSnapshot||[]).map(x=>x.id),...(report.modernStudy?.reference.sections||[]).map(x=>x.id)]);
 for(let i=0;i<reading.answers.length;i++){
  const a=reading.answers[i],q=report.questions[i];
  if(a.index!==q.index||a.question!==q.question||!outcomes.includes(a.outcome)||!text(a.reason,5000))throw new Error('独立解读必须按原顺序逐题作答，不能改写问题或遗漏理由。');
  if(!Array.isArray(a.sources)||a.sources.some(s=>!sources.has(s))||(a.outcome!=='不判断'&&!a.sources.length))throw new Error('明确判断须引用原报告已登记的规则或来源编号。');
  if(!a.baseline||!outcomes.includes(a.baseline.outcome)||!text(a.baseline.reason,3000))throw new Error('请逐题记录不使用排盘的现实信息基线及理由。');
  if(!['未判断','给出窗口'].includes(a.timing?.status)||!text(a.timing?.reason,3000))throw new Error('请逐题说明是否判断应期及理由。');
  if(a.timing.status==='给出窗口'&&(!date(a.timing.from)||!date(a.timing.to)||a.timing.to<a.timing.from||a.timing.from<report.chart.input.slice(0,10)))throw new Error('应期窗口日期无效、顺序错误或早于起局日期。');
  if(a.timing.status==='未判断'&&(a.timing.from||a.timing.to))throw new Error('未判断应期时不能同时填写预测日期。');
  if(!['未说明','无','有'].includes(a.actionChange?.status)||typeof a.actionChange?.note!=='string'||a.actionChange.note.length>3000||(a.actionChange.status==='有'&&!a.actionChange.note.trim()))throw new Error('行动改变标记或说明不完整。');
 }
 return true;
}
