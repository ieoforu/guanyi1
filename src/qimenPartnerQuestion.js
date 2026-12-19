// Language/scope checks for the fixed SQ-2011 p.203 day/hour method.
// These checks select an object; they are not divination evidence.
const profitWords='收益|利润|赚(?:到|得到)?钱|赚不赚钱|挣(?:到)?钱|获利|盈利|赔本|亏损|亏钱|赔钱|亏本|回报';
const profit=new RegExp(profitWords);
const benefit=/有利|不利|公平|偏向|双方利益|谁更/;
const counter=new RegExp('(?:对方|合伙人|合伙方|他方|另一方|伙伴|(?<!其)(?:他们|她们|他|她))(?:(?!我|本人|自己|我们)[^，,；;。！？?\n]){0,16}(?:'+profitWords+')');
const both=new RegExp('(?:双方|两方|各方|大家|我们俩|我们两个|我们两人|我俩|各自|谁)(?:(?!我方|本人|自己|让我|给我|我能|我会|我获|我赚|我挣)[^，,；;。！？?\n]){0,16}(?:'+profitWords+')');
const mixed=new RegExp('(?:(?:我方|我们|我|本人|自己)(?:和|与|跟)(?:他|她|对方|合伙人|合伙方)|(?:他|她|对方|合伙人|合伙方)(?:和|与|跟)(?:我方|我们|我|本人|自己))[^，,；;。！？?\n]{0,16}(?:'+profitWords+')');
export function partnerTargetLabel(scope){
 const labels={'PARTNER-TARGET-UNKNOWN':'尚未明确的具体目标','PARTNER-CAPITAL':'本金回收或保本','PARTNER-DISTRIBUTION':'利润分配与实际取得','PARTNER-STAGE':'合同、履约或款项支付','PARTNER-INTENT':'人物意图或行为','PARTNER-ACTION':'成因、选择或行动方法','PARTNER-FORMATION':'合作能否成立','PARTNER-LOSS':'是否实际亏损','PARTNER-AMOUNT':'收益数额或比例'};
 if(scope.subject==='partner')return '合伙方的实际收益';
 if(scope.subject==='both')return '双方或整个项目的实际收益';
 const issue=scope.issues.find(i=>labels[i.id]);if(issue)return labels[issue.id];
 return scope.focus==='profit'?'我方的经营收益':scope.focus==='benefit'?'双方利害关系':'合伙利害与我方收益的综合观察';
}
export function analysePartnerQuestion(question){
 const text=question.trim(),issues=[];
 const add=(id,detail,plain)=>issues.push({id,detail,plain});
 const hasProfit=profit.test(text),hasBenefit=benefit.test(text);
 // A contextual mention ("和他合作，我能赚钱吗") is not the subject of
 // the profit predicate. Keep explicit plural markers such as "都" intact.
 const subjectText=text.replace(/(?:和|与|跟|同)(?:这位|那位|这个|那个|我的)?(?:他|她|对方|合伙人|合伙方|伙伴)(?:合伙|合作|合资|一起经营|一起合作|一起合伙|一起做生意)(?!都|各自|均|分别)/g,'');
 const subject=hasProfit&&(/总利润|整体利润|整体收益|项目总利润|项目总收益/.test(text)||both.test(subjectText)||mixed.test(subjectText))?'both':hasProfit&&counter.test(subjectText)?'partner':hasProfit?'self':'not-profit';
 if(/签约|签订|合同|履约|验收|交付|回款|到账|收款|打款|付款|拿到分红|收到分红/.test(text))add('PARTNER-STAGE','本题涉及合同、履约或款项支付，不能由合伙利害或收益关系代答。','双方合作是否有利，与签合同、完成交付、通过验收或收到款项，是不同的问题。当前还没有核定你所问环节的完整判断方法。');
 if(/多少钱|多少|金额|收益率|回报率|利润率|几成|百分|[一二三四五六七八九十两]+成|[零〇一二三四五六七八九十百千万亿两]+(?:元|块|倍)|\d+\s*(?:元|万|%|成)/.test(text))add('PARTNER-AMOUNT','本题询问数额或收益比例，当前未建立金额或比例算法。','当前只核对合伙关系和部分收益条件，还没有可靠的利润金额或收益比例算法，不能从这些线索算出能赚多少钱。');
 if(subject==='both')add('PARTNER-BOTH-PROFIT','本题问双方、各自或谁能获利，不能把我方收益条件作为两方实际利润。','目前核对的是你方的部分收益条件，尚不能分别判断双方实际利润，也不能代答整个项目的净利润。');
 else if(subject==='partner')add('PARTNER-OTHER-PROFIT','本题问对方收益；本方法当前登记的收益对象为我方，不能更换对象代答。','当前收益条件核对的是你方，还不能独立判断合伙方实际获利或亏损，不能把你方收益线索转给对方作答案。');
 if(/回本|保本|本金|收回投入|收回投资|收回成本|收回本钱|返还出资|返还投资|稳赚不赔/.test(text))add('PARTNER-CAPITAL','本金回收、保本承诺与经营收益不同，当前未建立独立判式。','回本是收回投入，盈利是收入超过成本，两者不能混为一谈。当前收益线索不能保证保本，也不能判断本金何时收回。');
 if(/分红|分成|分钱|分配|分到|分得|应得份额|落袋|到手|怎么分|如何分|怎样分/.test(text))add('PARTNER-DISTRIBUTION','利润分配、分红份额或实际取得不同于经营是否有收益。','经营是否有收益，与利润怎样分配、你实际分到多少钱，是不同的问题。当前不能用经营收益线索确认分红或约定已被履行。');
 if(/骗|欺诈|诚信|诚实|可信|信任|人品|动机|意图|真心|诚心|想法|打算|会不会跑|是否会跑|卷款|跑路/.test(text))add('PARTNER-INTENT','合伙关系不证明人物真实意图、诚信或行为事实。','当前合伙关系和收益线索不能确认对方的真实意图、诚信或是否会欺骗你，不能把符号关系说成已经查明的人物事实。');
 const general=/合伙|合资|合作|经营|生意|项目/.test(text)&&/如何|怎么样|怎样|好不好|顺不顺|顺利|前景|走势/.test(text);
 if(/为什么|为何|怎么办|怎么做|怎么处理|如何处理|如何选择|如何经营|怎样经营|该不该|要不要|策略|方案|建议|选择哪|选谁/.test(text))add('PARTNER-ACTION','本题询问成因或行动选择，利害与收益条文不能充当原因或策略判式。','你问的是原因、选择或做法。当前只核对合伙利害与收益条件，不能从这些条件确定真实原因或替你选人、选方案。');
 if(/能成|成不成|谈成|谈妥|达成合作|达成合伙|促成合作|促成合伙/.test(text))add('PARTNER-FORMATION','能否形成合作与合作利害、经营收益不同，不能由后两项代答。','能否谈成这次合作，与合作后是否有利、是否赚钱，是不同的问题。当前还没有完成合作成立这一环节的独立判断。');
 if(/亏损|亏钱|赔本|赔钱|亏本/.test(text))add('PARTNER-LOSS','是否实际亏损或正反两种结果的判定未建立，收益支持与限制不等于实际亏损。','当前收益支持或阻力不能直接确认是否实际亏损；没有盈利支持也不等于一定亏钱。本题的亏损判断还需要独立核定。');
 const time=/何时|什么时候|多久|几号|哪天|时间|日期|应期/.test(text);
 if(!issues.length&&!hasProfit&&!hasBenefit&&!general&&!time)add('PARTNER-TARGET-UNKNOWN','本题目标尚未对应当前合伙利害或我方经营收益，不能默认套入两项分析。','目前还没能把你问的具体目标对应到已核定的合伙判断方法。请明确是问哪一方是否有利，还是你方的经营收益；当前不会自动把原题改成另一个问题。');
 return {version:'GY-QM-PARTNER-QUESTION-0.2',focus:hasProfit&&!hasBenefit?'profit':hasBenefit&&!hasProfit?'benefit':'both',subject,issues};
}

// The criterion must not silently change the event. Keep an unspecified
// research note distinct from an explicit real-world success requirement.
export function analysePartnerCriterion(question,success){
 const q=analysePartnerQuestion(question),s=analysePartnerQuestion(success);
 const unsupported=s.issues.filter(i=>i.id!=='PARTNER-TARGET-UNKNOWN');
 if(unsupported.length)return {source:'success-criterion',kind:'unsupported-target',questionFocus:q.focus,criterionFocus:s.focus,
  details:unsupported.map(i=>i.detail),plain:'本题成功标准涉及当前尚未核定的目标。'+unsupported.map(i=>i.plain).join(' ')};
 const concrete=/实际|最终|获得|取得|收入超过成本|收入大于成本|净利润|对我方有利|对我有利/.test(success);
 if(!q.issues.length&&concrete&&['benefit','profit'].includes(q.focus)&&['benefit','profit'].includes(s.focus)&&q.focus!==s.focus)
  return {source:'success-criterion',kind:'focus-mismatch',questionFocus:q.focus,criterionFocus:s.focus,
   details:['原题与成功标准分别涉及双方利害关系与实际经营收益，两者不是同一目标。'],
   plain:'双方利害关系与实际经营收益是不同目标。原题与本题成功标准没有对应同一层次，不能用“对我方有利”代答利润，也不能反过来代答。'};
 return null;
}
