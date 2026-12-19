// Only explicit wording differences are checked. No amount, entitlement,
// accounting result or real-world completion is inferred from text.
import {ziweiCashAmountWording,ziweiCashClaimWording} from './ziweiCashCompletion.js';
export function reviewZiweiOutcomeCriterion(eventId,question,positiveCriterion){
 if(!['payment','salary-payment','business-exit','partnership','family-support'].includes(eventId))return null;
 const requested=ziweiCashClaimWording(question,eventId),defined=ziweiCashClaimWording(positiveCriterion,eventId);
 if(!requested.cash)return null;
 const {full,partial:part,alternative}=ziweiCashAmountWording(requested.cashText),{full:definedFull,partial:definedPart,alternative:definedAlternative}=ziweiCashAmountWording(defined.cashText);
 if(alternative||definedAlternative)return {status:'result-unspecified',reason:'部分、首笔与足额完成仍以备选结果并列，请明确本次核对哪一种完成条件，或分开定义。'};
 if(full&&definedPart&&!definedFull)return {status:'result-mismatch',reason:'问题要求全部款项完成，标准目前只写了部分或首笔款项；请分别定义，不能互相替代。'};
 if(part&&!full&&definedFull&&!definedPart)return {status:'result-mismatch',reason:'问题所问的是部分或首笔款项，标准写成全部款项完成；请确认本次究竟核对哪一种结果。'};
 if(defined.promise&&!defined.cash)return {status:'result-mismatch',reason:'问题涉及实际资金完成，标准目前只明确了承诺、意向或协议；其中写到到账或缴付，仍不等于独立定义实际完成条件。请补充实际到账、缴付或收回的条件。'};
 if(defined.cash&&(full||part)&&!definedFull&&!definedPart)return {status:'result-unspecified',reason:full?'问题要求足额或全部款项完成，标准只写了收付动作，尚未说明是否足额；请明确金额范围与完成条件。':'问题要求部分或首笔款项，标准只写了收付动作，尚未说明是否为该部分或首笔；请明确金额范围与完成条件。'};
 return null;
}
