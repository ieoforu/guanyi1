import { branchElement, controls, generates, relation } from "./engine.js";

const relationWeight = {
  用生体: 2,
  比和: 1.4,
  体克用: 0.7,
  体生用: -0.9,
  用克体: -2,
};

const relationCopy = {
  用生体: {
    title: "外部条件正在帮你",
    plain:
      "眼前的人、资源或环境，对你有补益。事情不必全靠硬扛，主动识别并接住支持，会比单打独斗更顺。",
    action: "把已有帮助说具体：谁能协助、哪项资源可用、什么条件已经成熟。",
    risk: "别把助力当成必然结果；支持需要及时承接，也需要现实验证。",
  },
  比和: {
    title: "双方方向较一致",
    plain:
      "你与所问之事处在相近的节奏里，沟通和协作成本相对低。优势是容易形成合力，隐患是彼此太像，可能同时忽略同一处问题。",
    action: "尽快确认共同目标、分工和完成标准，把默契落实成具体约定。",
    risk: "不要把气氛融洽误当作事情已经完成，仍要检查责任和交付。",
  },
  体克用: {
    title: "事情可以掌握，但要你出力",
    plain:
      "主动权更多在你手里，不过不是坐等就成。需要你定规则、做取舍、持续推进，过程会有成本，但并非无从下手。",
    action: "先处理最能改变局面的一个环节，设清边界，再逐步推进。",
    risk: "控制过度会变成僵持；能掌握不等于可以无视对方和客观条件。",
  },
  体生用: {
    title: "你在持续付出，先看是否值得",
    plain:
      "当前更多是你向事情投入时间、情绪、金钱或注意力。事情未必不能成，但若没有回流和反馈，很容易越做越累。",
    action: "给投入设置上限和检查点：做到哪一步、看到什么反馈，才继续加码。",
    risk: "最要防的是沉没成本。付出很多，不代表继续付出就是正确答案。",
  },
  用克体: {
    title: "外部压力偏强，不宜正面硬顶",
    plain:
      "规则、对方、时机或资源条件正在压着你。此时直接冲刺容易消耗自己，先减压、补条件、换路径，往往比证明意志更重要。",
    action:
      "先找出最大阻力来自哪里，拆小目标，争取缓冲和外援后再决定是否推进。",
    risk: "避免在信息不足或身心状态不稳时作不可逆决定。",
  },
};

const categoryCopy = {
  综合: {
    focus:
      "这件事真正的关键，不在一句吉凶，而在你能否看清条件、调整位置并持续行动。",
    checks: [
      "哪些事实已经确定？",
      "哪一项仍只是猜测？",
      "下一步最小、可验证的行动是什么？",
    ],
  },
  事业: {
    focus:
      "事业问题要拆成岗位要求、决策权、资源和交付。卦象提示的是推进方式，不代替真实的职位信息与沟通。",
    checks: [
      "真正拍板的人是谁？",
      "你还缺哪项作品、数据或背书？",
      "本周能交付什么看得见的成果？",
    ],
  },
  财务: {
    focus:
      "财务问题先看现金流、成本和风险承受力。卦象不能替代合同、账目或专业意见，更不能作为投资收益保证。",
    checks: [
      "最坏情况能否承受？",
      "投入何时停止、何时复盘？",
      "数字、合同和退出条件是否写清？",
    ],
  },
  学业: {
    focus:
      "学业问题重在准备程度与反馈闭环。与其反复猜结果，不如把知识漏洞、练习质量和时间安排逐一补齐。",
    checks: [
      "哪一部分失分最多？",
      "谁能提供有效反馈？",
      "下一次模拟或提交的明确日期是什么？",
    ],
  },
  关系: {
    focus:
      "关系问题看双方意愿、边界和长期行动。卦象不能代替对方的真实表达，也不应被用来猜测隐私或操控选择。",
    checks: [
      "对方实际说过、做过什么？",
      "你的底线与期待是否讲明？",
      "这段关系有没有稳定、双向的投入？",
    ],
  },
  出行: {
    focus:
      "出行问题以证件、天气、交通和备选方案为先。卦象只用于提醒节奏，不替代实时信息和安全判断。",
    checks: [
      "证件与预订是否复核？",
      "延误或变更时的备选方案是什么？",
      "高风险环节是否已向可靠人士确认？",
    ],
  },
};

const strengthWeight = { 旺: 0.45, 相: 0.25, 休: -0.1, 囚: -0.28, 死: -0.45 };

function seasonalState(bodyElement, monthBranch) {
  const season = branchElement(monthBranch);
  if (bodyElement === season)
    return {
      state: "旺",
      season,
      text: `月令属${season}，与体卦${bodyElement}同气，主体状态较有底气。`,
    };
  if (generates(season, bodyElement))
    return {
      state: "相",
      season,
      text: `月令${season}生体卦${bodyElement}，主体较容易得到时势补充。`,
    };
  if (generates(bodyElement, season))
    return {
      state: "休",
      season,
      text: `体卦${bodyElement}生月令${season}，行动中容易先有付出，宜控制消耗。`,
    };
  if (controls(bodyElement, season))
    return {
      state: "囚",
      season,
      text: `体卦${bodyElement}克月令${season}，能用力但不算省力，需要更稳的资源安排。`,
    };
  return {
    state: "死",
    season,
    text: `月令${season}克体卦${bodyElement}，主体承压较明显，宜先休整补位。`,
  };
}

function verdict(score) {
  if (score >= 1.35)
    return {
      level: "顺",
      title: "整体偏顺，可以推进",
      summary:
        "当下与后续都有可借之力。抓住支持、明确步骤，事情更容易从想法走到结果。",
    };
  if (score >= 0.45)
    return {
      level: "可为",
      title: "有机会，关键看执行",
      summary:
        "格局并不差，但还需要主动组织资源和节奏。把关键条件做实，比等待一个确定答案更有效。",
    };
  if (score > -0.45)
    return {
      level: "待定",
      title: "成败未定，先调整再动",
      summary:
        "助力与阻力同时存在，现在更适合验证信息、缩小范围，再决定是否加码。",
    };
  if (score > -1.35)
    return {
      level: "慎行",
      title: "阻力偏大，建议换一种推进方式",
      summary:
        "继续硬推会有明显消耗。先处理限制条件、争取外援或延后关键决定，局面才有转圜。",
    };
  return {
    level: "守",
    title: "暂不宜硬推，先保住自己",
    summary:
      "外部压力与后续风险都偏强。当前优先级是减少损耗、保留选择，再等待条件改变。",
  };
}

function stageRelation(body, trigram) {
  const key = relation(body.element, trigram.element);
  return { key, copy: relationCopy[key], trigram };
}

function uniqueSignals(items) {
  return [...new Set(items.filter(Boolean))].slice(0, 4);
}

export function buildMeihuaReading(chart, category = "综合") {
  if (!chart?.body || !chart?.use) return null;
  const lens = categoryCopy[category] || categoryCopy.综合;
  const season = seasonalState(chart.body.element, chart.context.monthBranch);
  const current = stageRelation(chart.body, chart.use);
  const future = stageRelation(chart.body, chart.changedUse);
  const bodyIsUpper = chart.body.name === chart.main.upper.name;
  const bodyMutual = bodyIsUpper ? chart.mutual.upper : chart.mutual.lower;
  const useMutual = bodyIsUpper ? chart.mutual.lower : chart.mutual.upper;
  const processA = stageRelation(chart.body, bodyMutual);
  const processB = stageRelation(chart.body, useMutual);
  const processScore =
    (relationWeight[processA.key] + relationWeight[processB.key]) / 2;
  const score =
    relationWeight[current.key] * 0.45 +
    processScore * 0.2 +
    relationWeight[future.key] * 0.35 +
    strengthWeight[season.state];
  const lead = verdict(score);
  const moving = chart.moving[0] ?? 2;
  const timingBand = moving < 2 ? "较近" : moving < 4 ? "中段" : "偏后";
  const pace = ["旺", "相"].includes(season.state)
    ? "条件到位时推进较快"
    : "需要先补条件，节奏宜放慢";
  const allRelations = [current, processA, processB, future];
  const support = uniqueSignals(
    allRelations
      .filter((item) => ["用生体", "比和", "体克用"].includes(item.key))
      .map(
        (item) =>
          `${item.trigram.name}${item.trigram.element}之${item.trigram.nature}：${item.trigram.objects}`,
      ),
  );
  const pressure = uniqueSignals(
    allRelations
      .filter((item) => ["用克体", "体生用"].includes(item.key))
      .map(
        (item) =>
          `${item.trigram.name}${item.trigram.element}之${item.trigram.nature}（${item.trigram.objects}）：${item.copy.risk}`,
      ),
  );
  const movingLine = chart.main.yaoci[moving];
  const lineGuide = chart.main.guide.lines[moving];
  const bodyPosition = bodyIsUpper
    ? "上卦（外在表现与后段）"
    : "下卦（内在基础与前段）";
  const usePosition = bodyIsUpper
    ? "下卦（内在基础与前段）"
    : "上卦（外在表现与后段）";
  const direct = `${lead.summary} 就“${category}”而言，${lens.focus} 当前最重要的不是追问一个绝对吉凶，而是先确认${current.copy.action} 随后观察过程里“${processA.key}”与“${processB.key}”哪一股力量先变得明显，再决定是否继续投入。`;

  return {
    version: 3,
    school: "邵康节《梅花易数》体用、互变与生克框架",
    score: Number(score.toFixed(2)),
    verdict: lead,
    direct,
    season,
    stages: [
      {
        key: "now",
        no: "01",
        label: "当下",
        title: `${chart.main.fullName} · ${current.copy.title}`,
        text: current.copy.plain,
        evidence: `体为${chart.body.name}${chart.body.element}，用为${chart.use.name}${chart.use.element}，两者为“${current.key}”。本卦主题为“${chart.main.guide.theme}”。`,
      },
      {
        key: "process",
        no: "02",
        label: "过程",
        title: `${chart.mutual.fullName} · 中间会经历两股力量`,
        text: `体互为${bodyMutual.name}${bodyMutual.element}，与体为“${processA.key}”；用互为${useMutual.name}${useMutual.element}，与体为“${processB.key}”。这表示过程并非直线，需要同时处理自身状态与外部变化。`,
        evidence: `体互重在看你如何调整，用互重在看事情如何展开。${processA.copy.action}${processB.key !== processA.key ? ` 同时，${processB.copy.action}` : ""}`,
      },
      {
        key: "outcome",
        no: "03",
        label: "走向",
        title: `${chart.future.fullName} · ${future.copy.title}`,
        text: future.copy.plain,
        evidence: `动爻变化后，用卦转为${chart.changedUse.name}${chart.changedUse.element}，与原体卦形成“${future.key}”。它更适合看后续趋势，不宜当成已经发生的事实。`,
      },
    ],
    support: support.length
      ? support
      : ["当前没有明显的自动助力，主要依靠清晰判断与持续行动。"],
    pressure: pressure.length
      ? pressure
      : ["结构性阻力不突出，但仍要防止信息不足和执行松散。"],
    category: {
      name: category,
      focus: lens.focus,
      checks: lens.checks,
    },
    actions: [
      { label: "现在先做", text: current.copy.action },
      {
        label: "接着核对",
        text: `把“${chart.body.objects}”代表的自身条件，与“${chart.use.objects}”代表的外部条件逐项写出来，区分事实、判断和担忧。`,
      },
      {
        label: "推进时看",
        text: `${processA.copy.action} ${processB.copy.action}`,
      },
      {
        label: "出现这一信号就停",
        text: `${future.copy.risk} 若连续两次检查都没有得到新信息或真实反馈，就先暂停加码。`,
      },
    ],
    timing: {
      band: timingBand,
      pace,
      text: `动在第 ${moving + 1} 爻，变化位置属“${timingBand}”；体卦逢月令为“${season.state}”，${pace}。这里表达的是快慢倾向，不给出保证应验的具体日期。`,
      markers: [
        `体卦${chart.body.name}${chart.body.element}进入得令或得生的时段，主体行动会更省力。`,
        `当现实中出现“${chart.changedUse.objects}”相关的人、事、物时，可视作变卦信息开始显现的观察点。`,
        `第${moving + 1}爻只表示变化所处层次，不机械换算成第${moving + 1}天或第${moving + 1}月。`,
      ],
    },
    logic: [
      {
        label: "先定体用",
        text: `动爻在${moving < 3 ? "下" : "上"}卦，所以动爻所在的${chart.use.name}${chart.use.element}为“用”，未动的${chart.body.name}${chart.body.element}为“体”。体代表主体，用代表所问之事。`,
      },
      {
        label: "再看当下",
        text: `体用形成“${current.key}”。${current.copy.plain}`,
      },
      {
        label: "互卦看过程",
        text: `${chart.mutual.fullName}拆出体互${bodyMutual.name}${bodyMutual.element}与用互${useMutual.name}${useMutual.element}，分别形成“${processA.key}”和“${processB.key}”。`,
      },
      {
        label: "变卦看后势",
        text: `用卦变为${chart.changedUse.name}${chart.changedUse.element}，与原体形成“${future.key}”。因此后势判断为：${future.copy.plain}`,
      },
      {
        label: "月令校正强弱",
        text: `${season.text} 旺衰只修正承受力，不单独决定结果。`,
      },
    ],
    symbols: [
      {
        label: "体卦 · 你与根基",
        title: `${chart.body.symbol} ${chart.body.name}为${chart.body.image} · 五行${chart.body.element}`,
        text: `${bodyPosition}。卦德为“${chart.body.nature}”，常见类象有${chart.body.objects}，方位取${chart.body.direction}。解读时优先问：你现在是否真的具备这些状态？`,
      },
      {
        label: "用卦 · 事情与环境",
        title: `${chart.use.symbol} ${chart.use.name}为${chart.use.image} · 五行${chart.use.element}`,
        text: `${usePosition}。卦德为“${chart.use.nature}”，常见类象有${chart.use.objects}，方位取${chart.use.direction}。这些是联想线索，不直接等同具体人物。`,
      },
      {
        label: `动爻 · 第${moving + 1}爻`,
        title: movingLine.text,
        text: `${lineGuide} 动爻是当前最需要留意的变化点，应与实际处境逐句核对。`,
      },
    ],
    clientView: {
      headline: lead.title,
      paragraphs: [
        `简单说，这件事${score >= 0.45 ? "不是没有机会" : score <= -0.45 ? "现在阻力明显" : "还没有定局"}。你目前处在“${current.key}”的状态：${current.copy.plain}`,
        `事情中间不会一步到位。${chart.mutual.fullName}提示你一边要处理${bodyMutual.objects}所代表的自身调整，一边要面对${useMutual.objects}所代表的外部变化。`,
        `后续转成${chart.future.fullName}，关系变为“${future.key}”。所以最稳妥的做法是：${future.copy.action} 同时记住：${future.copy.risk}`,
      ],
    },
    verification: [
      `一周后回看：${lens.checks[0]}`,
      `关键节点回看：现实是否真的出现了“${chart.changedUse.objects}”相关变化？`,
      "结果出现后回看：当时哪些判断来自卦象，哪些来自自己的期待或担忧？",
    ],
    closing: `把这次判断落回现实：${lens.checks[0]} ${lens.checks[1]} 若答案仍不清楚，先不要把卦象当结论。`,
    sources: [
      {
        label: "《梅花易数》卷二 · 体用总诀",
        url: "https://zh.wikisource.org/wiki/梅花易數/卷二",
      },
      {
        label: "《梅花易数》卷三 · 断占总诀",
        url: "https://zh.wikisource.org/wiki/梅花易數/卷三",
      },
    ],
  };
}

export function meihuaMarkdown(reading) {
  if (!reading) return "";
  return `## 直白解读\n\n**${reading.verdict.title}**\n\n${reading.direct}\n\n${reading.clientView?.paragraphs?.join("\n\n") || ""}\n\n${reading.stages
    .map(
      (s) => `### ${s.label} · ${s.title}\n\n${s.text}\n\n依据：${s.evidence}`,
    )
    .join(
      "\n\n",
    )}\n\n## 为什么这样判断\n\n${reading.logic?.map((x) => `- **${x.label}**：${x.text}`).join("\n") || ""}\n\n## 卦象细读\n\n${reading.symbols?.map((x) => `### ${x.label} · ${x.title}\n\n${x.text}`).join("\n\n") || ""}\n\n## 助力与阻力\n\n助力：\n${reading.support.map((x) => `- ${x}`).join("\n")}\n\n阻力：\n${reading.pressure.map((x) => `- ${x}`).join("\n")}\n\n## 行动建议\n\n${reading.actions.map((x) => `- **${x.label}**：${x.text}`).join("\n")}\n\n## 时间节奏\n\n${reading.timing.text}\n\n${reading.timing.markers?.map((x) => `- ${x}`).join("\n") || ""}\n\n## 日后验证\n\n${reading.verification?.map((x) => `- ${x}`).join("\n") || ""}\n\n## 回到现实\n\n${reading.closing}`;
}
