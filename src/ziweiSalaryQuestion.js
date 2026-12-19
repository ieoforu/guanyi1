// Observable wording categories only; not payroll entitlement or prediction rules.
import {ziweiCashClaimWording} from './ziweiCashCompletion.js';
const noun='(?:基本工资|固定工资|绩效工资|工资|薪资|薪酬|薪水|月薪|年薪|底薪|奖金|年终奖|绩效奖)';
const salaryNoun=new RegExp(noun);
const after=new RegExp(noun+'([^，,。；;！？?\\n]{0,24}?)(到账|入账|收到|拿到|领到|实收|收齐|收回|追回|讨回|支付|发放|补发|结清|拖欠|欠发)','g');
const before=new RegExp('(?:收到|拿到|领到|领取|实收|收齐|收回|追回|讨回|支付|发放|补发|结清|支付|拖欠|发|领)([^，,。；;！？?\\n]{0,16}?)'+noun,'g');
const otherFunds=/客户款|客户货款|客户欠款|货款|工程款|项目款|应收款|借款|债款|出资款|退股款|退伙款|资助款|房贷|贷款|按揭|分红|红利/;
const otherFundAtStart=new RegExp('^(?:了|那笔|这笔)?(?:'+otherFunds.source+')');
const adjustment=new RegExp('加薪|涨薪|调薪|'+noun+'[^，,。；;！？?\\n]{0,10}(?:增加|提高|上涨|调整|调高|降低|减少|下调)|(?:增加|提高|调整|调高|降低|下调)[^，,。；;！？?\\n]{0,6}'+noun);
const clauses=text=>String(text||'').split(/[，,。；;！？?\n]|并且|而且|然后|另外|同时|且/).map(s=>s.trim()).filter(Boolean);
export const ZIWEI_SALARY_EVENTS=[
 {id:'raise',label:'薪酬变化',test:new RegExp('薪资|薪酬|奖金|'+adjustment.source),required:'明确固定工资、奖金标准或金额的变化是否已正式生效。',separate:'薪酬调整、发放通知与实际领取分开；客户回款另行核对。',criterionExample:'例如：2027年固定月薪标准正式提高并有明确确认；实际领取另行定义。'},
 {id:'salary-payment',label:'薪酬发放与领取',test:/工资|薪资|薪酬|薪水|月薪|年薪|底薪|奖金|年终奖|绩效奖|发薪|讨薪/,required:'先明确工资、奖金或补发薪酬的来源、收付对象、约定款项及期限，再定义实际到账、部分或足额收到。',separate:'薪酬调整、发放承诺或通知、实际支付与实际到账分别核对；不把薪酬到账当作客户回款。',criterionExample:'例如：2027年3月31日前约定工资足额实际到账；仅收到发放承诺或通知不算。'}
];
export function isZiweiSalaryPayment(text){
 return clauses(text).some(s=>{
  if(/发薪/.test(s))return true;
  if(/讨薪/.test(s)&&/到账|入账|实收|实际收到|拿到|领到|结清|收回|追回|讨回/.test(s))return true;
  if(!salaryNoun.test(s))return false;
  // Keep the action attached to its named funds rather than borrowing a
  // neighbouring customer payment's verb from the same sentence.
  return [...s.matchAll(after)].some(m=>{
   const shared=/^(?:和|与|及|以及)/.test(m[1])&&!/调整|增加|提高|上涨|减少|降低/.test(m[1]);
   return (!otherFunds.test(m[1])||shared)&&!(['收到','拿到','领到'].includes(m[2])&&otherFundAtStart.test(s.slice(m.index+m[0].length)));
  })||
   [...s.matchAll(before)].some(m=>!otherFunds.test(m[1]));
 });
}
export function matchesZiweiSalaryEvent(definition,text){
 if(definition.id==='salary-payment')return isZiweiSalaryPayment(text);
 if(definition.id!=='raise')return false;
 return clauses(text).some(s=>definition.test.test(s)&&(!isZiweiSalaryPayment(s)||adjustment.test(s)));
}
export function ziweiSalaryStageRows(text,id){
 if(id!=='salary-payment')return [];
 const rows=new Map();
 for(const value of clauses(text)){
  const claim=ziweiCashClaimWording(value,id),notice=claim.promise||/通知/.test(value),withoutNotice=value.replace(/到账通知|入账通知|发放通知|发薪通知|发放承诺|发放安排/g,'');
  const received=claim.cash&&(/到账|入账|实收|收齐|收回|追回|讨回|结清|实际(?:收到|拿到|领到|领取)/.test(withoutNotice)||!notice&&/收到|拿到|领到|领取/.test(value));
  const paid=!notice&&!received&&/支付|发放|补发|发工资|发奖金|发薪/.test(value);
  if(notice)rows.set('notice',{key:'notice',label:'发放通知或承诺'});
  if(paid)rows.set('paid',{key:'paid',label:'薪酬实际支付或发放'});
  if(received)rows.set('received',{key:'received',label:'薪酬实际到账或收到'});
 }
 return [...rows.values()];
}
export function hasZiweiSalaryContext(text){return salaryNoun.test(String(text||''))||/讨薪/.test(String(text||''));}
export function salaryReportedCompletion(text){
 return hasZiweiSalaryContext(text)&&/(?:已经|早已|已)(?:正式|实际)?(?:补发|结清|发放|领到|领取|实收)/.test(text);
}
