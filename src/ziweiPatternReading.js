import {positionRole} from './ziweiReadingPlan.js';
import {pairedReading,palaceCheck} from './ziweiReadingLens.js';

// Operational definitions for THIS display. Names are shorthand for the
// positions below. Matching one does not establish a historical school’s
// full pattern. No additive auspiciousness or event probabilities.
const aids={
  左辅:'谁能实际分担任务',右弼:'谁能在交接时补位',天魁:'谁提供了可用的入口',天钺:'引荐后是否得到持续支持',
  文昌:'有什么可复查的文字记录',文曲:'陈述能否被对方准确理解',禄存:'预留资源够用多久',天马:'变动后能否兑现资源',
};
const costs={
  擎羊:'直接推进引起的摩擦',陀罗:'等待与拖延',火星:'仓促决定的代价',铃星:'积压后突然中断',
  地空:'计划与落地之间的差距',地劫:'超出预算的损耗',
};
const label=s=>s.name+(s.brightness?'（'+s.brightness+'）':'')+(s.mutagen?'化'+s.mutagen:'');
const formations=[
  ['sanqi','禄权科会照',['化禄','化权','化科'],'four','资源、授权、认可分开查，三者能否落在同一件事上？','有曝光却没有授权，不能据此推断升迁。'],
  ['luma','禄存天马同宫',['禄存','天马'],'same','把跨地、换岗或渠道变动的收益与成本对照。','扣除转移成本后没有净增加，就不能说变动带来收益。'],
  ['zuoyou','辅弼夹宫',['左辅','右弼'],'sides','看事前准备和事后交接能否分别找到具体负责人。','若两边的支持都依赖同一人，应考虑单点依赖。'],
  ['yangtuo','羊陀夹宫',['擎羊','陀罗'],'sides','把急着推进与不得不等的环节分开。','等待若来自一次性排程，不宜解释为长期受阻。'],
  ['changqu','昌曲会照',['文昌','文曲'],'four','把材料写清楚和让别人听懂分开核对。','书面齐备而接收方仍理解错误，要回看表达和交接。'],
  ['kuiyue','魁钺会照',['天魁','天钺'],'four','分别查引荐和后续帮助有没有兑现。','礼貌回应或转发消息不足以证明有人担保。'],
  ['shapolang','杀破狼三合',['七杀','破军','贪狼'],'triad','把探索机会、决断、重组放在同一段经历里核对。','若变化完全来自公司统一调整，不归因于个人偏好。'],
  ['jiyue','机月同梁会照',['天机','太阴','天同','天梁'],'four','看规划、细节、协调和把关是否真正配合。','只有流程齐全而没有实际交付时，不能推断运作顺利。'],
];
const scopes={same:'两星都在本宫',four:'各星均在本宫、两处三合或对宫',triad:'三颗星分居本宫与两处三合',sides:'两星分居左右邻宫'};
const mod=n=>(n+12)%12;
const inScope=(scope,d)=>({same:[0],four:[0,4,6,8],triad:[0,4,8],sides:[1,11]})[scope].includes(d);
function starLocations(chart,anchor){
  if(!anchor||chart?.palaces?.length!==12||new Set(chart.palaces.map(p=>p?.branchIndex)).size!==12)return null;
  const inventory=new Map();
  for(const p of chart.palaces){
    if(!Array.isArray(p?.majorStars)||!Array.isArray(p.supportStars)||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11)return null;
    for(const s of [...p.majorStars,...p.supportStars]){
      if(!s?.name||inventory.has(s.name))return null;
      const d=mod(p.branchIndex-anchor.branchIndex);
      const role=d===1||d===11?'邻宫':positionRole(anchor,p);
      const row={name:s.name,label:label(s),branch:p.branch,branchIndex:p.branchIndex,palace:p.name,d,role,mutagen:s.mutagen};
      inventory.set(s.name,row);
      if(s.mutagen){
        const key='化'+s.mutagen;
        if(inventory.has(key))return null;
        inventory.set(key,row);
      }
    }
  }
  const needed=[...Object.keys(aids),...Object.keys(costs),...formations.flatMap(f=>f[2]),'化忌'];
  return needed.every(name=>inventory.has(name))&&chart.palaces.flatMap(p=>p.majorStars).length===14?inventory:null;
}

function evidence([id,title,names,scope,application,counter],positions){
  const stars=names.map(name=>positions.get(name));
  const failed=stars.filter(s=>!inScope(scope,s.d));
  const unique=new Set(stars.map(s=>s.branchIndex));
  const separate=['sides','triad'].includes(scope)&&unique.size!==stars.length;
  const missing=failed.map(s=>s.name+'在'+s.palace+'，不在所需范围');
  if(separate)missing.push('成员没有分居不同宫位');
  const matched=missing.length===0;
  const strain=matched?[...new Set(positions.values())].filter(row=>unique.has(row.branchIndex)&&(row.mutagen==='忌'||(costs[row.name]&&!stars.includes(row)))):[];
  return {id,title,scope:scopes[scope],matched,missing,application,counter,
    status:!matched?'未成':strain.length?'成形有制':'位置成立',
    facts:stars.map(s=>s.label+'在'+s.palace+'（'+s.branch+'）'),
    limits:strain.map(s=>s.palace+'的'+s.name+(s.mutagen==='忌'?'化忌':'')+'，查'+(costs[s.name]||'反复投入的成本'))};
}

export function readPatternFrame(chart,branchIndex){
  const anchor=chart?.palaces?.find(p=>p?.branchIndex===branchIndex);
  const positions=starLocations(chart,anchor);
  if(!positions)return {status:'held',reason:'宫位、主辅星或四化资料不足，暂缓核对组合。'};
  const rooms=[...new Set(positions.values())].filter(s=>inScope('four',s.d));
  const focus=rooms.filter(s=>s.d===0);
  const support=focus.filter(s=>aids[s.name]).map(s=>s.label+' · '+aids[s.name]+'？');
  const stress=focus.filter(s=>s.mutagen==='忌'||costs[s.name]).map(s=>s.label+' · '+(costs[s.name]||'反复投入或额外复核'));
  const main=anchor.majorStars;
  const pair=pairedReading(main);
  const contrast=main.length===2&&main.some(s=>['庙','旺'].includes(s.brightness))&&main.some(s=>['陷','不'].includes(s.brightness));
  const primary=main.length?main.map(label).join('、'):'无十四主星';
  const reference=chart.palaces.find(p=>mod(p.branchIndex-branchIndex)===6);
  const condition=!main.length?'保留本宫辅星和承化位置。对宫'+reference.name+'的'+(reference.majorStars.map(label).join('、')||'宫位背景')+'仅作参照。':
    contrast?'两星所记庙旺条件不同，要分看各自的发挥条件，不能用平均强弱盖过其中一颗。':
    main.length===2?'两星共同描述一个场景。庙旺只说明传统表达条件，不按强弱挑一颗作结论。':'先读单星在本宫的表达，再核查同宫和会照条件。';
  const conditions=formations.map(rule=>evidence(rule,positions));
  const matches=conditions.filter(row=>row.matched);
  return {status:'ready',palace:anchor.name,subject:palaceCheck(anchor.name).subject,primary,condition,pair,
    linked:matches.some(m=>m.id==='luma')&&matches.some(m=>m.id==='yangtuo'),
    support,stress,matches,unmet:conditions.filter(row=>!row.matched),joint:support.length&&stress.length?
      '同宫既有协助也有成本。先核实帮助落在哪一步，再看它是否减少了具体阻力。':''};
}
