import {topicReadings,transition,mixedThemes} from './data/ziweiEventReadings.js';
import {expression} from './data/ziweiStarConditions.js';
import {supportScenes,movingSigns} from './data/ziweiReadingScenes.js';
import {combinedConditions} from './ziweiStarSynthesis.js';

// One current transformation is one fact, even if its branch has three roles.
// Visitors only qualify an existing fact. They never nominate a topic.
const distinct=items=>[...new Set(items)];
const compareText=(a,b)=>a===b?0:a<b?-1:1;
const grades=['庙','旺','得','利','平','不','陷'];
const relative=(a,b)=>(a-b+12)%12;
const direct=new Set(['官禄','财帛','夫妻','迁移','疾厄','田宅']);

function subject(e){
  // When only one end describes a concrete setting, use it for the
  // scenario and retain the other end in the explanation.
  if(direct.has(e.palace)&&!direct.has(e.role))return e.palace;
  if(direct.has(e.role)&&!direct.has(e.palace))return e.role;
  if(e.palace===e.longName)return e.palace;
  return e.role;
}

export function explainLayers(e){
  const past=[e.base&&'生年化'+e.base,e.prior&&'大限化'+e.prior].filter(Boolean);
  if(!past.length)return '';
  const first=e.base&&e.prior&&e.base!==e.prior?transition[e.base+e.prior]+'。':'';
  const prior=e.prior||e.base;
  const lead=e.star+'原有'+past.join('、')+'。'+first;
  const now=(e.scope==='yearly'?'今年':'这一限')+'化'+e.kind+'，';
  if(e.kind==='忌'&&subject(e)==='财帛'){
    if(prior==='忌')return lead+now+'先看旧账有没有重新卡住。比如上次分账没写明谁承担费用，这次结算时又为同一笔扣款起争议。';
    if(prior==='禄')return lead+now+'原本能带来收入的合作仍可能继续，费心的却是结算。例如订单谈成了，付款要等验收，或到账前还得扣一笔费用。';
  }
  if(e.kind==='忌'&&subject(e)==='夫妻'&&prior==='权'){
    return lead+now+'即使能主动安排，两个人也可能为了时间、距离或费用再谈一次。要分清是条件真的改变了，还是只有一方在作决定。';
  }
  return lead+now+transition[prior+e.kind]+'。';
}

export function enrichChanges(events,rooms,scope,longChanges){
  const byStar=new Map(longChanges.map(e=>[e.star,e]));
  const roomAt=new Map(Object.entries(rooms).map(([role,r])=>[r.p.name,{role,...r}]));
  return events.map(e=>{
    const {role,p,placement,longName,fixed}=roomAt.get(e.palace);
    const star=fixed.find(s=>s.name===e.star);
    const previous=byStar.get(e.star);
    const prior=previous?.branch===p.branch?previous.kind:null;
    const base=star?.mutagen||null;
    const id=[scope,p.branch,e.star,e.kind].join('/');
    const fact={...e,scope,id,role,longName,placement,base,prior,level:star?.brightness||''};
    return {...fact,topic:subject(fact),layerText:explainLayers(fact)};
  });
}

function layeredMeaning(topic,kind,peerKinds,work){
  const has=k=>kind===k||peerKinds.includes(k);
  if(topic==='财帛'&&has('忌')&&has('禄'))return ['有进账也有结算压力','收入机会和付款阻力可能落在不同环节。比如谈妥了一笔费用，实际要等验收后才分批到账。先核实扣除成本后的实收金额，不能直接当成破财。'];
  if(topic==='财帛'&&has('忌')&&has('科'))return ['对账后的周转与破财风险','对账材料可能把实际差额摊开来。金额已经谈妥，钱却要分批结算，就要预留周转时间。只有额外扣费或确认收不回的部分才算实际损失。'];
  if(topic==='财帛'&&has('忌')&&has('权'))return ['管钱的责任与破财风险','经手的预算增加了，能用的钱却未必增加。先核实每笔费用由谁批准、最后由谁承担。代垫后按期收回不算损失。'];
  if(topic==='夫妻'&&has('忌')&&has('禄'))return ['有意靠近，也有旧事要谈','联系增加、相处变轻松，仍可能在见面频率或长期安排上有分歧。两个人能否把上次没谈完的事说清，比某次约会的气氛更有信息量。'];
  if(topic==='官禄'){
    if(work==='independent')return ({
      禄:['新客户与实际收益','旧客户转介绍或新订单可能带来收入，扣除沟通和修改成本后才看得清是否值得长期做。'],
      权:['定价与交付边界','客户可能更依靠你决定方向。定价、交付范围和修改次数要一起定，否则主导项目也可能意味着独自吸收返工费用。'],
      科:['口碑能否带来合作','案例被分享或旧客户推荐，可能带来询问。能否谈妥范围、排期和第一笔付款，才是由口碑转成合作的关键。'],
      忌:['需求反复与额外投入','交付前反复加需求，可能挤占别的订单。先确认变更费用和验收条件，避免把临时协助变成长期义务。'],
    })[kind];
    if(work==='personal')return ({
      禄:['参与一件有兴趣的事','可能有人邀请你参与社群活动或长期爱好。先试一次，看看过程是否让你感到充实。'],
      权:['承担共同事务','你可能被请去协调家庭或社群里的事务。先谈好自己愿意投入多少时间，再决定哪些责任可以固定下来。'],
      科:['经验得到认可','可能有人请你分享经验、教一种技能或帮忙审核方案。有人欣赏你的本事，不表示你必须接下后续安排。'],
      忌:['重新划定帮忙的范围','偶尔代办的事可能逐渐占满原来的个人时间。把固定责任和临时照应说清，更容易维持来往。'],
    })[kind];
    if(has('权')&&has('科')&&!has('忌'))return ['升职机会与实际权限','工作被认可，又有接手决定的机会。若职级、权限或薪酬有正式变更，才更接近正式升职。只代班或多做汇报时，先确认期限。'];
  }
  if(topic==='迁移'&&work==='personal')return ({
    权:['出行和常住地点的选择','可能需要自己决定往返频率、停留多久，或怎样安排异地照应。短期走动增加还不能说明一定要搬家。'],
    禄:['出门走动与新圈子','外出探亲、短住或参加兴趣活动，可能让你发现更适合自己的日常安排。先看往返之后是否还有精力。'],
    科:['在新圈子分享经验','异地活动或社群交流可能让人注意到你的经验。一次邀请不代表一定要长期参与。'],
    忌:['出行安排有变','行程、接送和临时改签可能多费时间。留出休息日，避免把几件需要奔波的事排得过密。'],
  })[kind];
  if(topic==='迁移'&&work==='independent')return ({
    权:['外地业务由谁跟进','可能需要自己安排驻点、跑客户或远程交付。先约定负责范围、差旅和验收次数，再决定是否长期承接。'],
    禄:['异地客源与新渠道','外地客户的询问可能增加，计算收益时要扣掉往返和跨地区维护的时间。'],
    科:['作品走出熟人圈','过去的案例可能通过异地同行或线上展示传出去。后续有没有具体询价比浏览量更值得留意。'],
    忌:['异地交付的成本','跨地区发货、改签或远程沟通都可能增加交付成本。先分清哪些可以向客户结算，哪些需要自己承担。'],
  })[kind];
  return topicReadings[topic][kind];
}

function contrast(e,topic){
  const grade=e.level;
  if(!grades.includes(grade))return '';
  const core=expression({name:e.star,brightness:grade});
  const weak=['不','陷'].includes(grade),strong=['庙','旺'].includes(grade);
  let effect='';
  if(weak&&e.kind==='科')effect='留下一份可核对的成果，能让费力的部分也被看见。';
  if(weak&&e.kind==='权')effect='拿到责任后，还要确认自己能否调动足够的资源。';
  if(strong&&e.kind==='忌')effect='熟练也可能招来重复的责任，要留意这一次为何又需要你收尾。';
  if(e.star==='武曲'&&topic==='财帛'&&e.kind==='忌')effect='即使善于算账，也要把尚未收回的款项和能随时动用的钱分开。';
  return core?e.star+'（'+grade+'）的特点是，'+core+'。'+effect:'';
}

// Compare kinds of corroboration, not a probability of an event. A bridge
// (same star across layers) outranks an isolated activation. Geometry and
// visitors cannot create additional current transformations.
function strength(e){
  return [Number(!!e.prior)+Number(!!e.base),Number(!!e.prior),
    Number(e.role===e.palace||e.longName===e.topic),Number(e.longName==='命宫')];
}
function compareKey(a,b){
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return b[i]-a[i];
  return 0;
}
function compareFacts(a,b){
  return compareKey(strength(a),strength(b))||compareText(a.id,b.id);
}

function readingFor(topic,group,rooms,work){
  const facts=[...group].sort(compareFacts);
  const e=facts[0];
  const room=rooms[e.role];
  const peers=facts.slice(1);
  const kinds=peers.map(x=>x.kind);
  const [title,interpretation]=layeredMeaning(topic,e.kind,kinds,work);
  const overlap=e.prior||e.base;
  const present=distinct(facts.map(x=>x.kind));
  const opposing=present.includes('忌')&&present.length>1;
  const places=distinct(facts.map(x=>x.branch));
  const witness=facts.find(x=>x.prior||x.base);
  const timing=witness?.layerText||'';
  const tension=opposing&&topic!=='财帛'?mixedThemes[topic]:'';
  const companion=peers.find(x=>x.role!==e.role||x.palace!==e.palace);
  const related=companion?setting(companion):'';
  const via=e.role==='交友'&&topic==='夫妻'&&e.kind==='禄'?'这次接触可能从朋友邀约或共同活动开始。':
    work==='general'&&topic==='官禄'&&e.kind==='科'&&['兄弟','交友'].includes(e.role)?'同事一起提交材料，可能让原本不显眼的那部分工作被注意到。':setting(e);
  const star=room.fixed.find(s=>s.name===e.star);
  const constraint=room.p.supportStars.find(s=>s.type==='tough'&&s!==star);
  const help=room.p.supportStars.find(s=>s.type!=='tough'&&s!==star);
  const context=[help,constraint].filter(Boolean).map(s=>s.name+'同宫，'+supportScenes[s.name][topic]+'。').join('');
  const visitor=room.visitors.slice().sort(compareText)[0];
  const extra=visitor?'同处的'+visitor+'可以理解为'+movingSigns[visitor.slice(1)]+'。':'';
  const signals=facts.map(x=>x.star+'化'+x.kind+'（'+x.placement+'）').join('、');
  const anchor=rooms.命宫.p;
  const inFrame=places.some(branch=>{
    const p=Object.values(rooms).find(r=>r.p.branch===branch).p;
    return [0,4,6,8].includes(relative(p.branchIndex,anchor.branchIndex));
  });
  const rank=[Number(!!overlap||facts.length>1),strength(e)[0]+Number(facts.length>1),
    Number(opposing||facts.some(x=>x.kind==='忌'&&(x.prior||x.base))),places.length,facts.length,...strength(e).slice(1),Number(inFrame)];
  const label=facts.map(x=>x.star+'化'+x.kind).join('、');
  const basis=overlap?(e.prior?'大限':'生年')+'化'+overlap+'的'+e.star+'，'+(e.scope==='yearly'?'今年':'这十年')+'化'+e.kind:label;
  const secondary=peers.map(x=>x.star+'化'+x.kind).join('、');
  const source=overlap&&secondary?basis+'，另见'+secondary:basis;
  let point=(tension||interpretation).split('。')[0];
  if(!opposing&&topic==='财帛'&&e.kind==='忌'){
    if(overlap==='忌')point='先前没谈清的费用或分账，可能再次拖慢回款';
    if(overlap==='禄')point='合作仍有进账机会，实际到账要看验收和扣费条件';
  }
  const summary=source+'。'+point;
  const link=work!=='general'&&['官禄','迁移'].includes(topic)?'':via||related;
  const why=timing||(!opposing&&peers.length&&work==='general'?peers.map(x=>x.star+'化'+x.kind+'，'+topicReadings[topic][x.kind][1].split('。')[0]+'。').join(''):'');
  const key=facts.map(x=>x.id).sort().join('|');
  const details=topic===e.palace?combinedConditions(room.p).join(''):'';
  return {key,topic,title,signals,summary,rank,ids:facts.map(x=>x.id),
    story:link+interpretation+why+tension+contrast(e,topic),
    conditions:details||context,extra};
}

export function inferScenarios(events,rooms,work='general'){
  const groups=new Map(),seen=new Set();
  for(const e of events){
    if(seen.has(e.id))continue;
    seen.add(e.id);
    if(!groups.has(e.topic))groups.set(e.topic,[]);
    groups.get(e.topic).push(e);
  }
  const cards=Array.from(groups,([topic,group])=>readingFor(topic,group,rooms,work));
  // Stable identity only breaks exact ties. No dependency on array order.
  return cards.sort((a,b)=>compareKey(a.rank,b.rank)||compareText(a.key,b.key));
}

// Bring the other end of a rotating palace into the same concrete setting.
function setting(e){
  if(e.role===e.palace)return '';
  const other=e.topic===e.role?e.palace:e.role;
  const key=[e.topic,other].sort().join('');
  const cases={
    '夫妻财帛':'两个人对共同支出、各自留多少钱和谁来垫付的看法，会影响这次决定。',
    '夫妻官禄':'工作上的新安排可能改变两个人原来能相处的时间，尤其是轮班、出差或临时加班时。',
    '夫妻福德':'有些顾虑平时不说，独处时却会反复想起，谈安排时也要留出说感受的时间。',
    '兄弟财帛':'涉及同辈之间的垫付、分账或合伙费用时，口头约定可能比想象中更重要。',
    '夫妻迁移':'要不要异地、多久见一次面，可能比两人有没有好感更影响决定。',
    '官禄迁移':'若外部邀请同时改变长期汇报关系和工作地点，才更像正式调动，短期出差也能出现相似的变化。',
    '官禄疾厄':'工作量增加后能否睡够、有没有时间恢复，会影响你愿意长期承担什么。',
    '官禄财帛':'工作内容变化时，固定收入、浮动报酬和额外工时最好放在一起核对。',
    '田宅财帛':'房租、家中维修或长期居住成本，可能改变手头能灵活使用的金额。',
    '父母疾厄':'照应长辈或配合外部要求时，留意自己的休息有没有被不断往后挪。',
  };
  return cases[key]||'';
}
