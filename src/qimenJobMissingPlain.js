// Explain saved conditions, without evaluating a second set of rules.
export function jobMissingPlain(compounds=[]){
 const out=[];
 for(const c of compounds.filter(c=>!c.sharedWith&&['self','natal'].includes(c.roleId))){
  const prefix=c.roleId==='natal'?'出生年观察方式：':'本人主要观察方式：';
  for(const p of c.parts||[]){
   if(p.met===true)continue;
   const unknown={identity:'盘面身份与本题所用规则的对应尚未核定。',vigor:'主要与辅助状态怎样合成尚未核定，不能把这项待核当成你个人能力不足。',pattern:'目前没有可直接采用的完整组合；可能是未匹配，也可能是身份或例外尚未核清，不能因此判断失败。'};
   const unmet={vigor:'当前采用的状态支持条件未满足；这只影响这一条支持路径，不等于你会落选。',door:'本条顺利路径要求的一项门类条件没有对应；其他求职路径仍须另查。',spirit:'本条顺利路径要求的辅助符号条件没有对应，不能解释为现实中无人帮助。',relation:'工作单位与本人之间没有对应到本条要求的支持关系；不能据此推断招聘方会拒绝你。'};
   const text=p.met===null?unknown[p.id]:p.met===false?unmet[p.id]:null;
   if(text)out.push(prefix+(p.met===null?'方法尚待核定：':'本路径条件未满足：')+text);
  }
 }
 return out;
}
