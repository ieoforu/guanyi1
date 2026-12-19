import {palaceCheck,transformationQuestions} from './ziweiReadingLens.js';

// This order is a reading convention, never an event likelihood or a score.
// Position is measured from the physical anchor, never from a moving label.
export function positionRole(anchor,other){
  const delta=(other.branchIndex-anchor.branchIndex+12)%12;
  return delta===0?'本宫':delta===6?'对宫':delta===4||delta===8?'三合':'主题关联';
}

export const readingLayers=[
  {key:'origin',name:'本命',purpose:'长期观察的主题'},
  {key:'decadal',name:'大限',purpose:'阶段背景'},
  {key:'yearly',name:'流年',purpose:'当年的变化'},
  {key:'monthly',name:'流月',purpose:'本月要核对的细节'},
];

const limits={
  禄:'投入增加后，若可用余额或支持没有增加，便不能说资源改善。',
  权:'增加的若只有任务量，没有决定权，就应放下主导权增强的解释。',
  科:'若实际反馈没有变化，不能把曝光或自我评价当成外界认可。',
  忌:'如果复核一次就能解决，不把它解释成持续阻力。',
};
const meanings={禄:'资源',权:'职责',科:'认可',忌:'反复成本'};

function tensions(entries){
  const byPalace=new Map();
  for(const entry of entries){
    if(!byPalace.has(entry.palace))byPalace.set(entry.palace,[]);
    for(const m of entry.marks)byPalace.get(entry.palace).push({...m,star:entry.star});
  }
  const conflicts=[];
  for(const [palace,marks] of byPalace){
    const friction=marks.filter(m=>m.kind==='忌'),other=marks.filter(m=>m.kind!=='忌');
    if(!friction.length||!other.length)continue;
    const simultaneous=other.filter(m=>friction.some(f=>f.key===m.key));
    const label=m=>m.layer+m.star+'化'+m.kind;
    const aspects=[...new Set(other.map(m=>meanings[m.kind]))].join('、');
    conflicts.push('本命'+palace+'的'+aspects+'与反复成本需分开核对。'+
      [...other,...friction].map(label).join('、')+'。'+(simultaneous.length?
        '同层并见的线索不能相抵。':'这些标记分属不同层次，不把它们说成同时发生。'));
  }
  return conflicts;
}

export function organizeReadingLayers(analysis,structuralOnly){
  const groups=new Map(),held=[];
  const missing=readingLayers.slice(1).filter(({key})=>
    analysis.scopes.find(s=>s.key===key)?.status!=='ready');
  for(const s of analysis.scopes){
    if(structuralOnly&&s.key!=='origin')continue;
    if(s.status!=='ready'){
      held.push(s.name+' · '+(s.reason||'该层暂不采用'));
      continue;
    }
    for(const row of s.focus){
      const key=row.branch+'-'+row.star;
      if(!groups.has(key))groups.set(key,{key,star:row.star,palace:row.palace,branch:row.branch,marks:[]});
      const marks=groups.get(key).marks;
      if(!marks.some(m=>m.key===s.key&&m.kind===row.kind)){
        marks.push({key:s.key,layer:s.name,kind:row.kind,effect:row.effect,layerPalace:row.layerPalace});
      }
    }
  }
  const entries=[...groups.values()];
  return {entries,held,conflicts:tensions(entries),missing:structuralOnly?[]:missing};
}

function label(group){
  return group.star+'（'+group.marks.map(m=>m.layer+'化'+m.kind).join('、')+'）';
}

export function buildReadingPlan({anchor,chart,topic,layers,structuralOnly,count=1,incomplete=false}){
  const rooms=new Map(chart.palaces.map(p=>[p.name,p]));
  const evidence=layers.entries.map(g=>{
    const role=positionRole(anchor,rooms.get(g.palace));
    // A transformation in a moving palace is a separate reading path. It
    // may be useful even if the natal location is outside the topic.
    const via=g.marks.filter(m=>m.layerPalace===anchor.name&&g.palace!==anchor.name);
    return {...g,role,via,label:label(g)};
  });
  const direct=evidence.filter(g=>g.role==='本宫');
  const moving=evidence.filter(g=>g.via.length);
  const linked=evidence.filter(g=>['三合','对宫'].includes(g.role)&&topic.palaces.includes(g.palace));
  const independent=count===1&&!incomplete;
  const missing=layers.missing.map(s=>s.name);
  const cause=!independent?'出生候选未唯一确定或时间范围不完整。':
    missing.length?missing.join('、')+'未能核实。':'';
  const canTime=!structuralOnly&&!cause;
  const body=chart.palaces.find(p=>p.isBody);
  const main=anchor.majorStars.map(s=>s.name).join('、');
  const start=main?anchor.name+'见'+main+'，先看'+palaceCheck(anchor.name).subject+'。':
    anchor.name+'无十四主星，先看本宫辅星和四化，对宫只作参照。';
  const embodied=body?.name===anchor.name?'身宫同在此处，可把意图和实际投入直接对照。':
    body&&topic.palaces.includes(body.name)?'身宫在'+body.name+'，再看'+palaceCheck(body.name).subject+'这方面的实际行动。':'';
  const primary=direct.length?'直接落在本命'+anchor.name+'的有'+direct.map(g=>g.label).join('、')+'。':
    '可用层次的四化未直接落在本命'+anchor.name+'。这不能用来排除事件。';
  const via=moving.flatMap(g=>g.via.map(m=>m.layer+anchor.name+'的'+g.star+'化'+m.kind+'，原位在本命'+g.palace));
  const secondary=via.length?via.join('。')+'。不能移作本命'+anchor.name+'的直接依据。':
    linked.length?'再看'+linked.map(g=>g.role+g.palace+'的'+g.label).join('、')+'，只补充相关条件。':'';
  const kinds=[...new Set(direct.flatMap(g=>g.marks.map(m=>m.kind)))];
  const questions=transformationQuestions(topic.id);
  const tests=kinds.filter(k=>questions[k]).map(k=>({kind:k,question:questions[k],limit:limits[k]}));
  return {start:start+embodied,primary,secondary,direct,moving,linked,tests,canTime,cause,
    mode:structuralOnly?'本命结构':canTime?'本命与运限':'局部资料',
    mainConflict:kinds.includes('忌')&&kinds.length>1};
}
