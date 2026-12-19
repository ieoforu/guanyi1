import {digest,canonicalJson,verifyQimenRecord,appendQimenReading} from './qimenAudit.js';
import {validateReading} from './qimenReadingSchema.js';
import {parseQimenTimestamp} from './qimenTime.js';
export {readingBinding,readingCase} from './qimenReadingSchema.js';
import {readingBinding,readingCase} from './qimenReadingSchema.js';
export function emptyIndependentReading(c){return {schema:'GY-QM-READING-1',id:'',caseDigest:c.caseDigest,reader:'',method:'',writtenAt:'',resultUnknown:false,answers:c.question.questions.map((question,i)=>({index:i+1,question,outcome:'不判断',reason:'',sources:[],timing:{status:'未判断',from:'',to:'',reason:''},baseline:{outcome:'不判断',reason:''},actionChange:{status:'未说明',note:''}}))};}
const cleanReading=r=>Object.fromEntries(['schema','id','caseDigest','reader','method','writtenAt','resultUnknown','answers'].map(k=>[k,r[k]]));
export async function prepareIndependentImport(text,records,at=new Date().toISOString()){
 const imported=parseQimenTimestamp(at);if(imported===null)throw new Error('独立解读导入时间无效，请核对带时区的完整时间。');
 if(typeof text!=='string'||text.length>10_000_000)throw new Error('独立解读文件超过10MB。');
 let packet;try{packet=JSON.parse(text);}catch{throw new Error('独立解读文件不是有效JSON。');}
 if(!['GY-QM-MASKED-2','GY-QM-READINGS-1'].includes(packet.schema)||!Array.isArray(packet.cases)||!packet.cases.length||packet.cases.length>500)throw new Error('独立解读版本或记录数量无效。');
 const next=JSON.parse(JSON.stringify(records)),lookup=new Map(next.map((r,i)=>[r.id,i]));let added=0,duplicates=0;
 for(const c of packet.cases){
  if(!lookup.has(c.id))throw new Error('找不到独立解读对应的原档案，整批未导入。');
  const index=lookup.get(c.id),record=next[index],audit=await verifyQimenRecord(record);
  if(audit.status!=='valid')throw new Error('原档案未封存或未通过校验，整批未导入。');
  const expected=await digest(readingBinding(readingCase(record)));
  if(c.caseDigest!==expected||c.independentReading?.caseDigest!==expected||(packet.schema==='GY-QM-MASKED-2'&&await digest(readingBinding(c))!==expected))throw new Error('问题、盘面、版本或绑定摘要与原档案不一致，整批未导入。');
  const reading=cleanReading(c.independentReading);validateReading(reading,record.report);
  const written=parseQimenTimestamp(reading.writtenAt),generated=parseQimenTimestamp(record.report.createdAt);
  if(generated===null||written>imported||written<generated)throw new Error('解读时间早于报告创建、晚于本次导入，或原报告创建时间无效，请核对时间。');
  const previous=(record.readings||[]).find(x=>x.id===reading.id);
  if(previous){if(canonicalJson(cleanReading(previous))!==canonicalJson(reading))throw new Error('同一解读编号内容不同，禁止覆盖，整批未导入。');duplicates++;continue;}
  next[index]=await appendQimenReading(record,reading,at);added++;
 }
 return {records:next,added,duplicates};
}
