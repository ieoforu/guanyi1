import {pairedReading,palaceCheck,transformationQuestions} from './ziweiReadingLens.js';
import {readZiweiPalace} from './ziweiPalaceReading.js';

// Contemporary examples of the registered traditional symbols. Each example
// remains a reading aid and is only shown for the actual position on this chart.
const modern = {
  紫微:['建立秩序、整合资源、承担定案','定优先级、分工作量，最后有人拍板'],
  天机:['找资料、拆问题、及时调整','先列几个方案，再按成本和时间选一条路'],
  太阳:['站到台前、说明方向、带动团队','公开讲方案、带新人，或主动把难题接下来'],
  武曲:['算账、执行、检验结果','拿预算、清单和验收标准推进一件事'],
  天同:['缓和气氛、照顾体验、建立日常节奏','让紧张的讨论缓下来，给彼此一个可接受的安排'],
  廉贞:['明确规则、守住边界、管理承诺','在合作开始前把权限、责任和退出条件写清楚'],
  天府:['盘点存量、保留余量、稳定供给','把预算分成日用、应急与长期储备几部分'],
  太阴:['体会细节、安静整理、长期积累','默默核对遗漏，或有规律地留出储备与独处时间'],
  贪狼:['发掘兴趣、经营人际、扩展资源入口','在社群、活动或跨领域交流里接触新的机会'],
  巨门:['追问原因、辨析信息、解决沟通差异','把模糊要求变成具体问题，逐条核对双方理解'],
  天相:['协调各方、检查流程、维持公平','先把各方能做的事对齐，再拟出大家能执行的方案'],
  天梁:['照应他人、把关风险、传递经验','遇到难题先查前例，再提醒别人容易遗漏的风险'],
  七杀:['快速定方向、独立承担、处理难局','在突发任务里判断轻重，明确谁做什么、何时交付'],
  破军:['拆解旧结构、重做流程、接受变动成本','先试行一套新办法，再用反馈决定保留或调整'],
};
const palaceWork = {
  命宫:'看你在没有外部指令时怎样作选择。',
  兄弟:'看手足、同辈间怎样分工、互相帮助和保留各自的空间。',
  夫妻:'看亲密关系里谁提议、谁定案，怎样照顾感受与分担生活。',
  子女:'看与晚辈、学生或自己长期培育的作品相处时，怎样给空间与反馈。',
  财帛:'看如何把能力换成收入，以及收入、支出和储备怎样组织。',
  疾厄:'把象意落在自我照护、压力节奏和恢复习惯上。',
  迁移:'看换环境、见客户或接触陌生团队时，怎样适应并发挥长处。',
  交友:'看社群与合作网络中，如何建立分工、利益边界和信任。',
  官禄:'看工作任务、决策权限和交付标准。',
  田宅:'看如何安排居住、共同空间与长期积累。',
  福德:'看安静下来后真正重视的东西，以及什么能恢复精力。',
  父母:'看与长辈、导师或制度支持互动时，怎样接受经验与表达边界。',
};
export const ZIWEI_BRIGHTNESS_PLAIN = {
  庙:'传统上视为表达条件较充分。',
  旺:'传统上强调这颗星的特性。',
  得:'有可以发挥的条件，遇到合适情境时较容易用上。',
  利:'有些情境较顺手，发挥范围要结合宫位以及其他星曜。',
  平:'表现较中性，尤其要看同宫与三方的配合。',
  不:'此位置的表现较受限制，需要合适的条件才易发挥。',
  陷:'星性的表达较易遇到阻力或不稳，宜看如何调节和补足条件。',
};
const transformations = {
  禄:'资源和投入。新增的资源从哪里来，最后能留下多少？',
  权:'主导与责任。承担结果的人是否也有决定权？',
  科:'表达与认可。有没有独立于自我评价的书面反馈或作品记录？',
  忌:'反复与牵挂。找出反复投入的环节，区分必要复核和无效返工。',
};
const friction = {
  擎羊:'发生分歧时，直接推进省下了多少时间，又增加了多少协调成本？',
  陀罗:'把等待和返工分开，哪一步真正影响进度？',
  火星:'临时决定前留出缓冲，比较前后两次决定的代价。',
  铃星:'回想一次突然中断的沟通，之前有哪些顾虑没有说出口？',
  地空:'先用手头资源做一次小规模试验，检查设想能否落地。',
  地劫:'核对预算外支出，区分一次性损耗与持续性成本。',
};
export function ziweiTransformationReading(star,kind,palaceName){
  return transformations[kind]?star+'化'+kind+'在'+palaceName+'，关注'+transformations[kind]:'';
}

export function buildZiweiPalaceLifeReading(reading) {
  if (!reading) return null;
  const {palace, starNotes, supportNotes} = reading;
  const location = palaceWork[palace.name];
  const annotate = note => ({
    ...note,
    example: starNotes.length===1&&modern[note.name]?'例如'+modern[note.name][1]+'。':'',
    brightnessReading: ZIWEI_BRIGHTNESS_PLAIN[note.brightness] || '',
    transformationReading: ziweiTransformationReading(note.name,note.mutagen,palace.name),
    frictionReading: friction[note.name] || '',
  });
  const stars = starNotes.map(annotate);
  const supports = supportNotes.map(annotate);
  return {location, stars, supports,check:palaceCheck(palace.name),pair:pairedReading(stars),
    changes:[...stars,...supports].filter(star=>star.transformationReading),
    friction:[...stars,...supports].filter(star=>star.frictionReading)};
}

const lifeAreas = [
  ['性格与习惯','命宫',['福德','迁移']],
  ['自身优势与事业','官禄',['命宫','迁移']],
  ['收入、储备与财务压力','财帛',['田宅','官禄','福德']],
  ['伴侣与亲密关系','夫妻',['福德','官禄']],
  ['外部机会与合作','迁移',['交友','命宫']],
  ['居住与家庭积累','田宅',['父母','财帛']],
  ['精神生活与恢复方式','福德',['命宫','疾厄']],
];
function palaceSummary(palace) {
  const stars = palace.majorStars.map(s=>s.name+(s.brightness?'·'+s.brightness:''));
  const changes = [...palace.majorStars,...palace.supportStars].filter(s=>transformations[s.mutagen])
    .map(s=>s.name+'化'+s.mutagen);
  return `${palace.name}（${palace.ganzhi}）${stars.join('、')||'无十四主星'}${changes.length?'，'+changes.join('、'):''}`;
}

export function buildZiweiLifeReading(chart) {
  if (!chart?.palaces?.length) return [];
  const byName = new Map(chart.palaces.map(palace=>[palace.name,palace]));
  return lifeAreas.flatMap(([title,name,context]) => {
    const palace = byName.get(name);
    if (!palace) return [];
    const reading = readZiweiPalace(chart,palace.branchIndex);
    const details = buildZiweiPalaceLifeReading(reading);
    const hasMain = details.stars.length > 0;
    const anchors = hasMain ? details.stars : (reading.opposite?.majorStars || []);
    const angles = anchors.flatMap(star=>modern[star.name]?.[0] || []);
    const origin = hasMain ? `本宫${anchors.map(star=>star.name).join('、')}` :
      `本宫无十四主星。对宫${reading.opposite?.name||''}${anchors.map(star=>star.name).join('、')||'也无十四主星'}，单列为参照`;
    const example = hasMain ? details.pair||details.stars[0]?.example :
      (angles.length ? `可先从对宫的${angles.join('及')}理解外部配合，再回看本宫已有的辅星和四化。` : '');
    const related = [...new Set([...reading.related.filter(Boolean),...context.map(key=>byName.get(key)).filter(Boolean)])];
    const tensions = details.friction.map(s=>`${s.name}同宫。${s.frictionReading}`);
    return [{title,name,isBody:palace.isBody,check:details.check,branchIndex:palace.branchIndex,headline:palaceSummary(palace),intro:
      `${details.location}${origin}${hasMain&&angles.length?'，象意可从'+angles.join('及')+'切入':''}。`,
    example,changes:details.changes.map(star=>star.transformationReading),tensions,
    related:related.map(p=>{
      const delta=(p.branchIndex-palace.branchIndex+12)%12;
      const role=delta===6?'对宫':[4,8].includes(delta)?'三合':'主题关联';
      return role+' · '+palaceSummary(p)+' · '+palaceCheck(p.name).subject;
    }),
    limit:name==='财帛'?'盘面可比较收入、积累和压力的象意。实际财富等级还要核收入、资产和负债。':
      name==='夫妻'?'这组宫位描述相处方式与关系需求。实际婚姻状态、伴侣身份和婚期需要现实资料。':''}];
  });
}

// The two trines and the opposite are physical relationships. A separate
// topic link (e.g. income to housing) is never relabelled as a trine.
export function describeReadingPalace(chart,palace){
  const stars=palace.majorStars;
  const {subject}=palaceCheck(palace.name);
  const opposite=chart.palaces.find(p=>p.branchIndex===(palace.branchIndex+6)%12);
  const angle=stars.map(s=>modern[s.name]?.[0]).filter(Boolean).join(' / ');
  const reference=opposite?.majorStars.map(s=>s.name).join('、');
  return {
    name:palace.name,branch:palace.branch,branchIndex:palace.branchIndex,subject,
    stars:stars.map(s=>s.name+(s.mutagen?'化'+s.mutagen:'')).join('、')||'无十四主星',
    anchor:angle||('先看本宫辅星与四化。对宫'+opposite?.name+'的'+(reference||'宫位背景')+'只作参照'),
    question:pairedReading(stars)||(stars.length===1&&modern[stars[0].name]?'回想最近一次需要你'+modern[stars[0].name][1]+'的场合，结果怎样？':''),
  };
}

export function buildNatalOutline(chart){
  const get=name=>chart.palaces.find(p=>p.name===name);
  const life=get('命宫'),body=chart.palaces.find(p=>p.isBody);
  if(!life||!body)return null;
  const positions=['命宫','官禄','财帛','迁移'].map(name=>describeReadingPalace(chart,get(name)));
  const bodyCheck=palaceCheck(body.name);
  const changes=chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars].filter(s=>s.mutagen)
    .map(s=>({star:s.name,kind:s.mutagen,palace:p.name,branchIndex:p.branchIndex,
      subject:palaceCheck(p.name).subject,question:transformationQuestions(p.name)[s.mutagen]})))
    .sort((a,b)=>'禄权科忌'.indexOf(a.kind)-'禄权科忌'.indexOf(b.kind));
  const grouped=chart.palaces.map(p=>changes.filter(c=>p.name===c.palace)).find(rows=>rows.length>1&&rows.some(c=>c.kind==='忌'));
  const tension=grouped?'本命'+grouped[0].palace+'同见'+grouped.map(c=>c.star+'化'+c.kind).join('、')+'。核对这方面的投入和代价能否分别举出实例，勿以四化相抵。':'';
  return {positions,body:body.name,tension,changes,
    focus:life===body?'命身同宫。可以把“我会怎么选”和“我实际怎么做”放在同一件事里比较，留意没有兑现的打算。':
      '身宫落'+body.name+'。从命宫看选择方式，再到'+bodyCheck.subject+'这件事上核对实际行动。两者不一致时，优先看当时的条件。'};
}
