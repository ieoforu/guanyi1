import {
  ZIWEI_REPRODUCTION_TRANSFORMATIONS as wang,
  ZIWEI_SOFTWARE_TRANSFORMATIONS as software,
} from "./data/ziweiTransformations.js";

// One chart, separate reference tables. A comparison must never mutate its options.
export function lineageNote(chart) {
  const year = chart?.chineseDate?.[0];
  if (!software[year] || !wang[year]) return "";
  const lookup = (name) => {
    const star = [...chart.majorStars, ...chart.supportStars].find(
      (s) => s.name === name,
    );
    return (
      name +
      (star ? "在" + star.palace + "（" + star.branch + "）" : "，落点待核")
    );
  };
  if (software[year][2] === wang[year][2])
    return year + "年两套可选四化表取星一致。";
  const all = year === "壬" ? "天府" : software[year][2];
  return (
    year +
    "年化科取法有分歧。软件表取" +
    lookup(software[year][2]) +
    "，王氏网络转录表取" +
    lookup(wang[year][2]) +
    "。《紫微斗数全书》卷二所核转录为" +
    all +
    "。只按你所选的表排盘，其余仅作对照。"
  );
}
export function chartAgreement(candidates) {
  if (!Array.isArray(candidates) || candidates.length < 2) return null;
  const fields = [
    ["命宫", (c) => c.life],
    ["身宫", (c) => c.body],
    ["五行局", (c) => c.fiveElementsClass],
    ["命主", (c) => c.soul],
    [
      "命宫实坐主星",
      (c) =>
        c.majorStars
          .filter((s) => s.palace === "命宫")
          .map((s) => s.name)
          .sort()
          .join("、") || "无主星",
    ],
    [
      "生年四化",
      (c) =>
        [...c.majorStars, ...c.supportStars]
          .filter((s) => s.mutagen)
          .map((s) => s.name + "化" + s.mutagen)
          .sort()
          .join("、"),
    ],
  ];
  const shared = [],
    diff = [];
  for (const [name, read] of fields) {
    const values = new Set(candidates.map((c) => read(c.chart)));
    if (values.size === 1) shared.push(name);
    else diff.push(name);
  }
  return { shared, diff };
}
export function calendarConflict(date, options) {
  // A 23:00 birth may use the next lunar day. Check each candidate separately.
  const advance =
    options?.timeIndex === 12 && options.config?.dayDivide === "forward";
  return advance
    ? date >= "2057-09-27" && date <= "2057-10-26"
    : date >= "2057-09-28" && date <= "2057-10-27";
}
export const liangForTopic = (id) =>
  ({
    self: "性格与能力",
    career: "事业与职业",
    business: "创业与经营",
    money: "财富与收入",
    romance: "婚姻与感情",
    marriage: "婚姻与感情",
    relationship: "合作与人际",
    study: "学业与考试",
    move: "迁移与出国",
    home: "房产与居住",
    family: "家庭与六亲",
    health: "健康象义",
    dispute: "合作与人际",
  })[id] || "事业与职业";
const focus = {
  命宫: "自己的选择",
  福德: "精力与感受",
  父母: "长辈或制度要求",
  田宅: "居住与家庭安排",
  官禄: "职责与交付",
  迁移: "外部环境",
  财帛: "收付款",
  交友: "合作约定",
  夫妻: "双方的承诺",
  疾厄: "休息安排",
};
const prompts = {
  禄: "谁提供帮助，后来是否真的拿到？",
  权: "谁能决定，谁承担责任？",
  科: "能拿出哪份记录让双方确认？",
  忌: "哪一步反复卡住，换个条件还会这样吗？",
};
export function routeObservation(reading, stage, housing = "") {
  const topic = reading?.topic;
  if (!topic || reading.status === "held") return "";
  if (topic.name === "健康象义")
    return "这里只核对作息和照护资源。有不适请咨询医疗专业人员。";
  if (stage === "儿童")
    return "由照护者记录一次学习或作息中的变化，不从这条路径推断孩子今后的职业和关系。";
  const actions = reading.links.map(
    ({ edge }) =>
      edge.from +
      "的" +
      edge.star +
      "化" +
      edge.kind +
      "入" +
      edge.to +
      "。从" +
      focus[edge.from] +
      "看" +
      focus[edge.to] +
      "，" +
      prompts[edge.kind],
  );
  if (!actions.length)
    return "这两宫没有直接连线。先照实际记录核对，不从其他专题借一条解释。";
  const closing =
    housing === "utility"
      ? "查清本期读数中哪些发生在交房以前，不能据此认定费用由谁承担。"
      : housing === "deposit"
        ? "对照交接凭证、约定退款日和实际到账日，不据此判断房东动机。"
        : "若事实不支持，就放下这条假设。";
  return [...new Set(actions)].join("") + closing;
}
