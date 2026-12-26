import { controls, generates, getHex, hexagrams } from "./engine.js";
import { yiPractice, type YiPractice } from "./data/yiPractice.ts";
import { perspectives, type Subject } from "./perspectives.ts";

export type StudyHex = (typeof hexagrams)[number];

// Positions in the reader are one-based. Bit zero is the bottom line,
// matching the ordering of the cast and the hexagram canvas.
export function lineChange(h: StudyHex, mask: number) {
  const moving = h.bits.flatMap((_, i) => (mask & (1 << i) ? [i] : []));
  const changed = getHex(
    h.bits.map((v, i) => (moving.includes(i) ? 1 - v : v)),
  );
  return { moving, changed };
}

export function relatedHexagrams(h: StudyHex) {
  const b = h.bits;
  return [
    {
      kind: "互卦",
      hex: getHex([...b.slice(1, 4), ...b.slice(2, 5)]),
      method: "二三四爻作下卦，三四五爻作上卦。",
      ask: "略去开头和结尾，过程中哪一环反复出现？",
    },
    {
      kind: "错卦",
      hex: getHex(b.map((v) => 1 - v)),
      method: "每一爻都阴阳互换，爻位不动。",
      ask: "如果关键条件恰好相反，原计划还成立吗？",
    },
    {
      kind: "综卦",
      hex: getHex([...b].reverse()),
      method: "将整卦上下颠倒，阴阳不换。",
      ask: "站到另一方的位置看，你会在意什么？",
    },
  ];
}

// The direction comes from the engine. The examples below are editorial
// analogies, independent of casting, body/use and predictions.
const elementExamples: Record<string, string> = {
  木: "两人都想开新项目，点子越谈越多。先选一件本周能做出样品的事，余下的留到下次再看。",
  火: "两个人都急着把话说明白，你一句我一句越说越快。先各用一句话复述对方的担心，看看听懂了多少。",
  土: "家人都想求稳，搬家的决定一拖再拖。列出继续住和搬出去的每月固定费用，约好何时再定。",
  金: "双方都重视标准，却用不同表格验收。各拿一份通过的样品比较，先统一一项指标。",
  水: "大家都在等更多消息，出发日期却快到了。约定一个查官方通知的时间，届时决定是否改签。",
  木生火:
    "把练习比作添柴，把展示成果比作点灯。下次公开汇报前，哪一段还需要同伴听一次？",
  火生土:
    "活动当天的热闹很快过去，留下的流程能帮到下一次。散场前安排谁把报名和退费步骤写下来？",
  土生金:
    "从日常积累中提炼标准。翻一遍上月的返工记录，哪一种错误值得放进交付前的检查表？",
  金生水:
    "让清楚的规则帮助信息流通。报修时有了工单号，换一位客服还能接着上次的记录处理吗？",
  水生木:
    "把支持想成浇水。新人要独立接单，最缺的是一次示范、几条反馈，还是实际操作权限？",
  木克土:
    "新的安排会挤占原有时间。接下新项目后，哪项日常任务可以交接，哪项必须保留？",
  土克水:
    "给流动的开销一道边界。把固定支出预留出来后，周末出游最多能用多少，中途超支怎么办？",
  水克火:
    "给一时的冲动降温。看到限时折扣时，先查平时价格和退货限制。明天还会因为同一个理由买吗？",
  火克金:
    "拿一次实际使用检验硬性标准。值班表要求五分钟内回复，遇到正在接待客户的人，谁来替补？",
  金克木:
    "像修枝一样限制同时推进的事项。备考计划排得太满时，删掉哪一组重复练习能留出订正时间？",
};

export function elementStudy(h: StudyHex) {
  const upper = h.upper.element,
    lower = h.lower.element;
  const top = "上卦" + h.upper.name,
    bottom = "下卦" + h.lower.name;
  if (upper === lower)
    return {
      name: top + "与" + bottom + "同属" + upper,
      explanation: "同一行，可以借来想双方的共通处。" + elementExamples[upper],
    };
  const down = generates(upper, lower) || controls(upper, lower);
  const support = generates(upper, lower) || generates(lower, upper);
  const link = support ? "生" : "克";
  const relation = (down ? upper : lower) + link + (down ? lower : upper);
  return {
    name: down
      ? top + upper + link + bottom + lower
      : bottom + lower + link + top + upper,
    explanation:
      (support
        ? "相生，可以借来想谁在提供支持。"
        : "相克，可以借来想什么在制约另一方。") + elementExamples[relation],
  };
}

// The explicit topic and stage choose which example opens first. No reading
// or moving line is inferred from a person's question. Other examples are
// always available to library visitors without starting a chart.
const lessons: Record<Subject, Record<string, YiPractice>> = {
  work: {
    promotion: {
      label: "晋升提名",
      line: 4,
      question: "主管说已把我报上去了，可以按新职级安排工作了吗？",
      action:
        "把提名、评审、正式任命分开。带两项能核实的工作成果，请主管指出还缺哪项评审材料。",
      variation: "若已收到任命文件，再和团队确认从哪天开始按新的职责交接。",
      review: "哪一天开始可以行使新权限，和收到提名相差多久？",
    },
    raise: {
      label: "谈薪兑现",
      line: 2,
      question: "口头谈好的加薪，怎么确认落实了多少？",
      action:
        "把双方谈到的固定工资、浮动奖金和生效月份分开，发一份简短纪要请对方确认。",
      variation: "若工资单已出，先对照固定项，再看一次性奖金、扣缴和补发。",
      review: "下一张工资单的固定项增加了吗？哪项只是发了一次？",
    },
    mentor: {
      label: "转带教岗",
      line: 5,
      question: "主管让我转带教岗，我该不该接？",
      action:
        "先试带一名新人，和主管约定哪些旧任务会减掉、怎样算带会，以及何时一起评估。",
      variation:
        "如果正式转岗必须一次决定，先拿到书面职责和考核要求，再核算每周的工作量。",
      review: "新人能独立完成哪一步？原有工作实际减少了多少？",
    },
    acting: {
      label: "代班与晋升",
      line: 4,
      question: "临时代班带团队，算正式升职了吗？",
      action:
        "把代班授权和任命文件分开看。问清可以决定的事项、代班终点与评审人。",
      variation: "若正式任命已生效，核对职责、薪酬的起算日及谁接替你的原岗位。",
      review: "到约定日期，哪项权限和待遇有了书面确认？",
    },
  },
  business: {
    contract: {
      label: "签约版本",
      line: 1,
      question: "对方说条款都谈妥了，这就可以签了吗？",
      action:
        "把最后两版合同放在一起，逐项对照价格、交付、验收和退出约定。把未确认的条款发给双方有权签字的人。",
      variation:
        "若已经签署，先核对各自留存的正文和附件是否同版，再标出第一项到期义务。",
      review: "哪一句原来各有理解？最终双方签下的版本一致吗？",
    },
    delivery: {
      label: "交付验收",
      line: 5,
      question: "客户说效果还差一点，怎样才算交完？",
      action:
        "约一次共同演示，逐条对照验收清单。请客户用截图标出未通过的一项，并约定复验日。",
      variation:
        "若是新提出的需求，先确认原范围的结果，再谈新增部分的费用与排期。",
      review: "这轮到底修正了哪些问题，又额外增加了哪些工作？",
    },
    pilot: {
      label: "合伙试单",
      line: 1,
      question: "朋友约我合作，现在就开始做吗？",
      action:
        "先各写一份首单计划，把出资上限、谁能接单、怎样验收和分账摆到桌面上，再看要不要试一单。",
      variation:
        "若承诺已对外给出，先核对谁有权变更交付，再和客户确认范围，别用新订单填旧缺口。",
      review: "第一笔支出由谁同意，实际分工和开工前的理解一致吗？",
    },
    share: {
      label: "分账争议",
      line: 4,
      question: "合伙人已经收款，却迟迟没有分账，怎么办？",
      action:
        "先别公开指责。按合同把已收金额、可扣费用和各自份额列成对账单，书面约定核对日期。",
      variation:
        "若双方已确认金额，单列付款期限和收款凭证。逾期仍有争议时咨询当地专业人士。",
      review: "哪笔到账了，哪项扣费仍缺证据？",
    },
  },
  payment: {
    approval: {
      label: "付款审批",
      line: 5,
      question: "发票已经开了，为什么财务还没排款？",
      action:
        "和经办人核对验收单、发票与采购编号，把缺的材料一次补齐，请对方确认下一位审批人。",
      variation:
        "若审批已完成，再问付款批次和预计汇出日，继续以实际入账记录为准。",
      review: "从资料齐全到批准过了几天，迟在哪一环？",
    },
    balance: {
      label: "项目尾款",
      line: 2,
      question: "客户说已经安排尾款，月底能到账吗？",
      action:
        "把内部审批、银行付款和实际到账分开。问清款项走到了哪一步、由谁跟进，并按合同记下催款日。",
      variation:
        "若已经拿到转账回单，先核户名、金额与到账记录，未到账请付款方核查银行状态。",
      review: "承诺日期和实际入账相差几天，当时漏问了哪一步？",
    },
  },
  relation: {
    agree: {
      label: "落实约定",
      line: 6,
      question: "家务分工谈了好几次，怎么又变回原样？",
      action:
        "各选一件自己同意负责的事，把频率和完成标准说清楚。先试一周，约好什么时候再聊。",
      variation:
        "若一方最近经常加班，把临时替换方法和恢复原分工的时间一起商量。",
      review: "一周内哪几次真的不用对方提醒，哪一项仍然难做到？",
    },
    talk: {
      label: "异地沟通",
      line: 1,
      question: "异地后联系少了，要不要主动谈一次？",
      action:
        "说一件你观察到的变化，问对方愿不愿聊聊彼此方便的联系时间。先听回答，不把次数当作心意。",
      variation:
        "若对方希望暂停联系，尊重这个边界，把自己的感受写下来，不接连发问。",
      review: "这次交流中，哪一句是对方说的，哪一部分是你的猜测？",
    },
  },
  study: {
    register: {
      label: "报名审核",
      line: 1,
      question: "报名表已经提交，是不是就能去考试了？",
      action:
        "在官方系统分别查看资格审核、费用和准考证状态。记下补件截止时间和官方咨询方式。",
      variation: "若审核被退回，逐条对照退回理由补件，重新提交后确认系统状态。",
      review: "哪个状态才表示报名成功？第一次漏掉了哪一步？",
    },
    exam: {
      label: "考后等成绩",
      line: 3,
      question: "群里都在传分数线，我估的分刚好够，能放心了吗？",
      action:
        "先找官方公布日期和合格规则，把总分、单科要求和后续申请期限分别记下，保留备用安排。",
      variation:
        "若成绩已经公布，对照正式规则逐项核实。有异议时按官方流程和期限申请复核。",
      review: "公布的规则与传言差在哪，最后满足了哪几项要求？",
    },
    prepare: {
      label: "考前两周",
      line: 5,
      question: "模考总在及格线附近，考前两周该怎么安排？",
      action:
        "拿最近两套卷找出反复丢分的一类题，让老师听你讲一遍思路。纠正第一处偏差后，隔天做一道变式。",
      variation: "若不限时能做对，就分段计时，给最后的检查留出固定时间。",
      review: "换一份没见过的试卷后，同类失分和用时有变化吗？",
    },
  },
  travel: {
    ticket: {
      label: "候补车票",
      line: 1,
      question: "回家的车票还在候补，要继续等吗？",
      action:
        "先查替代车次、换乘成本和退改期限，给自己定一个最晚切换时间，届时查官方出票记录。",
      variation: "若已经出票，核对出发站和乘车时间，再取消不需要的备选安排。",
      review: "选择替代路线多花了多少钱和时间？原先的期限留够余量了吗？",
    },
    arrival: {
      label: "赶车换乘",
      line: 3,
      question: "转车只有二十分钟，能按时到吗？",
      action:
        "用预计到站时间加上步行、安检和检票用时，再与停止检票时间比较。先查清下一班车和退改要求。",
      variation: "若余量已不够，联系车站人员核实可行方案，不为赶车冒险。",
      review: "实际走完换乘花了几分钟，最耗时的是哪一段？",
    },
  },
  job: {
    interview: {
      label: "面试邀请",
      line: 2,
      question: "投出的简历显示已查看，可以停掉其他申请了吗？",
      action:
        "页面只说明简历被打开过。把这份申请记作待回复，继续投递。到招聘方说的日期再询问进度。",
      variation:
        "若已经收到正式面试邀请，核实岗位、面试方式和时间，留足准备时间。",
      review: "从查看到邀请隔了多久？还保留了哪些机会？",
    },
    offer: yiPractice.观[0],
    start: {
      label: "准备入职",
      line: 4,
      question: "下周就要报到了，先搬到公司附近吗？",
      action:
        "先核实工作地点、入职条件、报到时间和负责人，问清团队每周到办公室几天，再比较通勤和短租。",
      variation: "如果地点会在培训后调整，先问能否临时住宿，暂缓长期租约。",
      review: "真正的办公地点、通勤频率与第一次沟通时有何不同？",
    },
  },
  rent: {
    lease: {
      label: "租房签约",
      line: 2,
      question: "看房很满意，中介催我马上交定金？",
      action:
        "先核实出租权限、房屋地址和收款主体，再列出租金外的费用、押金退还和提前解约条件。",
      variation:
        "若无法核实出租方身份或授权，暂停转账，通过正规渠道核实，保留另一套备选。",
      review: "入住前实际付了多少，哪些费用起初没有说清？",
    },
    deposit: yiPractice.旅[1],
  },
  shopping: {
    return: {
      label: "申请退货",
      line: 3,
      question: "商品页面写能退，商家却说拆封后不行？",
      action:
        "保存购买时的页面、商品状态和沟通记录，把拒绝理由与平台适用条款逐一对照，留意申诉时限。",
      variation:
        "若退货已获批准，按平台确认的地址和时限寄回，保留打包与寄件凭证。",
      review: "争议出在哪一条？最终通过的申请依据是什么？",
    },
    refund: {
      label: "退货后退款",
      line: 5,
      question: "快递已经签收，什么时候能看到退款？",
      action:
        "把仓库签收、平台审核、原渠道退款分开看。到平台承诺的日期，凭订单号和签收记录询问。",
      variation:
        "若平台显示已退，按原支付渠道查询流水和到账时限，别向陌生账户转验证费。",
      review: "实际退到哪个账户，退款金额与原订单相差多少？",
    },
  },
  life: {
    appointment: {
      label: "预约上门",
      line: 1,
      question: "报修后只收到工单号，要在家等一天吗？",
      action:
        "向官方客服确认工单是否已派给具体人员，约定上门时间段，并问清检测费和取消规则。",
      variation:
        "若已超过约定时段，先查工单进度，请客服重新约时间或安排其他人员。",
      review: "从报修到真正上门用了多久，谁通知了变动？",
    },
    repair: {
      label: "维修复查",
      line: 5,
      question: "空调修完暂时能用了，就可以确认完工吗？",
      action:
        "请维修人员按原故障出现时的正常使用条件演示。核对换件清单，记录结果和保修期。",
      variation:
        "若再次出现异常声响、异味或漏水，先停用，联系专业人员按原工单复查。",
      review: "经过几次正常使用，原来的症状还出现吗？",
    },
  },
};

const topicByHex = new Map<number, Subject>(
  (Object.keys(perspectives) as Subject[]).map((id) => [
    perspectives[id].hex,
    id,
  ]),
);

export function chapterExamples(
  h: StudyHex,
  subject?: Subject,
  stepId?: string,
  query = "",
) {
  const base = yiPractice[h.name],
    topic = topicByHex.get(h.number);
  const cases: Record<string, YiPractice> = topic ? lessons[topic] : {};
  const examples = [...new Set([...base, ...Object.values(cases)])];
  const contextual = !!subject && topic === subject;
  const stage =
    contextual && stepId && Object.hasOwn(cases, stepId) ? cases[stepId] : null;
  const selected = contextual
    ? examples.indexOf(stage ?? base[subject === "job" ? 0 : 1])
    : Math.max(
        0,
        examples.findIndex((item) =>
          Object.values(item).join(" ").includes(query.trim()),
        ),
      );
  return { examples, selected, contextual };
}
