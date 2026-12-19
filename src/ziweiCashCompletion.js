// Finite wording checks for observable cash criteria, not entitlement,
// accounting, actual completion or a traditional event rule.
const full='足额|全额|全部|收齐|结清|付清|缴清',partial='一部分|部分|首笔|第一笔';
const amount=new RegExp('(?:'+full+'|'+partial+')','g');
const fullAmount=new RegExp('^(?:'+full+')$');
const notRequired=/(?:不要求|不需要|无需|不用|不必|不求|并非|不是|不以|不只(?:是)?|不仅(?:是)?)(?:一定|必须|实际)?$/;
export function ziweiCashAmountWording(text){
 const value=String(text||'').normalize('NFKC'),cues=[...value.matchAll(amount)].filter(m=>!notRequired.test(value.slice(0,m.index)));
 const hasFull=cues.some(m=>fullAmount.test(m[0])),hasPartial=cues.some(m=>!fullAmount.test(m[0]));
 const alternative=hasFull&&hasPartial&&cues.some((m,i)=>cues.slice(i+1).some(n=>fullAmount.test(m[0])!==fullAmount.test(n[0])&&/或|还是/.test(value.slice(m.index+m[0].length,n.index))));
 return {full:hasFull,partial:hasPartial,alternative};
}
export function ziweiCashClaimWording(text,eventId){
 const salary=eventId==='salary-payment',clauses=String(text||'').split(/[，,。；;！？?\n]|并且|而且|以及|并(?=实际)|且(?=实际)/).map(s=>s.trim()).filter(Boolean);
 const cash=salary?/到账|入账|收到|拿到|领到|领取|实收|收齐|结清|收回|追回|讨回/:/回款|到账|收回|收齐|实缴|缴付|缴纳|支付出资|付清|缴清|结清/;
 const promise=/承诺|答应|口头意向|还款协议|出资意向|约定还款(?!金额|款项)|发放通知|发薪通知|到账通知|入账通知|发放安排/;
 // A cash verb inside a promise/notice does not itself define actual receipt.
 // An independently stated cash clause may still define the real completion.
 const cashClauses=clauses.filter(s=>cash.test(s)&&!promise.test(s));
 return {cash:cashClauses.length>0,cashText:cashClauses.join('，'),promise:clauses.some(s=>promise.test(s))};
}
