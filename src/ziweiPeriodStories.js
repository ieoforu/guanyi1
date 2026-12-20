import {major,support,examples} from './data/ziweiPlainStars.js';
import {supportScenes,combinations,changeScenes,movingSigns} from './data/ziweiReadingScenes.js';
import {reviewZiweiBoardLayer} from './ziweiBoardLayer.js';
import {periodTransformations} from './ziweiProfessionalChart.js';

const title=n=>n==='命宫'?n:n+'宫';
const tone={
  禄:'比较容易有人回应，也更愿意投入',
  权:'会牵涉谁来做主、谁承担结果',
  科:'过程和成果更容易被人看见',
  忌:'投入可能反复增加，最怕拖到最后才处理',
};
const describe=s=>s.name+(s.brightness?'（'+s.brightness+'）':'');
const trait=name=>major[name]?.[0]||support[name]?.[0];
const joinNames=stars=>stars.map(describe).join('、');

// Only timed activations can open a scenario. A natal placement alone is
// context, never enough to date an event. Roles refer to the moving frame.
function scenarios(rooms,events,label){
  const out=[];
  const hit=(name,kinds,suffixes=[])=>{
    const r=rooms[name];
    const signals=events.filter(e=>(e.palace===name||e.role===name)&&kinds.includes(e.kind))
      .map(e=>e.star+'化'+e.kind+'（'+e.placement+'）');
    return [...signals,...r.visitors.filter(s=>suffixes.includes(s.slice(1))).map(s=>r.label+'的'+s)];
  };
  const add=(title,signals,story)=>out.push({title,signals:[...new Set(signals)].join('、'),story});
  const power=hit('官禄','权'),credit=hit('官禄','科禄',['魁','钺','昌','曲','禄']);
  const mandate=hit('命宫','权科').filter(s=>!power.includes(s)&&!credit.includes(s));
  if(power.length||credit.length){
    const strong=power.length&&(credit.length||mandate.length);
    const throughPeers=events.some(e=>e.palace==='官禄'&&['兄弟','交友'].includes(e.role)&&e.kind==='科');
    add(strong?'升职机会与实际权限':power.length?'带队还是临时代班':'成果被看见之后',[...power,...credit,...mandate],
      (throughPeers?'工作成果可能先通过同事或合作伙伴传出去。例如共同提交报告，评审才发现其中一段关键分析由你完成。':'')+
      (strong?'工作上的认可和承担责任有机会碰到一起。可以留意内部竞聘、负责一条新业务，或从个人执行转为带团队。':
      power.length?'团队调整时，你可能接手原来由主管决定的排期、分工或审核。权责增加有时只是代班，未必随之升职。':
      '可能有人推荐你参与评审、向更大的团队展示成果，或把你列入新项目的候选。得到表扬和正式升职之间还隔着一次授权。')+
      '如果汇报关系、预算权限或职级有正式变化，才更像岗位提升。若只是多参加会议、多替人收尾，先谈清工作量和报酬。');
  }
  const move=[...hit('迁移','禄权忌',['马']),...hit('官禄','',['马']),...hit('命宫','',['马'])];
  const job=hit('官禄','权忌');
  if(move.length){
    const separate=job.some(s=>!move.includes(s));
    add(separate?'工作调动还是短期支援':'出行与工作地点变化',[...move,...job],
      (separate?'外部环境和工作责任一起变化，可能是跨组支援、轮岗、驻点，也可能要重新选择通勤和住处。':'走动增加可能表现为跑客户、出差、换办公点，或远程加入外地团队。')+
      '若原岗位保留、任务有明确结束日，更像短期支援。若人事归属和长期办公地点一起改动，再按正式调动考虑生活成本。');
  }
  const expense=hit('财帛','忌',['羊','陀']);
  if(expense.length){
    const gaps=Object.values(rooms).filter(r=>r===rooms.财帛||r.p.name==='财帛'&&r.changes.some(e=>e.kind==='忌')).flatMap(r=>r.fixed).filter(s=>['地空','地劫'].includes(s.name)).map(s=>s.name);
    add('计划内开销还是意外破财',expense,
      (gaps.length?'财帛位还见本命'+gaps.join('、')+'，要留意账面金额和最后能留下的钱之间的差额。':'收支的时间或分配条件可能和预想不同。')+
      '例如奖金延后到账、合伙分账多扣一笔费用，或设备损坏临时要修。晚到账是周转问题，预先留钱买大件是计划支出，只有无法收回的损失或额外费用才接近这里说的破财。');
  }
  const love=hit('夫妻','禄科',['鸾','喜']);
  const social=[...hit('交友','禄',['鸾','喜']),...hit('命宫','',['鸾','喜'])].filter(s=>!love.includes(s));
  const viaFriends=events.some(e=>e.palace==='夫妻'&&e.role==='交友'&&['禄','科'].includes(e.kind));
  if(love.length){
    add('认识新对象或把关系往前推',[...love,...social],
      (viaFriends?label+'交友宫和本命夫妻宫重叠，认识新人的机会可能来自熟人的邀约，或从共同兴趣慢慢走近。':social.length?'交往圈或个人活动也有呼应，可以留意朋友介绍、兴趣活动中反复见到的人。':'关系里多了一些表达好感、愿意多花时间了解彼此的机会。')+
      '单身时，从偶尔聊天到双方主动约下一次见面，才比较像恋爱在发展。已有稳定关系时，同一组象也可能落在安排见家人、讨论同住或重订家务分工。一次聚会本身说明不了关系走向。');
  }
  const load=[...hit('疾厄','忌',['羊','陀']),...hit('迁移','忌',['羊'])];
  if(load.length){
    add('赶路、运动和休息的安全余量',load,
      '把这里的阻滞理解成行程太密或恢复时间不够，会比猜测哪天受伤更有用。比如连续赶工后还要夜间开车，或者停练一阵后直接恢复原有强度。实际风险取决于疲劳、环境和防护，命盘无法判定伤病。疲劳时改期或换人，持续不适请及时就医。');
  }
  return out;
}

export function periodStories(candidate,periods,scope,layer,events,context,early){
  const {chart}=candidate,period=periods[scope];
  const decade=reviewZiweiBoardLayer('decadal',periods);
  const nested=scope==='yearly'&&decade.status==='ready'&&decade.label==='大限';
  const longChanges=nested?periodTransformations(candidate,periods.decadal):[];
  const rooms={};
  for(const p of chart.palaces){
    const name=layer.palaceNames[p.index],label=layer.label+title(name);
    const longName=nested?decade.palaceNames[p.index]:null;
    const placement=[label,...(nested?['大限'+title(longName)]:[]),'本命'+title(p.name)].join(' · ');
    const fixed=[...p.majorStars,...p.supportStars];
    const visitors=(period.stars?.[p.index]||[]).map(s=>s.name).filter(s=>/^[流运][马喜鸾羊陀禄魁钺昌曲]$/.test(s));
    const changes=events.filter(e=>e.palace===p.name);
    rooms[name]={label,p,placement,visitors,changes,fixed,longName};
  }
  const rows=['命宫','官禄','财帛','迁移','夫妻','疾厄','交友','田宅','福德','子女','兄弟','父母'].map(name=>{
    const {p,placement,changes,visitors,longName}=rooms[name];
    const borrowed=!p.majorStars.length;
    const owner=borrowed?chart.palaces.find(t=>t.index===(p.index+6)%12):p;
    const primary=owner.majorStars;
    const source=[borrowed?'无主星，参考对宫'+joinNames(primary):joinNames(primary),joinNames(p.supportStars)].filter(Boolean).join(' · ');
    const overlay=[...changes.map(e=>e.star+'化'+e.kind),...visitors.map(v=>v+'（'+movingSigns[v.slice(1)]+'）')].join('、');
    const line=early?'可以从“'+context[p.name][0]+'”来看“'+context[name][0]+'”，'+primary.map(s=>s.name+'偏向'+trait(s.name)).join('，')+'。':
      (p.name===name?'这段时间和本命关注的是同一件事。':'这段时间的“'+context[name][0]+'”牵动本来的“'+context[p.name][0]+'”。')+
      primary.map(s=>examples[name][s.name]+'。').join('')+
      p.supportStars.map(s=>'再看'+s.name+'，'+supportScenes[s.name][name]+'。').join('');
    const pair=early?'':combinations[primary.map(s=>s.name).sort().join('')]||'';
    const overlap=longChanges.filter(e=>e.palace===p.name);
    const bridge=overlap.length?'这里还叠着大限'+overlap.map(e=>e.star+'化'+e.kind).join('、')+'，这十年在“'+context[longName][0]+'”上'+overlap.map(e=>tone[e.kind]).join('，也')+'。':'';
    const background=name==='命宫'&&longName?'今年要处理的事也牵动大限的“'+context[longName][0]+'”。':'';
    return {name,placement,source,overlay,line,pair,bridge:background+bridge};
  });
  const details=events.map(e=>{
    const p=chart.palaces.find(p=>p.name===e.palace);
    const role=layer.palaceNames[p.index];
    const {placement,longName}=rooms[role];
    const base=rooms[role].fixed.find(s=>s.name===e.star)?.mutagen;
    const same=longChanges.find(t=>t.star===e.star);
    const middle=nested?'这十年的背景是'+context[longName][0]+'。':'';
    const echo=[base&&'生年化'+base,same&&'大限化'+same.kind].filter(Boolean);
    const earlier=[...new Set([base,same?.kind].filter(k=>k&&k!==e.kind))];
    const prior=echo.length?e.star+'原有'+echo.join('、')+'。'+
      (earlier.length?earlier.map(k=>'化'+k+'时，'+tone[k]+'。').join('')+'这两面可以同时存在。':'同一种倾向再次出现，可以留意旧事有没有延续。'):'';
    const reason=(!early&&changeScenes[e.star+e.kind])||e.star+'重在“'+trait(e.star)+'”，化'+e.kind+'时，'+tone[e.kind]+'。';
    const scene=role===e.palace?e.line+'。':(scope==='yearly'?'这一年':'这十年')+'可能先在“'+context[role][0]+'”上出现变化，例如'+context[role][{禄:1,权:2,科:3,忌:4}[e.kind]]+'。落到本命'+title(e.palace)+'，具体可能表现为'+e.line+'。';
    return {...e,role,placement,reason:reason+middle+prior,scene};
  });
  return {rows,events:details,stories:early?[]:scenarios(rooms,details,layer.label)};
}
