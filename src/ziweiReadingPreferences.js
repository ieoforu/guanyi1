// Product questions, never attributed to a school. Each pair is a filter on
// physical routes only. The role selector has a separate source requirement.
export const liangTopics = Object.freeze([
  ['性格与能力','命宫','福德','在熟悉和陌生任务里，你都用同一种办法做决定吗？','熟练表现可能来自重复训练。'],
  ['事业与职业','官禄','命宫','谁能定目标、调资源和签字？','任务变多也可能只是临时补位。','事业成就'],
  ['财富与收入','财帛','官禄','把约定报酬、实际到账和可支配结余分开核对。','账面增长可能还没有兑现。','后天财产'],
  ['婚姻与感情','夫妻','命宫','在时间和开支上，双方各自答应了什么？','单人盘不能代替另一方的意愿。'],
  ['学业与考试','父母','命宫','比较模考失分、复习节奏和报名条件。','有学习机会也可能还缺资格。','读书学历'],
  ['房产与居住','田宅','财帛','先核对资金来源、产权和长期月供。','家人愿意帮忙不等于资金已到位。','置产资金'],
  ['家庭与六亲','田宅','父母','日常照护、经济支持和重大决定分别由谁承担？','偶尔帮忙和持续承诺需要分开。','家道背景'],
  ['合作与人际','交友','命宫','合作时谁交付、谁验收、谁有退出权？','熟人介绍不能代替合作条款。'],
  ['迁移与出国','迁移','命宫','核实异地岗位、居留手续与生活成本。','短期出差和长期定居的条件不同。'],
  ['健康象义','疾厄','福德','仅作传统文化中的起居与休息话题。','不能用于诊断、寿命推断或医疗决定。'],
  ['创业与经营','官禄','交友','核对客户来源、分工和现金流能支撑多久。','有订单也可能面临账期压力。'],
  ['兴趣与精神需求','福德','命宫','哪些活动在没人评价时你仍愿意持续？','短期新鲜感和稳定兴趣需分开。'],
].map(([name,from,to,check,limit,question])=>Object.freeze({name,from,to,check,limit,question})));

export const lifeStages = Object.freeze({
  不指定:'仅核对可观察的变化，不假定年龄、身份或经历。',
  儿童:'可以请照护者记下孩子在无人提醒时会主动做的事。',
  学生:'回想一次课程或社团项目，哪些事由你自己决定，哪些需要老师确认？',
  职场新人:'试用期里，带教交给你的任务有多少允许独立决定？可以对照试用目标和转正要求。',
  成熟职场:'对照岗位说明和预算权限，看看代理期间的权限能否保留。',
  创业者:'可以分别列出公司的现金流和自己的收入，核对股权对应的经营权限。',
  自由职业:'回想最近的一次交付，客户验收后多久才付清尾款？',
  退休人士:'可以从自己的时间安排、兴趣和家庭分工看起。',
});

export function modernReading(topic,stage) {
  if (!topic || !Object.hasOwn(lifeStages,stage)) return null;
  if (topic.name==='健康象义') return topic.check+topic.limit;
  if (stage==='儿童' && !['性格与能力','学业与考试','兴趣与精神需求','家庭与六亲'].includes(topic.name))
    return '该专题的成人情境不适用于儿童。'+lifeStages[stage];
  if (stage==='退休人士' && ['事业与职业','财富与收入'].includes(topic.name))
    return lifeStages[stage]+'先确认实际参与的工作或收入来源。';
  const check=topic.check+topic.limit;
  if(stage==='不指定')return check;
  if(stage==='自由职业' && topic.name==='房产与居住')
    return '如果项目验收后尾款晚到一个月，现有结余还能负担房租或月供吗？'+topic.limit;
  const work=['事业与职业','财富与收入','创业与经营','合作与人际'].includes(topic.name);
  if(work || ['学生','儿童','退休人士'].includes(stage))return lifeStages[stage]+check;
  const scene={职场新人:'入职适应期',成熟职场:'工作稳定后',创业者:'业务忙碌时',自由职业:'项目密集时'}[stage];
  return scene+'，哪些个人安排最容易被挤掉？'+check;
}
