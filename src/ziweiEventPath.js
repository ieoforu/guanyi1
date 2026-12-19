import {ZIWEI_EVENT_TOPICS} from './ziweiEventTopics.js';
import {collectZiweiQuestionStageTimes} from './ziweiQuestionStageScope.js';
import {palaceCheck} from './ziweiReadingLens.js';
import {positionRole} from './ziweiReadingPlan.js';

// Each row has an observable endpoint, an earlier look-alike and a
// disconfirming check. Document choice is independent of star placement.
const paths={
  promotion:['正式晋升','官禄','财帛','原职级、目标职级和本次评审批次','临时带组、增加权限、口头提名','职级变更文件与生效日','临时带组也会改变职责。职级、职责和薪酬可能分别变化，先查人事记录。'],
  offer:['书面录用','官禄','父母','目标公司、岗位与招聘批次','终面通过、谈薪或口头意向','雇主发出的正式录用通知及接收日期','用人部门认可后仍可能缺编制或预算，先确认书面条件和有效期。'],
  onboard:['实际入职','官禄','迁移','签约主体、工作地点与约定入职日','接收录用、背调通过或签合同','报到凭据、实际到岗日与用工主体','入职批次调整可能延后报到，先分开约定日和实际到岗日。'],
  resign:['工作变动','官禄','迁移','原雇主、变更方式与目标日期','提出离职、交接或更换团队','离职证明、合同终止记录或新雇主入职记录','同一雇主内部调岗时不能算换雇主。请分别确认离职和入职。'],
  raise:['薪酬变化','财帛','官禄','原固定薪酬、币种、税前税后与周期','调薪申请、一次性奖金或补发','变更文件、同口径工资单与生效日','先排除工时和奖金变化，再比较两期固定薪酬。'],
  'salary-payment':['薪酬到账','财帛','官禄','工资所属月份、应发和应到账净额','工资条、付款申请或发放通知','工资到账流水、付款方和实际日期','补发会跨月，分开发放通知、部分收取与足额到账。'],
  payment:['实际回款','财帛','交友','合同主体、应收额、到期日和余额','开票、验收或对方提交转账截图','银行入账日、凭据和该笔累计实收额','分期、冲抵和退回可能改变余额。逐笔核对是否达到约定标准。'],
  relationship:['确认恋爱关系','夫妻','命宫','双方希望建立的关系与边界','主动联系、邀约或见面增加','双方明确表达并共同确认的关系状态','保持联系也可能出于友谊。用双方表述核对，尊重拒绝和隐私。'],
  reunion:['恢复关系','夫妻','福德','之前结束的关系和这次想恢复的内容','重新联系、见面或道歉','双方对恢复关系和边界的明确共识','恢复沟通不代表恢复承诺。分开确认双方意愿及原分歧是否解决。'],
  marry:['婚姻阶段','夫妻','田宅','这次所问的是订婚、登记还是婚礼','共同出行、见家长或讨论住房','双方明确约定、登记凭据或仪式记录，依所选阶段核实','订婚、领证、共同居住可发生在不同日期。只核对事先选定的阶段。'],
  exam:['考试与入学','官禄','父母','考试批次、科目与所问的阶段','模拟成绩、进入面试或口头反馈','对应批次成绩、正式名单或注册凭据','过线、录取和入学要分开。先查本阶段的正式门槛和最终公示。'],
  move:['迁移安排','迁移','田宅','迁往地点、手续类型和计划日期','递件、审批进度或交通预订','相应批复、领证记录、行程或入住凭据','获批后仍可能没有成行。按所问环节区分批准、领取、出发和安顿。'],
  home:['房产阶段','田宅','财帛','目标房屋、合同主体与约定节点','口头承诺、意向金或审批进度','合同、放款流水、登记结果或验收凭据','贷款审批、放款、过户、交付与入住可能不同步。核对合同条件和实际日期。'],
  'family-communication':['家庭沟通','子女','父母','需要沟通的家庭成员与具体问题','获得回复或同意会面','是否完成对话、达成具体共识或落实安排','恢复联系不代表已经达成共识，分开记录每个人的原话和实际行动。'],
  'family-care':['家庭照护','子女','父母','照护对象、可用时间与分工范围','提出计划、承诺补位或排出班表','实际交接时间、执行次数或照护记录','短期代班不能说明长期分工可持续，先找出下一次谁接手。'],
  'family-support':['家庭资助','财帛','父母','资助人、额度、用途与是否需要偿还','答应资助或讨论额度','明确约定、付款记录与实收金额','借款、赠与和代付分别核对，不把口头承诺列作可动用资金。'],
  'business-start':['经营启动','官禄','财帛','经营主体、产品与计划开业日期','形成计划、筹资或开始试运营','登记结果、正式开业记录或首笔实际交易','注册成立和有客户付费是两个节点，不能据此推断后续盈利。'],
  partnership:['合伙建立','交友','财帛','参与人、约定出资、分工和退出条款','口头同意、递交意向或草拟合同','签署版本、实缴凭证或实际交付记录','签约不能替代实缴。分别核对权限、资金和兑现责任。'],
  'business-performance':['经营收支','财帛','官禄','统计期间、确认收入规则和成本范围','订单量、平台流水或开票额增长','账簿、成本凭据与净利润或现金流对账','收款与收入确认可能跨期。先剔除融资、退款和预收，再核算盈亏。'],
  'business-exit':['经营退出','交友','财帛','退出主体、股权与结算条件','同意退出、口头估价或移交工作','协议、变更登记与结算入账凭据','解除管理职责可能仍有股权或未结款，按所问节点核实。'],
};

export function eventsFor(topicId){
  return Object.entries(paths).filter(([id])=>ZIWEI_EVENT_TOPICS[id]?.includes(topicId)&&topicId!=='health')
    .map(([id,[name]])=>({id,name}));
}

export function eventReading({chart,topic,id,interpretation}){
  if(!eventsFor(topic.id).some(e=>e.id===id))return null;
  const [name,main,related,basis,signal,proof,counter]=paths[id];
  const get=label=>chart.palaces.find(p=>p.name===label);
  const anchor=get(topic.palaces[0]),focus=get(main),link=get(related);
  if(!focus||!link||!anchor)return null;
  const route=p=>{
    const marks=[...p.majorStars,...p.supportStars].filter(s=>s.mutagen).map(s=>s.name+'化'+s.mutagen);
    return {name:p.name,subject:palaceCheck(p.name).subject,role:positionRole(anchor,p),marks,
      stars:p.majorStars.map(s=>s.name).join('、')||'无十四主星'};
  };
  const phases=interpretation?.needsEventDefinition?collectZiweiQuestionStageTimes(interpretation).filter(s=>s.parentEventId===id):[];
  const stages=interpretation?.definitionReview?.rows?.find(row=>row.id===id)?.questionStages||[];
  const stage=phases.length===1?phases[0].label:!phases.length&&stages.length===1?stages[0]:'';
  return {id,name,basis,signal,proof,counter,stage,main:route(focus),related:route(link),anchor:anchor.name};
}

// Do not turn a prior step, a checkbox, or a chart placement into an event.
// No free text, salary, private messages or third-party records are collected.
export function reconcileEvent(event,{basis,material,comparison}){
  if(!basis)return {key:'basis',text:'先确定'+event.basis+'。后面的迹象暂时不能确认结果。'};
  if(material==='signal')return {key:'signal',text:'目前只能记为过程有进展。下一步核对'+event.proof+'。'};
  if(material!=='record')return {key:'unknown',text:'资料不足，保留未决。没有拿到材料也不能算作未发生。'};
  if(comparison==='outside')return {key:'outside',text:'材料超出原期限或对应其他对象，请单列，不计入原来的结果。'};
  if(comparison==='different')return {key:'different',text:'有记录，但尚未达到约定标准。请保留反例，等观察期结束再核实最终结果。'};
  if(comparison==='same')return {key:'same',text:'你确认材料符合对象、期限和标准。只确认这一步，不外推下一阶段，也不计入预测成绩。'};
  return {key:'review',text:'请把对象、发生日期和标准逐项对照。仍有疑问时保留未决。'};
}
