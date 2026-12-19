import {reviewProspectiveChronology} from './qimenProspectiveChronology.js';
// Derived from saved fields, never from today's clock. A local seal is not
// a trusted timestamp, even when its metadata and event hash agree.
export function reviewFirstSealChronology(record){
 const report=record.report||{},common={chartInput:report.chart?.input,deadline:report.caseInfo?.deadline};
 const generated=reviewProspectiveChronology({...common,createdAt:report.createdAt});
 const sealed=reviewProspectiveChronology({...common,createdAt:record.seal?.sealedAt});
 const first=record.events?.[0],issues=[];
 const sealKnown=sealed.generatedBeijingDay!==null,generationKnown=generated.generatedBeijingDay!==null;
 const elapsedMs=sealKnown&&generationKnown?Date.parse(record.seal.sealedAt)-Date.parse(report.createdAt):null;
 const eventBound=!!first&&['created','legacy-import'].includes(first.type)&&first.at===record.seal?.sealedAt&&first.payload?.reportDigest===record.seal?.reportDigest;
 if(!sealKnown)issues.push({id:'FIRST-SEAL-TIME-UNKNOWN',message:'缺少有效的首次封存时点，不能用生成时间或今天补齐保存先后。'});
 if(!generationKnown)issues.push({id:'FIRST-SEAL-GENERATION-UNKNOWN',message:'缺少有效的原报告生成时点，不能核对首次封存与生成的先后。'});
 if(!eventBound)issues.push({id:'FIRST-SEAL-EVENT-NOT-BOUND',message:'首次封存元数据未对应到首条创建事件，不能据此认定原始保存时点。'});
 if(record.seal?.legacy)issues.push({id:'FIRST-SEAL-LEGACY',message:'这是后来补封存的旧版记录，不能追认原始记录的时间与完整性。'});
 if(elapsedMs!==null&&elapsedMs<0)issues.push({id:'FIRST-SEAL-BEFORE-GENERATION',message:'首次封存时点早于所报生成时点，时间顺序需要核查；摘要一致不能解除这一矛盾。'});
 if(sealed.deadlineRelation==='ended')issues.push({id:'FIRST-SEAL-AFTER-DEADLINE',message:'首次封存时原判断期限已经结束；较早的报告生成时间不能替代封存时点证明事前保存。'});
 if(['future-minute','future-second'].includes(sealed.chartRelation))issues.push({id:'FIRST-SEAL-BEFORE-CHART',message:'首次封存时起局时刻尚在未来，不能据该封存认定问测已经发生。'});
 if(sealed.issues.some(g=>g.id==='PROSPECTIVE-DEADLINE-INVALID'||g.id==='PROSPECTIVE-CHART-TIME-UNKNOWN'))issues.push({id:'FIRST-SEAL-DATE-SCOPE-UNKNOWN',message:'原期限或起局时间无效，首次封存与问测、期限的对应仍无法核定。'});
 return {version:'GY-QM-FIRST-SEAL-CHRONOLOGY-0.1',generatedAt:generated.createdAt,sealedAt:sealed.createdAt,
  sealedBeijingDay:sealed.generatedBeijingDay,deadlineRelationAtSeal:sealed.deadlineRelation,chartRelationAtSeal:sealed.chartRelation,
  elapsedMs,eventBound,issues,localTimeGatePassed:issues.length===0,
  boundary:'只核保存字段与首事件的本地对应。未触发提示也不证明真实事前、结果未知、可信时间戳或独立现实结果；不改写原报告、原判定或封存。'};
}
