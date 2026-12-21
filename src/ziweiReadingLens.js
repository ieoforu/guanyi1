import {calculateZiweiNatal,withZiweiCalculationScope} from './ziweiCalculationScope.js';
import {normalizeProfessionalChart} from './ziweiProfessionalChart.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {reviewZiweiCandidateMutagens} from './ziweiCandidateMutagens.js';

// Editorial questions about combinations, not event rules. Look up the
// complete unordered pair. Neither star has precedence in a double palace.
const pairs = {
  天府紫微:'谁来定方向，谁来守住资源？回看一次预算紧缩，原计划里哪些取舍能真正执行？',
  天相紫微:'拍板和协调可能落在同一个人身上。回看一项决定，受影响的人在哪一步能提出异议？',
  七杀紫微:'统筹全局和临场决断各有代价。遇到突发变化，哪些决定可以先做，哪些必须先获得授权？',
  紫微贪狼:'想整合资源时，新的人脉和机会可能分散主线。最近一次答应新邀约时，哪项旧承诺让了路？',
  破军紫微:'一边要维持秩序，一边想彻底重做。上一次改规则时，有没有先确定哪些东西必须保留？',
  天机太阴:'筹划和细致核对相遇。最近一次推迟决定，新增资料改变了选择，还是只让你更安心？',
  天机巨门:'提出方案也会引出质疑。最近一次讨论，争议有没有变成可以用小实验回答的问题？',
  天机天梁:'新办法要经过经验把关。上次援引旧例时，有没有核实当时的限制如今还在不在？',
  太阳太阴:'公开表达与私下整理需要不同的节奏。最近一次公开承诺，事后有多少准备工作由谁完成？',
  太阳巨门:'站出来表达也会带来追问。最近一次公开说明后，别人复述的要点和你的原意一致吗？',
  天梁太阳:'主动承担和替人把关可能重叠。上一次出手帮忙，对方后来能独立处理同类问题吗？',
  天府武曲:'执行目标要和保留余量一起看。上次追赶进度，预留的钱或时间最后还剩多少？',
  天相武曲:'交付效率和协调程序需要兼顾。回看一次返工，原因在执行过程还是事前没有谈清验收条件？',
  武曲贪狼:'开拓机会要算清投入。最近拓展的一项关系或新项目，扣掉维护成本后留下了什么？',
  七杀武曲:'追求完成也要面对快速决策的代价。最近一次赶时间，哪项检查被省去，事后是否返工？',
  武曲破军:'重做流程要付出实际成本。比较改动前后的工时、费用和错误率，哪些真的下降了？',
  天同太阴:'照顾感受和保留私人空间可能同时重要。最近一次配合别人后，自己的休息安排是否仍能兑现？',
  天同巨门:'维持和气与讲清分歧之间有张力。最近一次说“都可以”后，双方落实的安排一致吗？',
  天同天梁:'提供照顾也需要边界。最近一次替人解围，后续责任有没有交还给当事人？',
  天府廉贞:'管理存量需要明确权限。上次动用共同资源，谁能批准、谁负责记录，事前说清了吗？',
  天相廉贞:'原则和调解可能指向不同做法。最近一次破例，换一个关系普通的人也能得到同样处理吗？',
  廉贞贪狼:'探索新关系时要兼顾既有承诺。回看一次新邀约，双方对可接受的边界理解一致吗？',
  七杀廉贞:'快速行动前先看权限。最近一次紧急决定，有哪些可以自主处置，哪些需要事后补确认？',
  廉贞破军:'想打破旧安排时，先分清哪些约定仍然有效。上次改变计划，是否一并处理了原来的责任？',
};

const checks = {
  命宫:['自主选择','挑两次没人指定做法的任务，记下自己最先做了什么。','若只在上级明确要求时才这样做，先考虑岗位约束。'],
  兄弟:['同辈互助','列出最近两次同辈协作中谁提出请求、谁接手、何时归还。','若分工随排班变化，先看双方可用时间。'],
  夫妻:['共同决定','回看一次共同支出和一次周末安排，谁先提议，谁能否决？','若分工会随谁更熟悉这件事而互换，不宜给双方固定角色。'],
  子女:['带人与放手','记录一次指导后，对方能否独立完成下一步。','若换成更熟悉的任务就能独立，优先考虑经验差异。'],
  财帛:['现金流','把上月应收、实收、固定支出和可支配余额分开列。','若余额变化来自一次性收支，别外推为长期收入趋势。'],
  疾厄:['日常照护','连续七天记录睡眠、工作时长和恢复感，需要时带给专业人员。','身体症状需要医学评估，盘面不用于诊断或调整治疗。'],
  迁移:['环境变化','找两次相似任务，比较熟悉团队与新环境里的交付时间。','若工具和权限拉齐后差异消失，原来的差距可能来自资源。'],
  交友:['合作网络','核对最近两次合作，口头支持中有哪些变成了实际交付？','若更换协作者后问题不变，先检查分工和流程。'],
  官禄:['职责与授权','对照岗位说明和最近一次交付，标明责任人、决定权和验收人。','若只是临时补位，工作量增加不能证明职级提高。'],
  田宅:['居住与储备','把住房固定成本、临时维修和家庭分摊分开记一个月。','若压力来自单次维修，先单列这笔支出再估算长期负担。'],
  福德:['精力恢复','比较两种休息安排后第二天的专注时长。','若差异只在加班后出现，先核对总工时和睡眠。'],
  父母:['经验与支持','记录一次向长辈或导师求助，区分建议、资源和最终决定。','若换个渠道同样能办成，关键可能是信息可得性。'],
};

// A question is only prompted when a verified transformation actually
// reaches the natal anchor. The alternate layer names remain in the audit.
const observations={
  self:{禄:'哪些机会真正可用？',权:'哪件事由你作最后决定？',科:'外部反馈和自评是否相符？',忌:'反复改动是否解决了最初的问题？'},
  career:{禄:'新增项目是否配套了预算或人手？',权:'谁能签字、调人和调整期限？',科:'成果是否进入正式评审或书面反馈？',忌:'返工集中在哪一道审批或交付环节？'},
  business:{禄:'订单扣除垫款后还有多少可用现金？',权:'出资、签字权和责任是否对应？',科:'展示案例后有多少人付费签约？',忌:'哪一步最容易产生额外履约成本？'},
  money:{禄:'这笔钱有多少能留下？',权:'谁能决定款项的实际用途？',科:'账单、合同和流水能否对上？',忌:'哪一项开支反复超过预算？'},
  romance:{禄:'双方都主动投入过时间吗？',权:'双方都能发起或拒绝邀约吗？',科:'双方对这段关系的称呼一致吗？',忌:'哪类约定一再落空，原因说清了吗？'},
  marriage:{禄:'共同资源是否双方都能使用？',权:'重大决定有无共同同意的程序？',科:'口头承诺落实成了哪些安排？',忌:'哪项家务反复需要补位？'},
  relationship:{禄:'双方分别兑现过哪些支持？',权:'分歧时双方能否暂停决定？',科:'双方复述的约定是否一致？',忌:'反复争论的事项有没有明确的解决标准？'},
  study:{禄:'新增学习资源实际使用了几次？',权:'学习计划由谁安排和调整？',科:'同难度测验的得分变化如何？',忌:'哪些错题在复测中再次出现？'},
  move:{禄:'新环境提供了哪些可确认的资源？',权:'当地能给你哪些实际权限？',科:'哪些资格已被接收方书面认可？',忌:'哪项手续反复补件或延误？'},
  home:{禄:'扣除固定成本后还留下多少储备？',权:'使用权和处置权分别归谁？',科:'合同、登记和现场情况是否一致？',忌:'哪项维护费用反复发生？'},
  family:{禄:'需要时实际能得到哪些帮助？',权:'决定安排的人是否也承担照护？',科:'家人对分工的描述一致吗？',忌:'哪段时间反复缺少人手？'},
  dispute:{禄:'已经实际交付了哪些资源？',权:'对方的承诺人有相应授权吗？',科:'双方认可的书面记录有哪些？',忌:'哪一条验收标准反复引起分歧？'},
  peer:{禄:'同辈之间有哪些互惠的实际帮助？',权:'分工和优先级由谁决定？',科:'双方对彼此贡献的记录一致吗？',忌:'哪一项互助反复延期归还？'},
  care:{禄:'哪些安排让你有更多休息时间？',权:'谁能调整作息或工作负荷？',科:'记录与主观感受是否相符？',忌:'哪段作息经常被打断？'},
  network:{禄:'哪些人提供了实际资源？',权:'组织协作和决定分工的是谁？',科:'谁的推荐得到独立确认？',忌:'哪种协作反复需要补位？'},
  rest:{禄:'什么活动能让你恢复精力？',权:'休息时间能由自己安排吗？',科:'次日的表现与恢复感是否一致？',忌:'休息时哪些事还在反复占用注意力？'},
  support:{禄:'长辈或导师提供了哪些实际支持？',权:'听取建议后，最后由谁作决定？',科:'经验建议有哪些可以查证的依据？',忌:'哪些期待反复引发分歧？'},
};
const palaceTopics={命宫:'self',兄弟:'peer',夫妻:'marriage',子女:'family',财帛:'money',疾厄:'care',
  迁移:'move',交友:'network',官禄:'career',田宅:'home',福德:'rest',父母:'support'};

export function transformationQuestions(topicOrPalace){
  return observations[palaceTopics[topicOrPalace]||topicOrPalace]||{};
}

export function palaceCheck(name){
  const [subject,observe,alternative]=checks[name]||[];
  return {subject,observe,alternative};
}

export function pairedReading(stars){
  return stars.length===2?pairs[stars.map(s=>s.name).sort().join('')]||'':'';
}

// Recompute the displayed inventory, including untransformed stars. Header
// checks and four-hua checks alone cannot catch a stale second main star.
export function reviewReadingChart(candidate){
  return withZiweiCalculationScope(()=>{
    const frame=reviewZiweiCurrentNatalFrame(candidate);
    if(frame.status!=='ready')return frame;
    const fresh=normalizeProfessionalChart(calculateZiweiNatal(candidate.options),candidate.options.brightnessTable);
    const sameStars=(stars,expected,p)=>Array.isArray(stars)&&stars.length===expected.length&&
      new Set(stars.map(s=>s?.name)).size===stars.length&&expected.every(e=>stars.some(s=>
        s?.name===e.name&&s.brightness===e.brightness&&s.mutagen===e.mutagen&&s.type===e.type&&
        s.branch===p.branch&&s.branchIndex===p.branchIndex&&s.palace===p.name));
    for(const p of candidate.chart.palaces){
      const current=fresh.palaces.find(a=>a.index===p.index);
      if(p.isBody!==current.isBody||!sameStars(p.majorStars,current.majorStars,p)||!sameStars(p.supportStars,current.supportStars,p))
        return {status:'held',reason:p.name+'的身宫标记或主辅星与当前排盘不符，请重新排盘。'};
    }
    const changes=reviewZiweiCandidateMutagens(candidate);
    return changes.status==='ready'?{status:'ready'}:{status:'held',reason:changes.reason};
  });
}
