import {FAMILY_NON_RECEIVABLE,ZIWEI_FAMILY_EVENTS,matchesZiweiFamilyEvent} from './ziweiFamilyQuestion.js';
import {ZIWEI_BUSINESS_EVENTS,matchesZiweiBusinessEvent,BUSINESS_NON_RECEIVABLE} from './ziweiBusinessQuestion.js';
import {studyEnrolmentContext,EXPLICIT_WORK_ENTRY,matchesZiweiStudyEvent} from './ziweiStudyQuestion.js';
import {matchesZiweiSalaryEvent,hasZiweiSalaryContext} from './ziweiSalaryQuestion.js';
import {matchesZiweiMoveEvent,ZIWEI_MOVE_DOCUMENT} from './ziweiMoveQuestion.js';
const housingLoan=/房贷|购房贷款|住房贷款|房屋贷款|住房按揭|按揭买房/;
const explicitRepayment=/回款|欠款|收回.*钱|讨债|(?:货款|工程款|项目款|应收款|客户款).{0,12}到账|(?:收到|收回|收齐|实收).{0,8}(?:客户款|客户货款|客户欠款|货款|工程款|项目款|应收款)/;
const propertyCertificate=/房产证|不动产证|房屋所有权证|(?<!知识)产权证|营业执照|经营许可证/;
const explicitMarriage=/结婚|登记婚姻|婚姻登记|婚礼|订婚/;
export function matchesZiweiQuestionEvent(definition,text){
 const value=String(text||'');
 if(!definition.test.test(value))return false;
 if(['raise','salary-payment'].includes(definition.id))return matchesZiweiSalaryEvent(definition,value);
 if(ZIWEI_FAMILY_EVENTS.some(x=>x.id===definition.id))return matchesZiweiFamilyEvent(definition,value);
 if(ZIWEI_BUSINESS_EVENTS.some(x=>x.id===definition.id))return matchesZiweiBusinessEvent(definition,value);
 if(definition.id==='exam')return matchesZiweiStudyEvent(definition,value);
 if(definition.id==='move')return matchesZiweiMoveEvent(definition,value);
 if(definition.id==='onboard')return value.split(/[，,。；;！？?\n]/).some(clause=>definition.test.test(clause)&&(EXPLICIT_WORK_ENTRY.test(clause)||!studyEnrolmentContext(clause)&&!studyEnrolmentContext(value)));
 if(definition.id==='marry')return value.split(/[，,。；;！？?\n]/).some(clause=>definition.test.test(clause)&&(explicitMarriage.test(clause)||!propertyCertificate.test(clause)&&!ZIWEI_MOVE_DOCUMENT.test(clause)));
 if(definition.id!=='payment')return true;
 // "Arrival" alone may describe a mortgage disbursement. Preserve an
 // independently stated receivable, including a compound question.
 return value.split(/[，,。；;！？?\n]/).some(clause=>{
  if(!definition.test.test(clause))return false;
  if(hasZiweiSalaryContext(clause)&&!/货款|工程款|项目款|应收款|客户款|客户欠款|借款|债款|(?:另有|另外|以及|和|与)(?:一笔|另一笔|那笔)?欠款/.test(clause))return false;
  return explicitRepayment.test(clause)||(!housingLoan.test(clause)&&!BUSINESS_NON_RECEIVABLE.test(clause)&&!FAMILY_NON_RECEIVABLE.test(clause));
 });
}
