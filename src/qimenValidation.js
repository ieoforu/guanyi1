import {verifyQimenRecord,canonicalJson,digest} from './qimenAudit.js';
import {readingBinding,emptyIndependentReading} from './qimenIndependent.js';
import {natalQuestionFields} from './qimenNatal.js';
import {questionCriterionFields} from './qimenQuestionCriteria.js';

export async function prepareQimenImport(text,existing=[]){
 if(typeof text!=='string'||text.length>30_000_000)throw new Error('档案超过30MB，请分批导入。');
 let archive;try{archive=JSON.parse(text);}catch{throw new Error('文件不是有效的JSON档案。');}
 if(![1,2,3].includes(archive.schema)||!Array.isArray(archive.records)||archive.records.length>3000)throw new Error('档案版本或记录数量不受支持。');
 const incoming=[],ids=new Map(existing.map(r=>[r.id,canonicalJson(r)]));let duplicates=0,legacy=0;
 for(const r of archive.records){
  if(typeof r?.id!=='string'||!r.id||!r.report?.chart?.cells||!r.report?.caseInfo||!Array.isArray(r.report?.questions)||!r.report.questions.length||!r.report.chart.input||!r.report.profile)throw new Error('记录结构不完整，未导入任何记录。');
  for(let n=1;n<=9;n++)if(!r.report.chart.cells[n])throw new Error('九宫数据不完整，未导入任何记录。');
  const audit=await verifyQimenRecord(r);if(audit.status==='invalid')throw new Error('有记录未通过摘要或历史校验，未导入任何记录。');
  const serialized=canonicalJson(r),previous=ids.get(r.id);
  if(previous){if(previous!==serialized)throw new Error('同一记录编号存在不同内容，未覆盖原记录。');duplicates++;continue;}
  if(audit.status==='legacy')legacy++;
  ids.set(r.id,serialized);incoming.push(r);
 }
 return {records:[...incoming,...existing],added:incoming.length,duplicates,legacy};
}

export function reviewReadiness(record){
 const purpose=record.report.caseInfo.purpose||'未标注用途';
 const isTest=purpose==='界面测试',prospective=purpose==='前瞻观察';
 const predictionCount=(record.report.questions||[]).filter(q=>q.status==='已封存预测'||q.status==='待验证预测'&&q.ruleAssessment?.issued&&q.ruleAssessment.forecast?.registeredAsPrediction).length;
 return {purpose,isTest,prospective,predictionCount,independentCount:record.readings?.length||0,feedbackRecorded:Boolean(record.feedback?.actual?.trim()),
  state:isTest?'测试例，不纳入验证':!prospective?'非前瞻标注，不纳入前瞻验证':!predictionCount?'没有封存预测，不能计命中':'有待验证预测，事前记录与实际结果仍须独立核验',
  caveat:'用途由记录人声明；本地摘要不证明真实时间、结果未知或独立盲法。'};
}

export async function buildResultMaskedPacket(records){
 const cases=[];let excludedTests=0;
 // Solid records may be proxies. Snapshot plain JSON before async verification;
 // structuredClone cannot clone proxies and edits must not race the export.
 const snapshot=JSON.parse(JSON.stringify(records));
 for(const record of snapshot){
  const audit=await verifyQimenRecord(record);if(audit.status==='invalid')throw new Error('有记录未通过校验，停止导出研读包。');
  const readiness=reviewReadiness(record);if(readiness.isTest){excludedTests++;continue;}
  const r=record.report;
  cases.push({id:record.id,purpose:readiness.purpose,readiness:readiness.prospective?'前瞻用途由记录人声明，真实时序和结果未知仍须独立核实。':'非前瞻用途或用途未核，不能追认为前瞻盲测。',createdAt:r.createdAt,ruleVersion:r.profile,reportVersion:r.reportVersion||'未记录',
   audit:audit.status,question:{category:r.caseInfo.category,methodCase:r.caseInfo.methodCase||'',questions:r.questions.map(q=>q.question),knownSituation:r.caseInfo.situation||'',deadline:r.caseInfo.deadline,success:r.caseInfo.success,...natalQuestionFields(r.caseInfo),...questionCriterionFields(r)},
   chart:structuredClone(r.chart),rules:structuredClone(r.rulesSnapshot||[]),sources:structuredClone(r.sourcesSnapshot||[]),conflicts:structuredClone(r.conflictsSnapshot||[]),witnessSources:structuredClone(r.witnessSourcesSnapshot||[]),
   modernReference:structuredClone(r.modernStudy?.reference||null),
   independentReading:{conclusions:[],conditions:[],timing:null,reader:'',writtenAt:null}});
 }
 for(const c of cases){c.caseDigest=await digest(readingBinding(c));c.independentReading=emptyIndependentReading(c);}
 return {schema:'GY-QM-MASKED-2',exportedAt:new Date().toISOString(),purpose:'结果遮蔽研读包',
  boundary:'未附回访结果、原报告结论或事件链。回顾例与未标注例不得充作前瞻盲测；已知背景可能含线索，须由独立组织者审核。该导出本身不构成预测验证。',excludedTests,cases};
}
