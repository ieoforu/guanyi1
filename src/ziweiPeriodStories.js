import {enrichChanges,inferScenarios} from './ziweiLocalInference.js';
import {describeConditions} from './ziweiStarSynthesis.js';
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

export function periodStories(candidate,periods,scope,layer,events,context,early,work){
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
      primary.map(s=>examples[name][s.name]+'。').join('')+describeConditions(primary,borrowed)+
      p.supportStars.map(s=>'再看'+s.name+'，'+supportScenes[s.name][name]+'。').join('');
    const pair=early?'':combinations[primary.map(s=>s.name).sort().join('')]||'';
    const overlap=longChanges.filter(e=>e.palace===p.name);
    const bridge=overlap.length?'这里还叠着大限'+overlap.map(e=>e.star+'化'+e.kind).join('、')+'，这十年在“'+context[longName][0]+'”上'+overlap.map(e=>tone[e.kind]).join('，也')+'。':'';
    const background=name==='命宫'&&longName?'今年要处理的事也牵动大限的“'+context[longName][0]+'”。':'';
    return {name,placement,source,overlay,line,pair,bridge:background+bridge};
  });
  const details=enrichChanges(events,rooms,scope,longChanges).map(e=>{
    const {role,longName}=e;
    const reason=(!early&&changeScenes[e.star+e.kind])||e.star+'重在“'+trait(e.star)+'”，化'+e.kind+'时，'+tone[e.kind]+'。';
    const middle=nested?'这十年的背景是'+context[longName][0]+'。':'';
    const scene=role===e.palace?e.line+'。':(scope==='yearly'?'这一年':'这十年')+'可能先在“'+context[role][0]+'”上出现变化，例如'+context[role][{禄:1,权:2,科:3,忌:4}[e.kind]]+'。落到本命'+title(e.palace)+'，具体可能表现为'+e.line+'。';
    return {...e,reason:reason+middle+e.layerText,scene};
  });
  const stories=early?[]:inferScenarios(details,rooms,work);
  return {rows,events:details,stories};
}
