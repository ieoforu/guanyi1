// Product wording and observable stages, not traditional prediction rules.
export const ZIWEI_BUSINESS_EVENTS=[
 {id:'business-start',label:'经营启动',test:/创业|开业|开张|开店|开公司|成立公司|注册公司|公司注册|工商注册|营业执照/,required:'明确是注册成立、领取营业执照，还是实际开始经营，并写清期限。',separate:'创业意向、完成注册、取得执照与实际营业分别确认。'},
 {id:'partnership',label:'合伙建立与出资',test:/合伙|合夥|共同经营|共同开业|合伙出资|实缴出资|实际(?:缴付|缴纳|支付)出资|出资(?:款)?.{0,8}(?:到账|到位)/,required:'明确是签署合伙协议、实际缴付约定出资，还是开始共同经营。',separate:'合伙意向、签约、出资到账与共同经营不能替代；退出另看。'},
 {id:'business-performance',label:'经营收入与盈亏',test:/营收|营业收入|营业额|销售额|营业流水|经营流水|净利|毛利|利润|盈利|赢利|亏损|盈亏平衡|收支平衡|保本|分红|红利/,required:'明确收入、毛利润、净利润、盈亏平衡或分红的口径、期间与完成标准。',separate:'营业收入、利润与现金到账分别确认；账面利润不等于分红或款项到账。'},
 {id:'business-exit',label:'经营退出与结算',test:/退股|退伙|撤资|退出(?:合伙|经营|公司|项目)|合伙.{0,6}(?:退出|结束|终止)|关闭(?:店铺|门店|公司)|公司清算|合伙清算|(?:退股|退伙|撤资|清算|结算)款|收回出资/,required:'明确是达成退出协议、完成约定退出、清算结算，还是实际收回款项。',separate:'谈妥退出、退出手续、结算与款项到账分别确认，部分到账不替代全额到账。'},
];
export const ZIWEI_BUSINESS_STAGES={
 'business-start':[['registration','注册成立',/注册公司|公司注册|工商注册|注册成立|成立公司/],['licence','营业执照领取',/营业执照|领取执照|拿到执照/],['opening','实际开始经营',/开业|开张|开店|实际营业|开始营业|正式营业|开始经营/]],
 partnership:[['agreement','合伙协议签署',/合伙协议|合夥協議|共同经营协议|合伙.{0,6}签约/],['capital','出资实际缴付',/实缴(?:出资)?|实际(?:缴付|缴纳|支付)出资|出资(?:款)?.{0,8}(?:到账|到位|缴付|缴纳)/],['operation','开始共同经营',/(?:开始|实际|正式)共同经营|共同开业|共同营业/]],
 'business-performance':[['revenue','经营收入',/营收|营业收入|营业额|销售额|营业流水|经营流水/],['gross-profit','毛利润',/毛利(?:润)?/],['net-profit','净利润',/净利(?:润)?|税后利润/],['break-even','盈亏平衡',/盈亏平衡|收支平衡|不亏损|不亏本|保本/],['distribution','利润分配',/分红|红利|利润分配/]],
 'business-exit':[['agreement','退出协议',/退出协议|退股协议|退伙协议|协商退出|谈妥退出/],['completion','约定退出完成',/完成(?:退股|退伙|退出)(?!协议|款|清算|结算)|正式(?:退股|退伙|退出)(?!协议|款|清算|结算)|(?:退股|退伙|退出合伙)(?!协议|款|清算|结算)/],['settlement','清算与结算',/清算|结算/],['funds-returned','退出款项实际到账',/(?:退股|退伙|撤资|退出|清算|结算)(?:款|资金|本金).{0,10}(?:到账|收到|收回)|(?:实际)?收回出资|(?:出资|入股)(?:款|本金).{0,8}(?:退回|收回)/]],
};
const exitOnly=ZIWEI_BUSINESS_EVENTS.find(x=>x.id==='business-exit').test;
const establishment=/签署合伙协议|签订合伙协议|合伙协议.{0,8}签|实缴出资|开始共同经营|共同开业/;
export function matchesZiweiBusinessEvent(definition,text){
 if(!definition.test.test(text))return false;
 if(definition.id!=='partnership')return true;
 // An exit from an existing partnership does not itself establish a new one.
 return text.split(/[，,。；;！？?\n]/).some(s=>definition.test.test(s)&&(!exitOnly.test(s)||establishment.test(s)));
}
export function businessStageRows(text,id){
 const rows=(ZIWEI_BUSINESS_STAGES[id]||[]).filter(([, ,test])=>test.test(text)).map(([key,label])=>({key,label}));
 if(id==='business-performance'&&/盈利|赢利|利润/.test(text)&&!rows.some(x=>['gross-profit','net-profit','distribution'].includes(x.key)))rows.push({key:'profit-unspecified',label:'盈利（口径未细分）'});
 if(id==='partnership'&&/出资/.test(text)&&!rows.some(x=>x.key==='capital'))rows.push({key:'capital-unspecified',label:'出资（环节未细分）'});
 return rows;
}
export function businessReportedCompletion(text){
 return /(?:已经|早已|已)(?:正式)?(?:开业|开张|创业|开店|注册公司|成立公司|实缴|退股|退伙|撤资|盈利|亏损|产生营收|实现营收|实现盈利|达到盈亏平衡)/.test(text);
}
export const BUSINESS_NON_RECEIVABLE=/实缴|出资|增资|注册资本|股本金|入股款|退股款|退伙款|撤资款|股权转让款|清算款|结算款|利润|红利|分红/;
