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
  命宫:'看你发起事情、作选择和表现自己的方式。',
  兄弟:'看手足、同辈间怎样分工、互相帮助和保留各自的空间。',
  夫妻:'看亲密关系里谁提议、谁定案，怎样照顾感受与分担生活。',
  子女:'看与晚辈、学生或自己长期培育的作品相处时，怎样给空间与反馈。',
  财帛:'看如何把能力换成收入，以及收入、支出和储备怎样组织。',
  疾厄:'把象意落在自我照护、压力节奏和恢复习惯上。',
  迁移:'看换环境、见客户或接触陌生团队时，怎样适应并发挥长处。',
  交友:'看社群与合作网络中，如何建立分工、利益边界和信任。',
  官禄:'看在工作里更容易拿起哪类任务、靠什么交付成果。',
  田宅:'看如何安排居住、共同空间与长期积累。',
  福德:'看安静下来后真正重视的东西，以及什么能恢复精力。',
  父母:'看与长辈、导师或制度支持互动时，怎样接受经验与表达边界。',
};
const special = {
  '夫妻/紫微':'例如两个人安排住处、家庭开支或与长辈往来时，可能更在意谁能统筹和拍板。成熟的表现是愿意扛责任、把信息讲透，再一起定案；分工失衡时，容易变成一个人包办。',
  '财帛/武曲':'例如做项目时习惯先算工时、回款和毛利，或用预算表管理固定支出。盘面由执行、结算和资源掌控来读收入方式，积蓄还要对照田宅与福德。',
  '财帛/天府':'例如更关心手上还有多少可周转资源、应急金够不够，收入到账后容易先安排固定份额再花用。',
  '官禄/天机':'例如擅长产品梳理、排程、研究或流程优化。优势在找到可行方案，工作条件变化太快时也需要清楚的定案节点。',
  '夫妻/天同':'例如遇到家务或假期分配有分歧时，往往先顾双方感受。太想维持和气时，重要分工可能一直没有说定。',
};
export const ZIWEI_BRIGHTNESS_PLAIN = {
  庙:'星性的表达条件较充分，容易发挥其惯常长处。',
  旺:'星性表现明显，长处和相应压力都容易看见。',
  得:'有可以发挥的条件，遇到合适情境时较容易用上。',
  利:'有些情境较顺手，发挥范围要结合宫位以及其他星曜。',
  平:'表现较中性，尤其要看同宫与三方的配合。',
  不:'此位置的表现较受限制，需要合适的条件才易发挥。',
  陷:'星性的表达较易遇到阻力或不稳，宜看如何调节和补足条件。',
};
const transformations = {
  禄:['资源、机会与愿意投入','容易把更多时间、资源或关注带进这一块，也要看投入是否有回报。'],
  权:['主导、责任与推进力','常见的画面是更愿意拍板或多担任务，团队或伴侣需要明确如何共同决定。'],
  科:['条理、专业表达与被认可','例如用文件、作品、资格或清楚的说法，让能力或安排更容易被理解。'],
  忌:['反复关注、牵挂与磨合','例如同一件事容易反复确认或想得更久，适合把成本、边界及责任写明。'],
};
const friction = {
  擎羊:'遇到分歧容易直接说、直接做，先谈清边界和不能承受的代价。',
  陀罗:'事情常需要多一道确认，反复修改或进度拖延时，确认卡在哪一步。',
  火星:'事情一急就容易立刻反应，临时决定前可以先留出缓冲时间。',
  铃星:'急迫感或心里累积的紧张容易在某一刻显出来，先讲清触发点。',
  地空:'构想与手头可用的资源可能有落差，先用小规模试做验证。',
  地劫:'中途额外的耗费或遗漏值得留意，分段验收并预留余量。',
};

export function ziweiTransformationReading(star, kind, palaceName) {
  const entries = transformations[kind];
  if (!entries) return '';
  if (kind === '禄' && palaceName === '夫妻') {
    const example = star === '紫微' ? '例如更愿意把生活安排好、承担开支或主动协调家人。' :
      '例如愿意为共同生活花时间、出资源，或主动创造相处机会。';
    return `${star}化禄把关系里的资源和投入放大。${example}也要看投入、决定和责任是否由双方商量。`;
  }
  return `${star}化${kind}在${palaceName}，可从${entries[0]}来读。${entries[1]}`;
}

export function buildZiweiPalaceLifeReading(reading) {
  if (!reading) return null;
  const {palace, starNotes, supportNotes} = reading;
  const location = palaceWork[palace.name];
  const annotate = note => ({
    ...note,
    example: special[palace.name+'/'+note.name] ||
      (modern[note.name] ? `放到${palace.name}，可观察${modern[note.name][0]}的方式。日常例子是${modern[note.name][1]}。` : ''),
    brightnessReading: ZIWEI_BRIGHTNESS_PLAIN[note.brightness] || '',
    transformationReading: ziweiTransformationReading(note.name,note.mutagen,palace.name),
    frictionReading: friction[note.name] || '',
  });
  const stars = starNotes.map(annotate);
  const supports = supportNotes.map(annotate);
  return {location, stars, supports,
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
    const example = hasMain ? details.stars.find(star=>star.example)?.example :
      (angles.length ? `可先从对宫的${angles.join('及')}理解外部配合，再回看本宫已有的辅星和四化。` : '');
    const related = [...new Set([...reading.related.filter(Boolean),...context.map(key=>byName.get(key)).filter(Boolean)])];
    const tensions = details.friction.map(s=>`${s.name}同宫。${s.frictionReading}`);
    return [{title,branchIndex:palace.branchIndex,headline:palaceSummary(palace),intro:
      `${details.location}${origin}${hasMain&&angles.length?'，象意可从'+angles.join('及')+'切入':''}。`,
    example,changes:details.changes.map(star=>star.transformationReading),tensions,
    related:related.map(palaceSummary),
    limit:name==='财帛'?'盘面可比较收入、积累和压力的象意。实际财富等级还要核收入、资产和负债。':
      name==='夫妻'?'这组宫位描述相处方式与关系需求。实际婚姻状态、伴侣身份和婚期需要现实资料。':''}];
  });
}
