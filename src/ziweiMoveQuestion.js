// Observable wording and product stages only, not immigration law,
// eligibility, administrative procedure or a traditional event rule.
export const ZIWEI_MOVE_EVENT={id:'move',label:'迁移安排',test:/搬家|迁居|搬迁|出国|留学|外派|派驻|移民|签证|居留许可|居留证|永久居留|永居|离境|入境|出发|启程|抵达|定居|长期居住|长期居留/,required:'明确是申请递交、许可获批、签证领取、出发抵达、外派安排、实际到岗迁居，还是实际长期居住，并分别写清期限与可观察的标准。',separate:'获批、证件领取、实际出发与实际迁居不互相替代；留学录取与购房入住分别核对，不据本项判断签证资格或审批结果。',criterionExample:'例如：2027年3月实际出发到约定目的地；只有签证获批或出行安排不算。'};
export const ZIWEI_MOVE_DOCUMENT=/签证|入境许可|居留许可|居留证|永久居留|永居/;
const clauses=text=>String(text||'').split(/[，,。；;！？?\n]|并且|而且|以及/).map(s=>s.trim()).filter(Boolean);
const approval='(?:审批通过|审核通过|获批|批准|批复|批下来)';
const receipt='(?:收到|拿到|领取|取得|领到|领证)';
function documentAction(noun,action,other){
 const forward=new RegExp(noun+'(.{0,12}?)'+action,'g'),backward=new RegExp(action+'(.{0,8}?)'+noun,'g'),otherAtStart=new RegExp('^(?:了|那份|这份)?(?:'+other.source+')');
 const own=m=>!other.test(m[1])||/^(?:和|与|及|以及)/.test(m[1])&&!/递交|提交|受理|领取|收到|拿到/.test(m[1]);
 return value=>[...value.matchAll(forward)].some(m=>own(m)&&!otherAtStart.test(value.slice(m.index+m[0].length)))||[...value.matchAll(backward)].some(own);
}
const otherDocuments='房贷|贷款|房产证|不动产证|录取通知|学籍|合伙协议|购房合同';
const visaOther=new RegExp(otherDocuments+'|入境许可|居留许可|居留证|永久居留|永居|移民申请'),entryOther=new RegExp(otherDocuments+'|签证|居留许可|居留证|永久居留|永居|移民申请'),residenceOther=new RegExp(otherDocuments+'|签证|入境许可');
const visaApproval=documentAction('签证',approval,visaOther),entryApproval=documentAction('入境许可',approval,entryOther),residenceApproval=documentAction('(?:居留许可|居留证|永久居留|永居|移民申请)',approval,residenceOther);
const visaReceipt=documentAction('签证',receipt,visaOther),entryReceipt=documentAction('入境许可',receipt,entryOther),residenceReceipt=documentAction('(?:居留许可|居留证)',receipt,residenceOther);
const application=/(?:递交|提交|受理).{0,12}(?:签证|入境许可|居留许可|居留证|永久居留|永居|移民)(?:申请)?|(?:签证|入境许可|居留许可|居留证|永久居留|永居|移民)申请.{0,6}(?:递交|提交|受理)|申请(?:签证|入境许可|居留许可|永久居留|永居|移民)/;
const speculative=/计划|准备|打算|承诺|答应|意向|预计/;
function stageClauses(text){
 return clauses(text).flatMap(s=>{
  // A later, non-migration condition must not change the written migration
  // action into a travel plan. Keep shared document actions and promises
  // intact; their existing scope checks still apply.
  for(const m of s.matchAll(/之后|以后|后/g)){
   const left=s.slice(0,m.index),right=s.slice(m.index+m[0].length);
   if(!right||/^(?:年|月|日|天|续|面|来|者|台|勤|期|端|\d)/.test(right))continue;
   if(!speculative.test(left)&&ZIWEI_MOVE_EVENT.test.test(left)&&!ZIWEI_MOVE_EVENT.test.test(right))return [left,right];
  }
  return [s];
 });
}
const physical={
 departure:['实际出发或离境',/实际出国|正式出国|出发|启程|离境/],
 arrival:['实际入境或抵达',/入境|抵达|实际到达/],
 'assignment-start':['实际外派或派驻到岗',/实际(?:外派|派驻)|正式(?:外派|派驻)|开始(?:外派|派驻)|(?:外派|派驻).{0,6}(?:实际到岗|正式到岗|到岗工作)/],
 'relocation-start':['实际搬家或迁居',/(?:实际|正式|完成|已经|已)(?:长期)?(?:搬家|迁居|搬迁)|(?:搬家|迁居|搬迁)(?:已)?完成/],
 settlement:['实际定居或长期居住',/实际定居|正式定居|开始定居|完成定居|(?:实际|开始|正式)长期(?:居住|居留)/]
};
export function moveStageRows(text,id='move'){
 if(id!=='move')return [];
 const rows=new Map(),add=(key,label)=>rows.set(key,{key,label});
 for(const s of stageClauses(text)){
  const uncertain=speculative.test(s),visa=visaApproval(s),entry=entryApproval(s),residence=residenceApproval(s);
  if(uncertain&&(application.test(s)||ZIWEI_MOVE_DOCUMENT.test(s)))add('permit-plan','申请办理计划与意向');
  if(!uncertain&&application.test(s)&&(!visa&&!entry&&!residence||/递交|提交|受理/.test(s)))add('application','申请递交或受理');
  if(visa&&!uncertain)add('visa-approval','签证获批');
  if(entry&&!uncertain)add('entry-permit-approval','入境许可获批');
  if(residence&&!uncertain)add('residence-approval','居留或移民申请获批');
  const visaDocument=s.replace(/签证(?:申请表|申请材料|受理通知|获批通知|批准通知)(?:书)?/g,'');
  if(!uncertain&&visaReceipt(visaDocument))add('visa-receipt','签证实际领取或收到');
  const entryDocument=s.replace(/入境许可(?:申请表|申请材料|受理通知|获批通知|批准通知)(?:书)?/g,'');
  if(!uncertain&&entryReceipt(entryDocument))add('entry-permit-receipt','入境许可实际领取或收到');
  const residenceDocument=s.replace(/(?:居留许可|居留证|永久居留|永居)(?:申请表|申请材料|受理通知|获批通知|批准通知)(?:书)?/g,'');
  if(!uncertain&&residenceReceipt(residenceDocument))add('residence-receipt','居留证件实际领取或收到');
  if(/(?:外派|派驻|派遣)(?:协议|合同|通知|安排|计划|意向)|(?:安排|承诺|准备|计划|答应|通知).{0,8}(?:外派|派驻)/.test(s))add('assignment-plan','外派确认与安排');
  if(/(?:搬家|搬迁|迁居)(?:合同|协议|安排|计划|意向)|(?:安排|承诺|准备|计划|答应|通知).{0,8}(?:搬家|迁居|搬迁)/.test(s))add('relocation-plan','搬家或迁居安排');
  if(/(?:出行|出国|出发|离境|入境)(?:通知|计划|安排|意向)|(?:安排|承诺|准备|计划|答应|通知).{0,8}(?:出国|出发|离境|入境)/.test(s))add('travel-plan','出行通知与安排');
  const actual=s.replace(/(?:出国|出发|离境|入境|外派|派驻|搬家|迁居|搬迁|定居)(?:通知|计划|安排|意向|协议|合同|签证|许可)/g,'');
  if(!uncertain&&!/通知/.test(actual))for(const [key,[label,test]]of Object.entries(physical))if(test.test(actual))add(key,label);
 }
 return [...rows.values()];
}
export function matchesZiweiMoveEvent(definition,text){
 return clauses(text).some(s=>definition.test.test(s)&&(!/录取|入学|考试|复试|初试|报考/.test(s)||moveStageRows(s).length>0||/签证|居留许可|居留证|永居|永久居留|移民|外派|派驻|搬家|迁居|搬迁/.test(s)));
}
export function moveReportedCompletion(text){return /(?:已经|早已|已)(?:实际|正式)?(?:递交|提交|领取签证|取得签证|出发|启程|离境|入境|抵达|搬迁|定居|派驻)/.test(text);}
