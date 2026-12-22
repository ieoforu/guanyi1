import {indexLiangFacts} from './ziweiLiangCatalog.js';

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

export function readLiangTopic(ref,name) {
  const topic=liangTopics.find(t=>t.name===name);
  if(!topic||ref.status!=='ready') return {status:'held',reason:ref.reason||'请选择专题。',rows:[]};
  const {from,to}=topic;
  const rows=indexLiangFacts(ref).filter(({edge:e})=>e.from===from||e.from===to&&e.to===from||e.from==='生年'&&e.to===from);
  const links=rows.filter(({edge:e})=>e.from===from&&e.to===to||e.from===to&&e.to===from);
  const sameStar=links.filter(({edge:e},i)=>links.some(({edge:b},j)=>i!==j&&e.star===b.star&&e.to===b.to));
  return {topic,rows,links,sameStar,status:links.length?'linked':'no-direct',
    summary:links.length?links.map(({edge:e})=>e.from+'的'+e.star+'化'+e.kind+'入'+e.to).join('，')+'。':
      '按张世贤教学表，'+from+'与'+to+'之间未见直接宫干飞化。不能据此排除现实联系。'};
}
