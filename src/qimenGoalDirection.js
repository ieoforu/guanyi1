// Target polarity is separate from the chart's favourable/adverse direction.
const job='得到|取得|获得|拿到|求得|录用';
const debt='收回|追回|讨回|回收|要回|拿回|偿还|归还|还款|到账|(?:收|追|讨|要|拿)得回';
const neutral=s=>s.replace(/会不会/g,'是否会').replace(/能不能/g,'能否').replace(/可不可以/g,'可否');
export function hasOppositeOutcomeGoal(text,methodCase,{question=false}={}){
 const words=methodCase==='civil-job-self'?job:methodCase==='debt-collection'?debt:null;
 if(!words)return false;
 const parts=neutral(text||'').split(/[，,；;。\n]/).filter(Boolean),asked=parts.filter(s=>/能否|是否|可否|[吗么？?]/.test(s));
 const clauses=question&&asked.length?asked:parts;
 const negative=new RegExp('(?:没有|没能|未能|不能|无法|难以|无需|无须|不用|不必|不需要|避免|不被|未被|未获|不|未|没)[^，,；;。！？?\n]{0,7}(?:'+words+')');
 return clauses.some(s=>negative.test(s)||/(?:收不回|追不回|讨不回|要不回|拿不回|拿不到|得不到|追回不了)/.test(s));
}
