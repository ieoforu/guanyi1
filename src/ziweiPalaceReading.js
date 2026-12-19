// Editorial summaries of traditional concepts. These are not validated personal
// traits or event rules. Keep this layer separate from the calculated chart.
import {ZIWEI_SUPPORT_SYMBOLS} from './data/ziweiSupport.js';
const webIdentity={checkedOn:'2026-12-15',siteLabel:'v2.7.1',identity:'动态网页；核对日的站点版本标示不证明正文版本已固定，也不证明与本盘排盘引擎的规则一致。'};
export const ZIWEI_READING_SOURCE={...webIdentity,title:'紫微研习社 · 十四主星',url:'https://docs.iztro.com/learn/major-star',scope:'主星基础象意；不作为组合、流年或现实预测的已验证依据。'};
const supportSource={...webIdentity,title:'紫微研习社 · 十四辅星',url:'https://docs.iztro.com/learn/minor-star',scope:'辅星基础象意；不作为组合或现实判断的规则。'};
const starHeading=(name,kind)=>kind==='support'&&['天马','禄存'].includes(name)?name:name.endsWith('星')?name:name+'星';
const themes={
  命宫:{title:'你如何面对世界',intro:'命宫是全盘的起点，传统上用来讨论一个人如何表达自己、做选择，以及面对外界的基本方式。它需要和事业、财务、外部环境一起看。',questions:['做决定时，我更看重什么？','我的习惯，在不同环境里会怎样改变？']},
  兄弟:{title:'并肩同行的人',intro:'兄弟宫以手足及同辈的相处为主题，关注彼此的支持、距离与分工。不能把这里的一颗星直接套在某位兄弟姐妹身上。',questions:['同辈之间，哪些支持是实际存在的？','遇到分歧时，我们如何商量分工？']},
  夫妻:{title:'靠近与相处的方式',intro:'夫妻宫讨论亲密关系与相处结构。比起给另一半贴性格标签，更值得看的是沟通、承诺和双方对关系的期待。',questions:['我期待怎样的陪伴与承诺？','有分歧时，双方的需要能否说清楚？']},
  子女:{title:'陪伴下一代成长',intro:'子女宫以亲子及后辈关系为主题，关注陪伴方式、期待与边界。它不能代替生育检查，也不能单凭星曜断定子女数量。',questions:['我的期待是否给对方留下成长空间？','支持与替对方做决定，界线在哪里？']},
  财帛:{title:'收入与使用资源',intro:'财帛宫讨论取得收入和使用资源的方式。收入、积蓄与房产是不同层次，需要结合事业和田宅宫理解，不能由一颗财星推出具体金额。',questions:['目前收入来自哪些可持续的渠道？','现金流与长期储备之间，如何安排？']},
  疾厄:{title:'留意身心的需要',intro:'疾厄宫在传统分类中对应身心与照护。这里先解释盘面位置与象意，不从星曜推断疾病、寿命或治疗方案。',questions:['最近的作息与压力是否需要调整？','身体有不适时，是否已经获得专业评估？']},
  迁移:{title:'走向更大的世界',intro:'迁移宫观察离开熟悉环境后的适应、对外互动与发展空间。它与命宫相对，一起讨论自己和外部环境的关系。',questions:['换一个环境，哪些优势更容易发挥？','搬迁或外派需要哪些现实条件？']},
  交友:{title:'合作中的距离与信任',intro:'交友宫讨论朋友、合作伙伴及人际网络。信任需要由具体互动来建立，不能从这宫的星曜认定某个人可靠或不可靠。',questions:['合作双方的职责是否明确？','支持与付出，是否形成了平衡？']},
  官禄:{title:'把能力放在合适的位置',intro:'官禄宫以事业、职责和工作方式为主题。理解它时，要同时看个人取向、收入结构及外部机会；不能只凭宫内一颗星指定职业。',questions:['什么工作能用上我已经具备的能力？','我更需要稳定的职责，还是拓展的空间？']},
  田宅:{title:'安放生活的空间',intro:'田宅宫涉及居住环境、家庭空间与长期积累。传统象意不能替代房屋产权、预算、合同和实际居住条件的核实。',questions:['什么样的空间能让我安定下来？','居住计划与长期负担是否匹配？']},
  福德:{title:'让内心安定下来',intro:'福德宫讨论内在体验、精神生活与休息方式。外在成绩和内心感受并不总是一致，这一宫需要与自己的实际体验对照。',questions:['哪些事情能让我真正恢复精力？','我追求的生活，与内心需要是否一致？']},
  父母:{title:'来自长辈的连接与支持',intro:'父母宫以长辈、照顾与支持关系为主题。它可以作为理解互动的线索，不能据此断定家人的经历、动机或健康。',questions:['我接收到了哪些实际支持？','关心、期待与个人边界，如何表达？']},
};
// Brief, independently worded labels, with attribution in the expanded reading.
const symbols={紫微:['统筹 · 责任','统筹与主导'],天机:['思考 · 变化','思考与应变'],太阳:['表达 · 付出','表达与照应'],武曲:['执行 · 资源','执行与资源管理'],天同:['温和 · 安适','温和与安适'],廉贞:['原则 · 约束','原则与自我约束'],天府:['储备 · 稳定','储备与稳定'],太阴:['细致 · 内敛','细致与内在体验'],贪狼:['兴趣 · 交往','兴趣与交往'],巨门:['沟通 · 辨析','沟通与辨析'],天相:['协调 · 支持','协调与支持'],天梁:['照护 · 原则','照护与原则'],七杀:['决断 · 开拓','决断与开拓'],破军:['更新 · 突破','更新与突破']};
const explanations={
  紫微:'可以把它理解为“统筹者”：把分散的事情放到一起，关注整体安排与责任。它的作用需要配合资源和支持来理解。',
  天机:'可以把它理解为“想办法的人”：比较路径、调整方案、应对变化。思考如何落到行动，是理解这个象意的一个角度。',
  太阳:'可以把它理解为“向外发光”：表达观点、承担责任、给出支持。付出与自己的承受范围，要放在一起考虑。',
  武曲:'可以把它理解为“把事做成”：关注执行、资源和实际结果。讨论财务象意时，也要分清收入与积蓄。',
  天同:'可以把它理解为“安顿与缓和”：追求舒适、照顾感受、减少冲突。安适和主动改变，是两种需要协调的需求。',
  廉贞:'可以把它理解为“原则与界线”：重视规则、约束与自身立场。理解这个象意时，要观察规则如何影响相处与选择。',
  天府:'可以把它理解为“管理储备”：保存已有资源，让事情稳定运转。星名中的“府”是意象，并不直接表示拥有多少财富。',
  太阴:'可以把它理解为“细处的感受”：关注内在体验、细节与积累。它提供的是一种观察角度，不是对性别或能力的判断。',
  贪狼:'可以把它理解为“探索与体验”：兴趣、交往、对新事物的吸引。它的名字不等于贪心，更不能直接判断感情忠诚。',
  巨门:'可以把它理解为“把话说清楚”：沟通、分析、提出疑问。需要看分歧如何表达，而不是见到巨门就认定会有争吵。',
  天相:'可以把它理解为“协调者”：在规则与人之间寻找配合，支持事情推进。关注职责和沟通，比直接贴好坏标签更有帮助。',
  天梁:'可以把它理解为“照应与守护”：关心他人，也重视原则与经验。照顾别人与尊重对方自主，需要同时考虑。',
  七杀:'可以把它理解为“作出决断”：面对变化时划定方向、承担行动。星名中的“杀”不是现实危险的诊断。',
  破军:'可以把它理解为“重新组织”：改变旧安排，为新方案腾出空间。更新也涉及成本，不能只把它解释成破坏。',
};
export function readZiweiPalace(chart,branchIndex,review={}){
  if(!chart?.palaces||!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11)throw new Error('请先选择有效的命盘宫位。');
  const palace=chart.palaces.find(p=>p.branchIndex===branchIndex);
  if(!palace)throw new Error('所选宫位不在当前命盘内。');
  const theme=themes[palace.name];if(!theme)throw new Error('尚未定义该宫位的说明。');
  const opposite=chart.palaces.find(p=>p.branchIndex===(branchIndex+6)%12);
  const related=[4,8,6].map(offset=>chart.palaces.find(p=>p.branchIndex===(branchIndex+offset)%12));
  const names=palace.majorStars.map(s=>s.name);
  const facts=`${palace.name}位于${palace.ganzhi}，${names.length?'十四主星中有'+names.join('、')+'落在这里':'这里没有十四主星落入'}。${review?.bodyFlagStatus!=='held'&&palace.isBody?'身宫也在这一宫。':''}`;
  const origin={name:palace.name,branch:palace.branch,branchIndex:palace.branchIndex,ganzhi:palace.ganzhi||''};
  const noteBasis=(star,kind,listed)=>({kind,basisStatus:listed?'listed':'unregistered',origin:{...origin},brightness:typeof star.brightness==='string'?star.brightness:'',mutagen:['禄','权','科','忌'].includes(star.mutagen)?star.mutagen:'',source:listed?{...(kind==='main'?ZIWEI_READING_SOURCE:supportSource),locator:starHeading(star.name,kind)+(kind==='main'?'特性':'')+'条目'}:null});
  const starNotes=palace.majorStars.map(star=>{const listed=Object.hasOwn(explanations,star.name);return {name:star.name,tag:listed?symbols[star.name][0]:'',text:listed?explanations[star.name]:'暂无已登记的基础说明。',...noteBasis(star,'main',listed)};});
  const supportAvailable=Array.isArray(palace.supportStars);
  const supportNotes=(palace.supportStars||[]).map(star=>{const listed=Object.hasOwn(ZIWEI_SUPPORT_SYMBOLS,star.name);return {name:star.name,tag:listed?ZIWEI_SUPPORT_SYMBOLS[star.name].tag:'',text:listed?ZIWEI_SUPPORT_SYMBOLS[star.name].text:'暂无已登记的基础说明。',ruleId:star.ruleId,branch:star.branch,...noteBasis(star,'support',listed)};});
  const supportFact=supportAvailable?(supportNotes.length?'同宫辅星为'+supportNotes.map(s=>s.name).join('、')+'。':'这十四颗辅星没有落入本宫；其他杂曜仍待补齐。'):null;
  return {palace,theme,facts,starNotes,supportAvailable,supportNotes,supportFact,supportSource:supportAvailable?supportSource:null,related,opposite,source:ZIWEI_READING_SOURCE,
    readingAngle:names.length?starNotes.some(s=>s.basisStatus!=='listed')?'部分主星名称的基础说明尚未登记，先核对本命清单，不能用缺少的解释补齐本宫阅读。':`先从${names.map(name=>'“'+symbols[name][1]+'”').join('与')}这${names.length===1?'个':'些'}基础象意，理解${palace.name}的主题。它们是传统符号的阅读线索，是否符合实际，要回到自己的生活经验。`:'本宫没有十四主星，阅读时先看对宫，再连同另外两座关联宫一起理解。',
    combinationNote:names.length>1?'同宫主星要一起理解，不能把两段单星说明相加，就当作你的性格或人生结论。':names.length?'单星象意提供一个切入点；宫位之间的联系与同宫辅星，仍会改变解释。':'没有十四主星的宫位通常称为空宫；不等于没有其他星曜，也不代表这个生活领域不存在或一定不好。',
    scope:supportAvailable?'本页提供十四主星、十四辅星的盘面事实与基础象意。其余杂曜、庙旺、四化及运限未齐，暂不生成完整吉凶、事件或年份判断。':'本页提供已算出的盘面事实与主星基础象意。辅杂曜、四化及运限未齐，暂不生成完整吉凶、事件或年份判断。'};
}

