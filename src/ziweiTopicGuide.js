import {transformationQuestions} from './ziweiReadingLens.js';
import {describeReadingPalace} from './ziweiLifeReading.js';
import {reviewZiweiQuestionContext} from './ziweiQuestionContext.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';

// Each practical check has an observable and a rival explanation. These
// prompts are editorial applications, not additional traditional doctrines.
const applications={
  self:['哪些选择是你自己反复作出的？','找出三件可以自由决定的事，比较你怎么开始、在哪里停下来。','如果换了团队做法就变了，先核对规则和激励。'],
  career:['责任变大，权限也跟上了吗？','把近两次交付与你的岗位说明并排，核对谁定目标、谁签字、谁承担结果。','若只在临时补位时负责，优先考虑人手不足。'],
  business:['业务能不能独立运转？','把一笔订单的获客、交付、分账、实际回款和退出责任写清楚。','靠创始人垫付或一次人情订单维持的现金流，不能证明模式可持续。'],
  money:['账面增长有多少变成了可用资金？','从银行流水中分开劳动收入、借入款、一次性收入和固定支出，比较三个月的净变化。','如果差额来自借款或把下月款项提前收了，长期收入可能没有增长。'],
  romance:['互动有明确的双向回应吗？','回看最近三次邀约，分开记录谁提出、谁落实，以及双方怎样描述关系。','礼貌回应、工作需要和主动约会可能看起来相似。先听对方自己的表述。'],
  marriage:['承诺和实际分工是否一致？','各自写下未来一个月的家庭分工和费用，再对照完成的事项。','工作排班和照护压力也会改变相处频率，应先问清原因。'],
  relationship:['两人对同一件事有相同的预期吗？','各自记录一次分歧中的约定、行动和可以接受的结果，再交换核对。','如果澄清信息后分歧消失，先修正沟通流程。单人盘不能代替另一人的回答。'],
  study:['学习投入在哪一环转成了成绩？','用两套难度相近的限时题，比较知识错误、审题失误和时间不足各占多少。','换了题型或评分标准，分数的变化就难归因于学习方法。'],
  move:['换环境后，什么条件会真正改变？','比较两地税后收入、通勤、住房和可获得的支持，另列资格与手续期限。','如果同一岗位在原地也能得到这些条件，差异可能来自岗位而非地点。'],
  home:['这套居住安排能维持多久？','列出首付或押金、固定月付、维修、通勤及可动用存款，试算收入中断一个月的情形。','签约和交付之间仍有条件。以合同、登记和实际入住材料分别核对。'],
  family:['谁在实际承担照护？','记录一周内谁安排、谁执行、谁补位，再约定一次明确交接。','短期高峰可能来自临时照护任务。别把一周的状况当成固定关系。'],
  health:['哪些日常安排值得持续记录？','连续七天记录睡眠时长、工作节奏和主观恢复感，必要时向专业人员提供记录。','这里不推测疾病、生育或寿命。有不适请及时就医，不按盘面改变治疗。'],
  dispute:['分歧在约定、交付还是验收？','按日期整理合同、交付凭据、确认记录和付款节点，标出双方明确承认的事实。','材料缺失和对方违约需要分开核实。具体权利义务请咨询专业人士。'],
  review:['哪些结论会随输入改变？','一次只改一个条件，依次核对钟表记录、换日、星曜原位和四化表。','两种口径结果相同只说明本例未受影响，不能据此确定出生时间。'],
};

const eventChecks={
  offer:['把终面、口头意向、书面录用和入职四个日期分开记录。','用人部门认可后，编制或预算仍可能待批。'],
  promotion:['核对现职级、拟任职级、审批结果和正式生效日。','临时带组也会增加职责，先看人事系统的正式记录。'],
  payment:['逐笔对照合同到期日、应收额和实际到账日，单列未收余额。','开票、对方发起付款和本方入账可能跨月。'],
  onboard:['把录用通知、约定报到日和实际办理入职的日期分开记。','背景核查或入职批次可能改变报到时间。'],
  raise:['核对变更前后的同口径固定工资和生效日。','一次性奖金或补发工资也会抬高当月收入。'],
  'salary-payment':['对照工资单和银行流水，标出每笔实收款对应的计薪周期。','跨月补发会让到账时间和工资所属月份不同。'],
};

function questionBoundary(result,topicId,date,birthDate){
  if(!result)return '';
  if(result.isMind)return '不从单人盘推断对方意愿，请以对方明确表达为准。';
  if(result.scopeUnspecified||result.isExplanationReview)return '本次按复查处理，保留原判断与实际反馈的区别。';
  if(result.realDecision)return '现实选择请先比较可行方案与成本，不用运限代替决定。';
  if(result.taskLabel==='排盘复查')return '按排盘复查处理，请逐项核对输入和口径。';
  const context=reviewZiweiQuestionContext({result,topicId,date,birthDate});
  if(context.unmatched?.length)return '所问事件和所选主题没有完全对应，请先切换到相应主题。';
  if(result.needsEventDefinition&&(result.requestedEvents.length!==1||context.stageContexts.length>1))return '请一次核对一个结果和一个阶段，多项结果分开看。';
  if(context.blocked||(result.needsEventDefinition&&result.missing.length))return '条件还未确定。'+(result.missing[0]||'先核对发生标准和期限。');
  if((context.hasYears&&!context.yearMatches)||(context.window.hasConstraint&&context.window.status!=='inside'))
    return '当前运限日期未落在已确认的提问范围内，请先核对日期。';
  return '';
}

// Group by the physical star. A single star can be transformed again in a
// different layer. Repetition is not an independent observation.
function summarizeLayers(analysis,excludeTiming){
  const groups=new Map(),held=[],conflicts=[];
  for(const s of analysis.scopes){
    if(excludeTiming&&s.key!=='origin')continue;
    if(s.status!=='ready'){
      held.push(s.name+' · '+(s.reason||'该层暂不采用'));
      continue;
    }
    for(const row of s.focus){
      const key=row.branch+'-'+row.star;
      if(!groups.has(key))groups.set(key,{key,star:row.star,palace:row.palace,branch:row.branch,marks:[]});
      groups.get(key).marks.push({layer:s.name,kind:row.kind,effect:row.effect,layerPalace:row.layerPalace});
    }
  }
  const entries=[...groups.values()];
  for(const palace of new Set(entries.map(e=>e.palace))){
    const effects=new Set(entries.filter(e=>e.palace===palace).flatMap(e=>e.marks.map(m=>m.kind)));
    if(effects.has('忌')&&effects.size>1){
      const other=[effects.has('禄')?'实际获得的资源':'',effects.has('权')?'增加的责任':'',effects.has('科')?'外界的认可':''].filter(Boolean);
      conflicts.push(palace+'同时牵涉'+other.join('、')+'和反复成本。逐项查证，两者不相抵。');
    }
  }
  return {entries,held,conflicts};
}

export function buildTopicGuide({report,analysis,candidate,interpretation,date,timeIndex}){
  const {id,palaces}=report.topic;
  const [title,action,counter]=applications[id];
  const boundary=questionBoundary(interpretation,id,date,candidate.options.dateStr);
  const structuralOnly=Boolean(boundary)||['health','review'].includes(id);
  const anchor=report.facts[0],describe=p=>describeReadingPalace(candidate.chart,p);
  const focus=describe(anchor);
  const links=report.surrounding.map(p=>({...describe(p),relation:(p.branchIndex+12-anchor.branchIndex)%12===6?'对宫':'三合'}));
  const roles=links.filter(l=>palaces.includes(l.name));
  const others=report.facts.slice(1).filter(p=>!roles.some(l=>l.name===p.name)).map(describe);
  const event=!boundary&&interpretation?.needsEventDefinition?interpretation.requestedEvents[0]:null;
  const checks=eventChecks[event?.id];
  const layers=summarizeLayers(analysis,structuralOnly);
  const direct=layers.entries.filter(e=>e.palace===anchor.name);
  const prompts=Object.entries(transformationQuestions(id)).flatMap(([kind,text])=>{
    const hits=direct.flatMap(e=>e.marks.filter(m=>m.kind===kind).map(m=>m.layer+' · '+e.star+'化'+kind));
    return hits.length?[{kind,text,hits}]:[];
  });
  const supports=report.anchorReading.supportNotes.map(s=>s.name+(s.tag?'（'+s.tag+'）':''));
  const combination=report.structures[0].combination?.interpretation;
  if(combination)focus.anchor=combination;
  if(['health','review'].includes(id))focus.question='';
  return {title:event?event.label+'，怎样才算发生？':title,action:checks?.[0]||action,counter:checks?.[1]||counter,
    boundary,event,focus,links,others,prompts,supports,...layers,
    date:structuralOnly?'':(date||'未选择日期')+' · '+(ZIWEI_QUERY_HOURS[timeIndex]||'时辰待核')};
}
