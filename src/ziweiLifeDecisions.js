import { PROFESSIONAL_TOPICS } from "./ziweiTopicCatalog.js";
import {
  caseChecks,
  lifeScenes,
  lifeChecks,
  earlyOptions,
  earlyChecks,
  schoolChecks,
  schoolOptions,
  schoolTopics,
} from "./ziweiLifeScenes.js";
import { major, changes } from "./data/ziweiPlainStars.js";
import { supportScenes, changeScenes } from "./data/ziweiReadingScenes.js";
import { expression } from "./data/ziweiStarConditions.js";
import {
  starInRoom,
  combinedConditions,
  trineConditions,
} from "./ziweiStarSynthesis.js";
import { palaceTitle, natalReading } from "./ziweiPlainReading.js";

export const lifeSubjects = PROFESSIONAL_TOPICS.filter(
  (t) => t.id !== "review",
);

function calendarDay(value) {
  const parts = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T|$)/.exec(value);
  if (!parts) return null;
  const [year, month, day] = parts.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
    ? year * 10000 + month * 100 + day
    : null;
}

// Compare civil dates, not nominal astrological age or a chart's adjusted solar day.
export function lifeStage(chart, candidate, selectedDate) {
  const birth = calendarDay(candidate?.recordRangeStart || chart.solarDate);
  const today = new Date();
  const asOf = calendarDay(
    selectedDate ||
      [today.getFullYear(), today.getMonth() + 1, today.getDate()].join("-"),
  );
  if (!birth || !asOf || birth > asOf) return "unknown";
  const age = Math.floor((asOf - birth) / 10000);
  return age < 6 ? "early" : age < 18 ? "school" : "adult";
}

export function lifeTopic(id, stage) {
  const topic = lifeSubjects.find((t) => t.id === id) || lifeSubjects[0];
  const { title, lenses, options } = lifeScenes[topic.id];
  if (stage === "adult") return { ...topic, title, lenses, options };
  const [name, activity, prompts] = schoolTopics[topic.id];
  const early = stage === "early";
  return {
    ...topic,
    name,
    title: early ? "照护孩子时，先看当下的需要" : activity,
    options: stage === "unknown" ? [] : early ? earlyOptions : schoolOptions,
    lenses: Object.fromEntries(
      topic.palaces.map((name, i) => [
        name,
        early
          ? ["孩子当下的反应", "照护者的观察", "需要的支持", "下次怎么做"][i]
          : prompts.split("|")[i],
      ]),
    ),
  };
}

const names = (stars) =>
  stars
    .map(
      (s) =>
        s.name +
        (s.brightness ? "（" + s.brightness + "）" : "") +
        (s.mutagen ? "生年化" + s.mutagen : ""),
    )
    .join("、");
const localStars = (p) => [...p.majorStars, ...p.supportStars];
const contains = (p, ...stars) =>
  stars.every((name) => localStars(p).some((s) => s.name === name));
const isWeak = (s) => ["不", "陷"].includes(s.brightness);
const isEase = (s) => ["庙", "旺"].includes(s.brightness);
const firstSentence = (text) => text?.match(/^.*?[。？！]/)?.[0] || text || "";

function facts(chart, p) {
  const opposite = chart.palaces.find(
    (q) => q.branchIndex === (p.branchIndex + 6) % 12,
  );
  const local = names(localStars(p)),
    empty = !p.majorStars.length;
  const reference = empty
    ? "对宫" + palaceTitle(opposite.name) + "借看" + names(opposite.majorStars)
    : "";
  const source = empty
    ? (local ? "本宫无主星，有" + local : "本宫无主辅星") + "。" + reference
    : local;
  const label = palaceTitle(p.name);
  return {
    branch: p.branchIndex,
    palace: label,
    source,
    physical:
      label +
      (p.ganzhi ? " · " + p.ganzhi : "") +
      (p.isBody ? " · 身宫" : "") +
      "　" +
      source,
  };
}

// The physical location owns a star's transformations, grade and any
// co-location rule. A borrowed star only supplies a possible direction.
function observation(p, specific) {
  const direct = localStars(p);
  const changed = direct.find((s) => s.mutagen);
  const caution = p.supportStars.find((s) => s.type === "tough");
  const modifier = caution || p.supportStars[0];
  const primary =
    p.majorStars.find(isWeak) || p.majorStars.find(isEase) || p.majorStars[0];
  const pair = combinedConditions(p)[0];
  const line = specific
    ? firstSentence(pair)
    : pair ||
      [
        primary && firstSentence(starInRoom(primary, p.name)),
        modifier &&
          modifier.name +
            "提醒你，" +
            supportScenes[modifier.name][p.name] +
            "。",
      ]
        .filter(Boolean)
        .join("");
  const timing = primary && expression(primary);
  const change = changed
    ? changed.name +
      "生年化" +
      changed.mutagen +
      "，" +
      (changeScenes[changed.name + changed.mutagen] || changes[changed.mutagen])
    : "";
  const note =
    change || (timing ? primary.name + "在这里，" + timing + "。" : "");
  if (specific) {
    if (!line && !note && modifier)
      return (
        modifier.name + "提醒你，" + supportScenes[modifier.name][p.name] + "。"
      );
    return (line || "") + note;
  }
  return (line || "本宫没有主辅星，先用实际经历检验对宫提供的角度。") + note;
}

// These are checks one can actually perform. They are not traditional
// quotations or predictions. The same star may suggest a different test for
// a different decision. No clock, age or current event is inferred from it.
const overview = {
  self: [
    "想想最近一次答应帮忙。临时任务来了，自己的计划挪到了什么时候？",
    "对照一次你在熟人面前做的选择和一次初到新环境的选择。哪一步有别人帮忙？",
    "回想在家里和在陌生团队里各一次分歧，看看你在哪边更敢说出自己的选择。",
  ],
  career: [
    "找一周的任务记录，哪几次临时接手打断了原本最重要的工作？",
    "请同事挑一份你做过的交付，指出哪一步别人已能照着做。",
    "挑一次做得投入的工作，记下哪件事由你决定、哪一步必须等人批准。",
  ],
  business: [
    "试算一次有人临时退出的情况，谁能接手交付，损失由谁承担？",
    "用一张小单检验分工，先写清报价权和退款责任，再看谁能独立交付。",
    "各写下最想交付给客户的东西，比较两人对第一笔订单的期待。",
  ],
  money: [
    "翻出最近一次计划外支出，扣掉它以后，上月还剩多少可以动用的钱？",
    "对一遍工资单和到账记录，把一次性补贴和固定收入分开。",
    "先排出未来一个月的到款和付款日期，看看哪几天最紧。",
  ],
  romance: [
    "回想一次临时取消的约会，两个人有没有机会说完各自的感受？",
    "想想上次相处最愉快的片刻，哪些期待是双方都直接表达过的？",
    "想想最近一次愉快的相处，试着说清自己想继续的是哪一部分。",
  ],
  marriage: [
    "选一次临时加班的晚上，谁承担了额外的家务或照护？",
    "把双方各自做过的家务写到一起，看看有没有遗漏安排和收尾。",
    "各挑一件希望下周重新分配的事情，听听彼此的理由。",
  ],
  relationship: [
    "试着分开写一件争执中的事实和你的推测，只向对方核实一件事。",
    "把自己的理解复述给对方，留一个能被纠正的地方。",
    "从对方实际说过的一句话开始核实，单人命盘不能替另一人表态。",
  ],
  study: [
    "挑一次时间不够的练习，把没学会、被打断和来不及分开统计。",
    "拿最近一道错题请人听一遍解题过程，找到第一处说不清的步骤。",
    "用同样长的两段时间试两种复习方法，第二天不看笔记各做一次。",
  ],
  move: [
    "试算一次改签或延期，把多住几天和往返的费用也写上。",
    "找一位住在当地的人，问清同一路线平日和周末的区别。",
    "挑一个普通工作日，把交通、住宿和能求助的人逐一写清。",
  ],
  home: [
    "对照最近一次搬家预算和实付账单，圈出最容易漏算的一笔费用。",
    "核对一份租约或维修清单，遇到问题时谁负责联系、谁承担费用？",
    "把通勤、每月总支出和安静程度排个序，挑两项实地核对。",
  ],
  family: [
    "找过去一周临时替人接手的一次照护，和家人商量一个备用人选。",
    "请家人各说出一项自己愿意固定接手的事，再一起排一次班。",
    "先问本人最需要哪种帮助，再看家里谁能固定接手一次。",
  ],
  health: ["今天给自己留一段不接任务的空档，身体不适请及时就医。"],
  dispute: [
    "把临时修改的内容与原始约定对照，圈出未经双方确认的部分。",
    "找出双方最后一次共同确认的版本，把交付和验收记录并排核对。",
    "写下双方认可和仍有分歧的事项，先确认下一次沟通的负责人。",
  ],
};

function overviewAction(id, p) {
  // Choose the most useful test first. Only stars physically present in
  // this palace can shift the emphasis to friction or available support.
  if (id === "health") return overview[id][0];
  const actual = localStars(p);
  const friction = actual.some(
    (s) => s.mutagen === "忌" || s.type === "tough" || isWeak(s),
  );
  const support =
    actual.some((s) => s.mutagen === "科" || s.mutagen === "禄") ||
    p.supportStars.length;
  return overview[id][friction ? 0 : support ? 1 : 2];
}

// Specific probes take precedence over broad traits. The general conditional
// lenses below are suppressed once the user rejects them.
function situation(topic, option, focus, rooms) {
  const guide = { option, reason: "", counter: "" };
  if (option?.id === "mentor" && contains(focus, "天梁")) {
    if (contains(focus, "文昌"))
      return {
        reason:
          "天梁与文昌同宫，可把经验写成带教步骤。先分清教会新人和替新人重做。",
        counter: "若已有退回修改和复盘的流程，就放下代做的担心。",
        option: {
          ...option,
          ask: "你能制定验收标准，把不合格的作业退给新人修改吗？",
          yes: "试带一次，按清单示范，再让新人独立交付一次。",
          no: "请主管讲一次返工由谁收尾，再谈能减掉哪些原任务。",
        },
      };
    if (contains(focus, "地空", "火星"))
      return {
        reason: "天梁同见地空、火星，带教时先核对答应的支援能否赶上临时工单。",
        counter: "若几乎没有紧急任务，就不用把救火当成转岗的主要代价。",
        option: {
          ...option,
          ask: "培训期间突发工单有人轮值、有人能增援吗？",
          yes: "查看上周排班，约定两段不被打断的带教时间。",
          no: "先问清夜间值班、补偿和任务上限，再讨论接多少新人。",
        },
      };
  }
  if (
    option?.id === "deposit" &&
    contains(focus, "地劫") &&
    contains(rooms.get("财帛"), "文曲", "擎羊")
  ) {
    return {
      ...guide,
      reason:
        "田宅见地劫，财帛有文曲、擎羊。先核对交接时没说清的费用，别预设一定会被扣款。",
      counter: "若金额已经双方确认，就只追踪转账日期。",
    };
  }
  if (topic.id === "health")
    return {
      ...guide,
      reason: "身体情况要看本人感受和专业评估。这里仅整理作息与求助安排。",
      counter: "若有持续不适，请及时就医。",
    };
  const actual = localStars(focus);
  const changed = actual.find((s) => s.mutagen);
  const modifier =
    focus.supportStars.find((s) => s.type === "tough") || focus.supportStars[0];
  const star = focus.majorStars.find(isWeak) || focus.majorStars[0];
  const lens = palaceTitle(focus.name);
  const pair = combinedConditions(focus)[0];
  if (pair)
    return {
      ...guide,
      reason: lens + "里，" + firstSentence(pair),
      counter: "若最近一次实际经历相反，就以那次的分工和条件为准。",
    };
  if (changed)
    return {
      ...guide,
      reason:
        lens +
        "的" +
        changed.name +
        "生年化" +
        changed.mutagen +
        "。" +
        (changeScenes[changed.name + changed.mutagen] ||
          changes[changed.mutagen]),
      counter: {
        禄: "若没有具体回应，别把兴趣当作承诺。",
        权: "若决定权在别人手里，先问清自己能做哪一步。",
        科: "若没有得到实际反馈，就先核实评价标准。",
        忌: "若这件事已经交代清楚，不必反复查证。",
      }[changed.mutagen],
    };
  if (modifier)
    return {
      ...guide,
      reason:
        lens +
        "有" +
        modifier.name +
        "，可以留意这件事是否发生过。" +
        supportScenes[modifier.name][focus.name] +
        "。",
      counter:
        modifier.type === "tough"
          ? "若已有办法处理这个状况，无须把它当作阻碍。"
          : "若这项支持还没落实，就按现有条件来安排。",
    };
  if (star)
    return {
      ...guide,
      reason:
        lens +
        "的" +
        star.name +
        "，可从「" +
        major[star.name][0] +
        "」理解。" +
        (expression(star) || major[star.name][1]) +
        "。",
      counter: isWeak(star)
        ? "换到熟悉、有支持的环境再看，费力的表现未必一样。"
        : "若实际角色限制了这种做法，先看角色要求。",
    };
  return {
    ...guide,
    reason: lens + "没有主辅星，先对照现实情况，再参考对宫的角度。",
    counter: "借看的主星仍属对宫，不单凭它下判断。",
  };
}
const danger =
  /家暴|暴力|殴打|人身威胁|自残|自杀|轻生|不想活|胸痛|呼吸困难|大出血|失去意识/;
const clinical =
  /确诊|诊断|什么病|哪种病|得病|生病吗|治病|用药|换药|停药|吃什么药|病名|怎么治|能治好|寿命|活多久|绝症|癌症|死亡|怀孕|生男生女/;
const noForecast =
  /会出轨|出轨了?吗|能赢官司|稳赚|必涨|必赚|中奖号码|买哪只股票/;

function boundary(question) {
  if (danger.test(question))
    return "遇到人身危险或急症时，先到安全处并尽快联系当地急救、警方或可信赖的支持人员。不要等待排盘结果。";
  if (clinical.test(question))
    return "生辰资料不能判断健康、生育或寿命。请向有资质的医护人员说明情况，不要据此更改治疗。";
  if (noForecast.test(question))
    return "无法从命盘确认他人的行为、法律结果或投资收益。请以可核实的事实和相应的专业意见为准。";
  return "";
}

function restrictedNote(topic, stage, role) {
  if (stage === "early")
    return "这里由照护者观察孩子真实的反应，不用星曜给孩子定性。";
  if (stage === "school")
    return role === "other"
      ? "让孩子先说，陪伴者先听。"
      : "以学习、同伴和生活中的真实经历作参考。";
  if (stage === "unknown") return "";
  if (role === "other" && topic.id !== "health")
    return "不凭一张盘替别人作决定。";
  if (topic.id === "health") return "不凭星曜判断疾病，如有不适请及时就医。";
  if (topic.id === "dispute" || topic.id === "home")
    return "权益和期限以有效约定及当地规则为准，有争议可咨询专业人士。";
  if (
    topic.id === "relationship" ||
    topic.id === "romance" ||
    topic.id === "marriage"
  )
    return "另一方的想法只能由本人确认，尊重拒绝和暂停的意愿。";
  return "";
}

function outline(chart, focus, restrained, portrait) {
  const sides = [4, 8, 6].map((n) =>
    chart.palaces.find((p) => p.branchIndex === (focus.branchIndex + n) % 12),
  );
  const actual = localStars(focus);
  const borrowed = !focus.majorStars.length;
  const body = chart.palaces.find((p) => p.isBody);
  return {
    anchor: palaceTitle(focus.name),
    local: actual.length
      ? names(actual) + (borrowed ? "，本宫无主星" : "")
      : "无主辅星",
    body: body ? palaceTitle(body.name) : "",
    reference: borrowed ? names(sides[2].majorStars) : "",
    linked: sides.map((p, i) => ({
      role: i === 2 ? "对宫" : "三合",
      label: palaceTitle(p.name),
      branch: p.branchIndex,
      stars: names(localStars(p)) || "无主辅星",
    })),
    synoptic: restrained ? "" : trineConditions(chart, focus),
    mirror: portrait?.together || "",
  };
}

// The view and the review button share one result. Unconfirmed choices yield
// two distinct next steps. A rejected reading cannot silently reappear in a
// saved review, a secondary tile or a different school's interpretation.
export function readLifeDecision(chart, context = {}) {
  const {
    topicId = "self",
    candidate,
    selectedDate,
    role = "self",
    answer = "",
    sceneId,
    rejected = false,
  } = context;
  const question = String(context.question || "").trim();
  const stage = lifeStage(chart, candidate, selectedDate);
  const topic = lifeTopic(topicId, stage);
  const chosen =
    sceneId === undefined
      ? topic.options.find((x) => x.match.test(question))
      : topic.options.find((x) => x.id === sceneId);
  const rooms = new Map(chart.palaces.map((p) => [p.name, p]));
  const focus = rooms.get(chosen?.focus || topic.palaces[0]);
  const safety = boundary(question);
  const blocked =
    safety ||
    (stage === "unknown"
      ? "请核实出生记录，选择出生当日或之后的有效日期再看生活情境。"
      : "");
  const restricted =
    !!blocked ||
    rejected ||
    stage !== "adult" ||
    topic.id === "health" ||
    role === "other";
  const original =
    stage === "adult" && !blocked && role !== "other"
      ? situation(topic, chosen, focus, rooms)
      : { option: chosen, reason: "", counter: "" };
  // Retain the practical scenario when discarding the chart-specific probe.
  const option = blocked ? undefined : rejected ? chosen : original.option;
  const response = option && ["yes", "no"].includes(answer) ? answer : "";
  const neutral =
    stage === "early"
      ? "留意一次照护前后，孩子的需要有没有变化。"
      : stage === "school"
        ? topic.title + "，选一个自己可以试的小步骤。"
        : "先选一个更贴近你的情境，再核对现实条件。";
  const lead =
    blocked ||
    (rejected
      ? "已撤下这条解读。下方只保留盘面位置和现实条件，实际经历优先。"
      : role === "other"
        ? "先把主动权交给本人。询问最近一次具体经历，听听对方希望得到什么帮助。"
        : stage === "adult"
          ? original.reason
          : neutral);
  const counter =
    blocked || rejected || stage !== "adult" ? "" : original.counter;
  const title = blocked
    ? safety
      ? "先照顾眼前的需要"
      : "确认这一年的年龄"
    : option
      ? option.ask
      : topic.title;
  let action =
    blocked ||
    (!option
      ? stage === "adult"
        ? restricted
          ? lifeChecks[topic.id][focus.name]
          : overviewAction(topic.id, focus)
        : topic.id === "health"
          ? "有不适时及时告诉可信赖的大人，必要时请医生帮忙。"
          : "挑一次最近的经历，和家人说说最想保留或改变的一个细节。"
      : response
        ? option[response]
        : "如果是，" + option.yes + "如果还没有，" + option.no);
  if (!blocked && role === "other" && stage !== "early")
    action = "先问本人愿不愿意一起核对。" + action;
  const portrait =
    !restricted && topic.id === "self" ? natalReading(chart) : null;
  const contextual =
    stage === "adult" && option ? caseChecks[topic.id + "." + option.id] : null;
  const rows = topic.palaces.map((name, i) => {
    const p = rooms.get(name);
    const fact = facts(chart, p);
    const [heading, check] = contextual?.[name] || [
      topic.lenses[name],
      stage === "adult"
        ? lifeChecks[topic.id][name]
        : stage === "early"
          ? earlyChecks[i]
          : schoolChecks[name],
    ];
    const body = restricted ? check : observation(p, contextual) + check;
    return { ...fact, heading, text: body };
  });
  const frame = outline(chart, focus, restricted, portrait);
  const note = blocked ? "" : restrictedNote(topic, stage, role);
  const basis = blocked
    ? "仅按现实安全需要处理。"
    : (role === "other" ? "陪家人看。" : "") +
      (rejected ? "已撤下盘面推测。" : "") +
      "本命 · " +
      rows.find((r) => r.branch === focus.branchIndex).physical +
      (response
        ? "。已答「" +
          option.ask +
          "」" +
          (response === "yes" ? "是" : "还没有")
        : "");
  return {
    topic,
    stage,
    option,
    response,
    question,
    title,
    action,
    rows,
    frame,
    lead,
    counter,
    portrait,
    note,
    rejected,
    blocked,
    restricted,
    review: {
      title: topic.name + (option ? " · " + option.label : ""),
      question: question || title,
      action,
      basis,
    },
  };
}
