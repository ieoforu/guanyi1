// These fragments describe the user's criterion, never an observed event.
const cue=/考虑|打算|计划(?!部|委员会|生育)|准备(?!金)|筹备(?!组|处|委员会)|研究(?!所|院|中心|组)|讨论(?!会|组)/g;
const negative=/(?:尚未|还未|还没有|并未|没有|没能|不曾|未能)/;
const nounAction=/收到|拿到|领取|确认|制定|签署|达成/;
const planAdverb=/(?:按照|依照|依据|根据|按(?!揭)|据(?!说))[^，,。；;！？?\n]*?计划(?:书)?/g;
const timeOnly=/^(?:(?:共同期限|统一期限|所有事件的期限|两件事的期限)[：:]?)?[\d零一二三四五六七八九十百〇年月日号至到起止前后之以开始结束截止期限内底初中旬上下半季度春节国庆元旦\s—–~～:：-]+$/;

function ziweiCriterionPredicatePieces(text,belongs,isOtherRequested=()=>false){
 const result=[],target=s=>belongs(s)||isOtherRequested(s);
 function add(piece){
  // Keep connectors with the following fragment to preserve relations.
  for(const m of piece.matchAll(/之后|以后|后|并且|而且|然后|但是|不过|然而|符合|满足|同时|还有|但|且|并|和|与/g)){
   if([...piece.matchAll(planAdverb)].some(a=>m.index>=a.index&&m.index<a.index+a[0].length))continue;
   const left=piece.slice(0,m.index),right=piece.slice(m.index+m[0].length);
   if(!left.trim()||!right.trim())continue;
   if(/后$/.test(m[0])&&/^(?:年|月|日|天|续|面|来|者|台|勤|期|端|\d)/.test(right))continue;
   if(!target(left)&&!target(right))continue;
   if(['和','与'].includes(m[0])&&!target(right))continue;
   // Bare 并 can continue one predicate (通过复试并获得合格成绩).
   // Split a new target, marked action, or separately qualified condition.
   if(m[0]==='并'&&!target(right)&&!/^(?:实际|正式|已|完成|收到|签署|领取|达成|尚未|还未|还没有|并未|没有|未能|有|无|不)/.test(right)&&![...right.matchAll(cue)].length)continue;
   add(left);add(piece.slice(m.index));return;
  }
  if(piece.trim())result.push(piece.trim());
 }
 for(const piece of String(text||'').split(/[，,；;。\n]/))add(piece);
 return result;
}
export function ziweiPlanMetricAllowed(eventId,stageKey){return ['plan','notice'].includes(stageKey)||eventId==='family-support'&&stageKey==='agreement';}
export function reviewZiweiCriterionIntent(criterion,{belongs=()=>true,isOtherRequested=()=>false,allowPlanMetric=false,targetLabel='所问目标'}={}){
 // Neutralization is only for ownership of another asked target. It never
 // supplies completion or changes the stage binder's actual-stage decision.
 const other=s=>isOtherRequested(s)||isOtherRequested(s.replace(cue,''));
 const pieces=ziweiCriterionPredicatePieces(criterion,belongs,other),targetFragments=[],pendingFragments=[],nonActualFragments=[];
 let owner=false;
 const nonActual=piece=>{
  // An adverbial plan does not make the following action a plan document.
  const text=piece.normalize('NFKC').replace(planAdverb,'');
  if(negative.test(text))return true;
  for(const m of text.matchAll(cue)){
   if(allowPlanMetric&&nounAction.test(text.slice(0,m.index)))continue;
   return true;
  }
  // An approved proposal is still the object of approval, even when its
  // title includes an action such as opening a business.
  return !allowPlanMetric&&/(?:方案|意向)(?:书|表|通知|协议|安排|报告|文件)?(?:已|将|已经|完成|确认|制定|批准|通过|执行|签署|为准|算|计为|作为|$)/.test(text);
 };
 for(const piece of pieces){
  if(belongs(piece)){
   owner=true;
   if(nonActual(piece)){nonActualFragments.push(piece);if(targetFragments.length)pendingFragments.push(piece);}
   else targetFragments.push(piece);
  }else if(other(piece))owner=false;
  else if(owner&&!timeOnly.test(piece))pendingFragments.push(piece);
 }
 if(!nonActualFragments.length&&!pendingFragments.length)return null;
 const criterionScope={source:'positive-criterion',targetLabel,targetFragments,pendingFragments,nonActualFragments,boundary:'这里只整理本条正向标准的文字片段，不证明事件已发生，也不替代文献前提或完成标准的其他核对。'};
 if(targetFragments.length&&pendingFragments.length)return {status:'additional-condition-unclassified',reason:'发生标准已列出所问目标的动作文字，但另有附加条件，其对象、时点与完成关系尚待明确；请分别说明，不能略去附加条件或自动视为已经对应。',criterionScope};
 if(targetFragments.length)return null;
 if(!nonActualFragments.length)return null;
 return {status:'result-mismatch',reason:'发生标准中与本目标对应的文字仍属于考虑、计划、准备或未完成状态，不能替代所问阶段的实际完成条件；请分别写明可观察的结果。',criterionScope};
}
