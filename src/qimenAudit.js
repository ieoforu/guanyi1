// Local consistency seals. They are not a trusted timestamp or a signature.
import {validateReading,readingCase,readingBinding} from './qimenReadingSchema.js';
import {validateQuestionResults} from './qimenQuestionResults.js';
import {validateSavedQuestionCriteria} from './qimenQuestionCriteria.js';
import {parseQimenTimestamp} from './qimenTime.js';
const copy=value=>JSON.parse(JSON.stringify(value));
export function canonicalJson(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(v=>canonicalJson(v===undefined?null:v)).join(',')+']';
 return '{'+Object.keys(value).filter(k=>value[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonicalJson(value[k])).join(',')+'}';
}
export async function digest(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJson(value)));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');}
const reportPayload=r=>({recordId:r.id,parentId:r.parentId||null,report:r.report});
async function event(seq,type,at,payload,previousHash){const body={seq,type,at,payload,previousHash};return {...body,hash:await digest(body)};}
export async function sealQimenRecord(record,{legacy=false,at=new Date().toISOString()}={}){
 if(parseQimenTimestamp(at)===null)throw new Error('封存时间无效，请使用带时区的完整时间。');
 if(!record?.id||!record.report?.chart||!record.report.profile)throw new Error('档案缺少编号、版本或原始盘面。');
 if(record.readings?.length)throw new Error('已有独立解读不能重新建立初始封存，请保留追加历史。');
 validateSavedQuestionCriteria(record.report);
 const result=copy(record);const reportDigest=await digest(reportPayload(result));
 result.seal={algorithm:'SHA-256',format:'canonical-json-1',reportDigest,sealedAt:at,legacy};
 result.events=[await event(0,legacy?'legacy-import':'created',at,{reportDigest,feedback:result.feedback||null},null)];
 return result;
}
export async function verifyQimenRecord(record){
 if(!record?.seal)return {status:'legacy',reason:'旧版未封存；不能追认历史完整性。'};
 if(record.seal.algorithm!=='SHA-256'||record.seal.format!=='canonical-json-1')return {status:'invalid',reason:'未知的档案校验格式。'};
 try{validateSavedQuestionCriteria(record.report);}catch{return {status:'invalid',reason:'逐题成功标准与原问题或保存标准不对应。'};}
 if(await digest(reportPayload(record))!==record.seal.reportDigest)return {status:'invalid',reason:'原始问题、盘面、版本或关联记录发生变化。'};
 if(!Array.isArray(record.events)||!record.events.length)return {status:'invalid',reason:'缺少封存事件。'};
 let prev=null,feedback=null;const readings=[],readingIds=new Set();
 for(let i=0;i<record.events.length;i++){
  const e=record.events[i];if(!e||typeof e!=='object'||!e.payload||parseQimenTimestamp(e.at)===null)return {status:'invalid',reason:`第${i+1}条事件格式或时间无效。`};const {hash,...body}=e;
  if(e.seq!==i||e.previousHash!==prev||await digest(body)!==hash)return {status:'invalid',reason:`第${i+1}条事件顺序或摘要不一致。`};
  if(i===0){if(!['created','legacy-import'].includes(e.type)||e.payload?.reportDigest!==record.seal.reportDigest||e.at!==record.seal.sealedAt||(e.type==='legacy-import')!==Boolean(record.seal.legacy))return {status:'invalid',reason:'封存事件、时间、旧版身份与报告不一致。'};feedback=e.payload.feedback;}
  else if(e.type==='feedback'){feedback={...e.payload.feedback,updatedAt:e.at};}
  else if(e.type==='independent-reading'){
   try{validateReading(e.payload.reading,record.report);}catch{return {status:'invalid',reason:'独立解读结构或原问题对应关系无效。'};}
   if(e.payload.reading.caseDigest!==await digest(readingBinding(readingCase(record))))return {status:'invalid',reason:'独立解读的问题、盘面及版本摘要不对应。'};
   if(e.payload.reportDigest!==record.seal.reportDigest||readingIds.has(e.payload.reading.id)||parseQimenTimestamp(record.report.createdAt)===null||parseQimenTimestamp(e.payload.reading.writtenAt)>parseQimenTimestamp(e.at)||parseQimenTimestamp(e.payload.reading.writtenAt)<parseQimenTimestamp(record.report.createdAt))return {status:'invalid',reason:'独立解读的报告绑定、编号或时间无效。'};
   readingIds.add(e.payload.reading.id);readings.push({...e.payload.reading,importedAt:e.at,afterFeedback:Boolean(feedback?.actual?.trim())});
  }
  else return {status:'invalid',reason:'遇到未知的追加事件。'};
  if(i===0||e.type==='feedback')try{validateQuestionResults(feedback?.questionResults,record.report,e.at);}catch{return {status:'invalid',reason:'逐题回访与原问题、日期或说明不对应。'};}
  prev=hash;
 }
 if(canonicalJson(feedback)!==canonicalJson(record.feedback||null))return {status:'invalid',reason:'当前回访内容与追加历史不一致。'};
 if(canonicalJson(readings)!==canonicalJson(record.readings||[]))return {status:'invalid',reason:'独立解读与追加历史不一致。'};
 return {status:'valid',reason:record.seal.legacy?'旧版以当前时间封存，之后的追加历史一致；此前完整性未认证。':'原始报告与追加历史摘要一致。',events:record.events.length,legacy:record.seal.legacy};
}
export async function appendQimenReading(record,reading,at=new Date().toISOString()){
 const base=copy(record),clean=copy(reading);validateReading(clean,base.report);
 const imported=parseQimenTimestamp(at),created=parseQimenTimestamp(base.report.createdAt),written=parseQimenTimestamp(clean.writtenAt);
 if(imported===null||created===null||written>imported||written<created)throw new Error('解读时间与报告创建或导入时间不一致。');
 const audit=await verifyQimenRecord(base);if(audit.status!=='valid')throw new Error('请先核验并封存原始报告，旧版未封存记录不能直接追加独立解读。');
 if(clean.caseDigest!==await digest(readingBinding(readingCase(base))))throw new Error('独立解读绑定摘要与原档案不一致。');
 if((base.readings||[]).some(r=>r.id===clean.id))throw new Error('该解读编号已经存在，不能覆盖或重复追加。');
 const next=await event(base.events.length,'independent-reading',at,{reportDigest:base.seal.reportDigest,reading:clean},base.events.at(-1).hash);
 base.events.push(next);base.readings=[...(base.readings||[]),{...clean,importedAt:at,afterFeedback:Boolean(base.feedback?.actual?.trim())}];return base;
}
export async function appendQimenFeedback(record,feedback,at=new Date().toISOString()){
 if(parseQimenTimestamp(at)===null)throw new Error('回访时间无效，请使用带时区的完整时间。');
 const clean=copy(feedback);delete clean.updatedAt;
 validateQuestionResults(clean.questionResults,record.report,at);
 const audit=await verifyQimenRecord(record);if(audit.status==='invalid')throw new Error(audit.reason);
 const base=audit.status==='legacy'?await sealQimenRecord(record,{legacy:true,at}):copy(record);
 if(!['未到期','按期全部达成','部分达成','未达成','无法核实'].includes(clean.result)||!['未核实','期限内','超过期限','尚未发生'].includes(clean.timing)||!clean.actual?.trim())throw new Error('请补全有效的事项结果、时间结果与实际反馈。');
 if(clean.actual.length>10000)throw new Error('回访内容过长，请精简后再保存。');
 const next=await event(base.events.length,'feedback',at,{feedback:clean},base.events.at(-1).hash);base.events.push(next);base.feedback={...clean,updatedAt:at};return base;
}
