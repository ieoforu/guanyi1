// Attach existing descriptive states to roles; no scoring or new outcome rule.
export function buildRoleContext(chart,study){
 const groups=new Map();
 for(const r of study.roles){
  if(!groups.has(r.palace)){
   const p=study.states.palaces.find(p=>p.number===r.palace);
   if(!p)throw new Error('角色落宫缺少状态，不能生成角色环境说明。');
   groups.set(r.palace,{palace:r.palace,palaceName:r.palaceName,roles:[],
    stars:structuredClone([p.star,p.companion].filter(Boolean)),door:structuredClone(p.door),
    stems:structuredClone(p.stems),spirit:chart.cells[r.palace].spirit});
  }
  const identity=study.states.identities?.find(i=>i.roleId===r.id);
  const ownStem=r.realStem?{realStem:r.realStem,positionStem:r.positionStem,
   ...(identity?{identity:structuredClone(identity)}:{visibleState:structuredClone(study.states.palaces.find(p=>p.number===r.palace).stems.find(s=>s.stem===r.realStem))})}:null;
  groups.get(r.palace).roles.push({id:r.id,label:r.label,symbol:r.symbol,
   starIdentity:['creditor','debtor'].includes(r.id)?r.symbol:null,ownStem});
 }
 return {version:'GY-QM-ROLE-CONTEXT-0.1',monthGz:study.states.monthGz,groups:[...groups.values()],
  sourceIds:['SQ-STAR','SQ-DOOR','SQ-STEM','SQ-SPIRITS','SQ-STATE-PRIORITY'],
  boundary:'这是每个角色所在位置的传统环境信息，不等于角色本人的能力、意愿或事件成败。星的两种旺衰表、天干主寄及真实身份分别保留，不按有利条目计票；主本与补充本的不同优先级不混用。'};
}
export function roleContextLines(context){
 if(!context)return [];
 return ['按角色查看星门与天干环境',context.version,context.monthGz+'月',...context.groups.flatMap(g=>[
  g.roles.map(r=>r.label+'（'+r.symbol+'）').join('、')+' · '+g.palaceName+'宫'+(g.roles.length>1?'；共享同一位置环境':''),
  ...g.roles.filter(r=>r.starIdentity).map(r=>r.label+'取用星为'+r.starIdentity+'，不与同宫另一星互换身份。'),
  ...g.stars.map(s=>`${s.name}：九星专用月令${s.monthState}、落宫${s.palaceState}；普通五行月令${s.elementMonthState}，两套表分别保留。 [SQ-STAR 正文106、107、146、246页]`),
  `${g.door.name}：普通五行季态${g.door.elementMonthState}；原节季态${g.door.publishedSeasonState||'未列齐'}；${g.door.relation.text}。${g.door.note} [SQ-DOOR 正文101—104页]`,
  '本宫八神：'+g.spirit+'；神名不作为现实人物品行的判断。 [SQ-SPIRITS 正文108、109页]',
  ...g.stems.map(s=>`${s.hosted?'随禽寄干':'天盘主干'}${s.stem}：落宫${s.branchStates.map(b=>b.branch+'支'+b.state).join('、')}；月支十二状态${s.monthLife}。这只是盘面干的状态，不自动作为本宫每个角色的本人状态。 [SQ-STEM / KW-LIFE]`),
  ...g.roles.filter(r=>r.ownStem).map(r=>r.label+'真实干'+r.ownStem.realStem+'，以'+r.ownStem.positionStem+'定位'+(r.ownStem.identity?'；真实干与借仪状态另存，不能互相代替。':'。'))
 ]),context.boundary];
}
