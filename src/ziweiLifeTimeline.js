import {
  professionalPeriods,
  periodTransformations,
} from "./ziweiProfessionalChart.js";
import { reviewZiweiBoardLayer } from "./ziweiBoardLayer.js";
import { shiftZiweiQuery } from "./ziweiQueryNavigation.js";
import {
  lifeStage,
  readLifeDecision,
  lifeTopic,
} from "./ziweiLifeDecisions.js";

export const focusAreas = {
  career: [
    "事业",
    "官禄",
    "核对岗位的决定权、汇报对象和实际工作量。",
    "对照过去一年的职责和薪酬，分清代班、正式任命与加薪。",
  ],
  money: [
    "收入",
    "财帛",
    "把固定收入、回款和每月必须支付的费用分开记。",
    "回看同一笔合同，签约、验收和到账各在什么时候？",
  ],
  business: [
    "创业",
    "官禄",
    "把共同出资、实际做事和拍板的权利分别记下来。",
    "比较两次合作，哪笔投入能撤回，谁能确认交付？",
  ],
  dispute: [
    "纠纷",
    "交友",
    "先写出各自承认的事实，再标出争议还在哪一步。",
    "回看最近两次协商，哪次有双方都认可的记录？",
  ],
  romance: [
    "恋爱",
    "夫妻",
    "分清双方说过的意愿和自己的期待。",
    "只看双方都同意的互动。如果对方拒绝，就停止推进。",
  ],
  marriage: [
    "婚姻",
    "夫妻",
    "列出共同支出、照护和陪伴的分工。",
    "看看之前商量好的安排落实了多少，哪些需要重谈。",
  ],
  relationship: [
    "关系",
    "夫妻",
    "留意你们通常怎样商量分工、距离和独处时间。",
    "挑一次双方同意的安排，看看后来有没有照做。",
  ],
  home: [
    "居住",
    "田宅",
    "核对入住、交接、维修三件事，分清住户、房主和中介各自的责任。",
    "回看同一份合同，哪些约定按期执行了，哪里产生了额外费用？",
  ],
  family: [
    "亲子",
    "子女",
    "找一次家人商量学习或照护的情形，记下孩子自己的想法。",
    "之前答应提供的帮助，哪一项真正解决了问题？",
  ],
  health: [
    "照护",
    "疾厄",
    "整理休息安排和可用的照护资源。有不适请及时就医。",
    "对照上一次需要帮助时的安排，哪一项有用？不要据此判断疾病。",
  ],
  study: [
    "学习",
    "官禄",
    "留意自己从谁那里得到有用的反馈。",
    "换一份难度相当的任务，试试曾经卡住的地方。",
  ],
  move: [
    "迁移",
    "迁移",
    "比较在熟悉和陌生环境里能获得的支持。",
    "把多出的交通和联络时间也算进这次改变。",
  ],
  self: [
    "自己",
    "命宫",
    "找出长时间重复的习惯，分开记录主动选择和被动承担。",
    "选一件自己做了决定的事，当初的顾虑后来出现了吗？",
  ],
};
export function timelineTopic(id) {
  return Object.hasOwn(focusAreas, id) ? id : "self";
}
// Editorial prompts are separate from the palace/star calculation. Never
// substitute a literal reading of the natal palace for the original question.
const situations = {
  "career.mentor": [
    "过去几份工作里，指导新人是临时帮忙，还是一直算在你的职责里？",
    "找出这一年的考核办法。带教时间算工作量吗，原来的任务减了哪项？",
    "选一周记下答疑工时，与主管商量把哪项任务交出去。",
  ],
  "career.offer": [
    "过去换工作时，哪些承诺后来写进了合同？",
    "把试用期、奖金和入职前的空档一起算进全年预算。",
    "先确认书面录用、到岗日和前置审批，再安排交接。",
  ],
  "career.promotion": [
    "过去几次代班结束后，哪些权限真正留了下来？",
    "对照年初和现在的任命、职级、薪酬与汇报关系。",
    "拿一件需要审批的事做例子，问清楚你能签到哪一步。",
  ],
  "home.deposit": [
    "前几次租房时，你和房东分别保留了哪些交接凭据？",
    "把续租、退租、押金支付和交房日期放在同一条记录里。",
    "查合同的退款期限。到期仍有争议，书面索取逐笔扣费明细。",
  ],
  "home.utility": [
    "上次换住处时，水电是凭表结算，还是几户约定分摊？",
    "把入住、搬出和账单覆盖的日期排在一起，找出重叠时段。",
    "找交接日的表底照片，对照单价、实际用量和已缴记录。",
  ],
  "business.team": [
    "过去和熟人合作，哪类承诺最容易产生分歧？",
    "估算今年能投入的时间和资金，哪项支出双方都能接受？",
    "先做一笔小订单，写明交付、验收、结算和停止条件。",
  ],
  "dispute.split": [
    "回看之前几笔合作，谁收款，谁能查账，多久分一次？",
    "把本年度每笔进账、可扣成本和已付分成列成对账单。",
    "先就一笔没有争议的款项确认金额和转账日期，保留双方答复。",
  ],
  "money.collect": [
    "过去哪类交付最常拖在验收或开票？",
    "找出今年同类项目从验收到回款通常要几天。",
    "问清本笔尾款已经到哪一步、由谁处理，还缺什么。",
  ],
  "relationship.distance": [
    "以前忙起来的时候，双方怎样保持联系最舒服？",
    "把作息、时差和见面成本与去年比较，看看什么变了。",
    "先确认对方是否想谈。双方愿意，再商量一次方便的通话。",
  ],
  "study.practice": [
    "过去提高成绩时，反复练习和及时订正各起了什么作用？",
    "把同类模拟题按失分原因分组，找出最常重复的一类。",
    "只练一种错题，隔几天用未见过的题限时再测一次。",
  ],
  "move.route": [
    "以往换乘通常耗在哪一步，步行、安检还是找站台？",
    "查最新站内路线和检票规则，别沿用上次出行的经验。",
    "从停检时间倒推可用分钟数，留出晚点余量，查好备选车次。",
  ],
};
const monthly = {
  self: "找一次你改变主意的经历，记下使你转向的那条信息。",
  career: "选一项新增任务，和负责人确认完成标准、权限和期限。",
  money: "挑一笔收支，对照凭据和实际入账，看看相差多少。",
  business: "试做一次小额交付，亲自走完验收和结算。",
  romance: "商量一次双方方便的安排，以明确回应为准。",
  marriage: "把本周的一项家务或开支重新商量一次，留出调整余地。",
  relationship: "问对方是否愿意聊聊最近一次没能兑现的约定。",
  study: "重做一道曾经答错的题，记下这次能独立完成哪一步。",
  move: "实际走一次通勤路线，把往返时间和费用记下来。",
  home: "请相关人把尚未说清的一项费用或责任写下来。",
  family: "让孩子挑一件想自己做的事，约好什么时候再帮忙。",
  health: "把休息、照护或就诊需要的时间明确留出来。",
  dispute: "保存一份原始凭据，确认双方对哪一点还存在分歧。",
};
const cues = {
  禄: "答应的支持到位了吗？",
  权: "哪一步需要谁同意？",
  科: "有可核对的记录吗？",
  忌: "哪一步反复受阻？",
};
function layer(candidate, periods, scope, role, prompt, seen) {
  const frame = reviewZiweiBoardLayer(scope, periods);
  if (frame.status !== "ready" || frame.label === "童限") return null;
  const target = frame.palaceNames.indexOf(role);
  const p = candidate.chart.palaces.find((item) => item.index === target);
  if (!p) return null;
  const active = periods[scope];
  const marks = periodTransformations(candidate, active).filter(
    (m) => m.branch === p.branch,
  );
  const stars =
    p.majorStars
      .map((s) => s.name + (s.mutagen ? "生年" + s.mutagen : ""))
      .join("、") || "本宫无主星";
  const joined = marks.map((m) => m.star + "化" + m.kind).join("、");
  const marker = joined ? "，" + frame.label + joined : "";
  const caption =
    frame.label +
    role +
    "在" +
    p.branch +
    "，叠本命" +
    p.name +
    "。" +
    stars +
    marker +
    "。";
  const cue = marks.find((m) => !seen.has(m.star));
  for (const mark of marks) seen.add(mark.star);
  const hint = prompt + (cue && cues[cue.kind] ? " " + cues[cue.kind] : "");
  return {
    scope,
    caption,
    hint,
    branch: p.branch,
    palace: p.name,
    marks,
    label: frame.label,
    stem: active.heavenlyStem + active.earthlyBranch,
  };
}
export function timelineAt(candidate, date, topic, hour = 0, question = "") {
  const periods = professionalPeriods(candidate, date, hour);
  const stage = lifeStage(candidate.chart, candidate, date);
  const young = stage !== "adult";
  const id = timelineTopic(topic);
  const [name, role, background, action] = focusAreas[id];
  const read = question?.trim()
    ? readLifeDecision(candidate.chart, {
        candidate,
        topicId: id,
        selectedDate: date,
        question,
      })
    : null;
  const related = young ? null : read;
  const chosen = situations[id + "." + related?.option?.id];
  const learner = young ? lifeTopic(id, stage) : null;
  const prompts = young
    ? stage === "early"
      ? [
          "回想孩子一贯的作息与照护安排。",
          "和熟悉孩子的人核对，最近有没有明显的生活变化？",
          "记录一次孩子主动探索时的反应，看看需要什么陪伴。",
        ]
      : [
          learner.title,
          learner.lenses[role],
          "找一件最近的小事，看看哪种帮助能让自己下次独立完成。",
        ]
    : (chosen ?? [background, action, related?.option?.ask ?? monthly[id]]);
  const seen = new Set();
  const blocked =
    read?.blocked ||
    (stage === "unknown" ? "请先核对观察日期和出生时间。" : "");
  const layers = blocked
    ? []
    : ["decadal", "yearly", "monthly"].map((scope, i) =>
        layer(candidate, periods, scope, role, prompts[i], seen),
      );
  const label = young
    ? stage === "early"
      ? "成长与陪伴"
      : learner.name
    : name;
  return {
    periods,
    layers,
    stage,
    young,
    role,
    question: related?.question || "",
    blocked,
    name: label,
    background:
      related?.option?.ask ||
      learner?.title ||
      "我想从" + name + "方面核对哪些变化？",
    action:
      blocked ||
      (chosen ? chosen[2] : related?.option ? related.action : prompts[2]),
  };
}
export function compareTimeline(candidate, date, topic, current, hour = 0) {
  try {
    const priorDate = shiftZiweiQuery(date, hour, "year", -1).date;
    const prev = timelineAt(candidate, priorDate, topic, hour);
    if (prev.role !== current.role || prev.stage !== current.stage)
      return { reason: "两次查询跨过成长阶段，保留各自适龄的问题。" };
    const old = prev.layers[1],
      now = current.layers[1];
    if (!old || !now) return { reason: "暂时无法核对两年的流年宫位。" };
    const change =
      !current.layers[0] || !prev.layers[0]
        ? "至少一次没有可用大限，这里只对照流年。"
        : prev.periods.decadal?.index !== current.periods.decadal?.index
          ? "所处大限也变了，先分清长期环境和单年变化。"
          : "两次所处的大限位置一致，适合对照相似条件下的两次选择。";
    return {
      priorDate,
      old,
      now,
      clamped: priorDate.slice(5) !== date.slice(5),
      change: current.young ? "可以比较两次练习需要的帮助。" : change,
    };
  } catch {
    return { reason: "上一年同日不在这份命盘可查询的范围内。" };
  }
}
