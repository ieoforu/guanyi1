// Observable wording distinctions for the product, not traditional rules.
export const ZIWEI_FAMILY_EVENTS=[
 {id:'family-communication',label:'家庭与亲子沟通',criterionExample:'例如：2027年双方完成一次约定的亲子沟通。',test:/亲子(?:沟通|关系|约定)|家庭(?:沟通|讨论|约定)|(?:父母|孩子|子女|家人).{0,10}(?:沟通|联系|达成共识|达成约定)|(?:沟通|联系).{0,8}(?:父母|孩子|子女|家人)/,required:'明确是恢复联系、完成一次沟通，还是就具体事项达成双方约定，并写清期限。',separate:'恢复联系、完成讨论与达成约定分别确认；单方期待不替代双方明确表达，也不据此认定真实感受。'},
 {id:'family-care',label:'家庭照护安排',criterionExample:'例如：2027年按约定分工开始实际家庭照护。',test:/家庭照护|照护(?:分工|安排|计划|执行|落实|责任)|执行照护|落实照护|持续照护|共同照护|(?:父母|孩子|子女|家人).{0,8}(?:照护|照料)|(?:照护|照料).{0,8}(?:父母|孩子|子女|家人)/,required:'明确照护对象、具体分工、开始执行或约定期间的实际执行条件。',separate:'愿意帮忙、安排分工、开始执行与持续落实分别确认；本项不判断健康、康复、生育或医疗结果。'},
 {id:'family-support',label:'家庭资助与支持',criterionExample:'例如：2027年约定家庭资助款全额实际到账；仅有承诺不算。',test:/家庭(?:资助|支持款|生活费)|父母(?:资助|支持款)|家里资助|家人资助|获得家庭支持/,required:'明确是支持意向、确认资助安排，还是约定款项实际到账；金额、部分或全额及期限分别写清。',separate:'支持意向、约定资助与实际收到分别确认；家庭资助不自动算应收欠款，也不从盘面认定亲属必须出资。'},
];
export const ZIWEI_FAMILY_STAGES={
 'family-communication':[['contact','恢复或开始联系',/恢复联系|重新联系|开始联系|恢复.{0,6}(?:父母|孩子|子女|家人).{0,3}联系/],['discussion','完成沟通或讨论',/亲子沟通|家庭沟通|家庭讨论|完成.{0,6}(?:沟通|讨论)|(?:父母|孩子|子女|家人).{0,6}沟通/],['agreement','达成双方约定',/达成共识|达成约定|家庭约定|亲子约定|双方.{0,6}约定/]],
 'family-care':[['plan','照护分工或计划',/照护分工|照护安排|照护计划/],['start','开始实际照护',/(?:开始|实际|正式)(?:承担)?(?:家庭|共同)?照护(?!分工|安排|计划)|开始.{0,4}(?:家庭|共同)?照护(?!分工|安排|计划)|照护.{0,6}开始|开始照料/],['implementation','约定期间实际执行',/照护执行|照护落实|落实.{0,6}照护|按.{0,6}(?:执行|完成)照护|持续.{0,6}(?:照护|照料)/]],
 'family-support':[['intention','资助意向或承诺',/(?:资助|支持).{0,6}(?:意向|承诺)|(?:意向|承诺).{0,6}(?:资助|支持)/],['agreement','确认资助安排',/资助协议|资助安排|约定资助|确认.{0,5}资助/],['received','资助款项实际收到',/(?:资助|支持款|生活费).{0,10}(?:到账|收到|收齐)|(?:实际)?收到.{0,8}(?:资助|支持款|生活费)/]],
};
export function familyStageRows(text,id){return (ZIWEI_FAMILY_STAGES[id]||[]).filter(([, ,test])=>test.test(text)).map(([key,label])=>({key,label}));}
export function matchesZiweiFamilyEvent(definition,text){
 if(!definition.test.test(text))return false;
 if(definition.id!=='family-communication')return true;
 const other=ZIWEI_FAMILY_EVENTS.filter(e=>e.id!==definition.id);
 return text.split(/[，,。；;！？?\n]/).some(s=>definition.test.test(s)&&(!other.some(e=>e.test.test(s))||/亲子(?:沟通|关系|约定)|家庭(?:沟通|讨论|约定)|(?:与|和)(?:父母|孩子|子女|家人).{0,4}(?:沟通|恢复联系)/.test(s)));
}
export const FAMILY_NON_RECEIVABLE=/家庭资助|父母资助|家里资助|家人资助|家庭支持款|父母支持款|家庭生活费/;
export const FAMILY_OTHER_MIND=/(?:父母|孩子|子女|家人).{0,12}(?:心里|真实想法|真正想法|爱不爱|讨厌我|故意|愿不愿意)|(?:猜|判断|知道).{0,6}(?:父母|孩子|子女|家人).{0,5}想法/;

export function familyReportedCompletion(text){return /(?:已经|早已|已)(?:正式)?(?:开始(?:承担)?(?:家庭|共同)?照护|持续(?:家庭|共同)?照护|达成(?:家庭|亲子)约定|完成(?:家庭|亲子)沟通)/.test(text);}
