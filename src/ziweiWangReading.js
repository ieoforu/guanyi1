import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {calculateZiweiHoroscope} from './ziweiCalculationScope.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
const mod=n=>(n%12+12)%12;
const nameOf=n=>n==='仆役'?'交友':n;
const kinds=['禄','权','科','忌'];
export const WANG_READING_SOURCE={...WANG_TIMING_SOURCE,pages:[109,110,111,112,113],identity:'已逐页核对指定网络重排本的观察顺序及例题。出版版次、例题完整条件与事件判法仍未核定。'};
// This is a source-guided observation order, not an executable event rule.
// Never infer family wealth, wellbeing, marriage outcome or illness from these rows.
export function reviewWangReading(candidate,topic,periods,query=null){
 const chart=candidate?.chart,ps=chart?.palaces;
 const held=reason=>({status:'held',reason,source:WANG_READING_SOURCE,steps:[]});
 if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p)||new Set(ps.map(p=>p.branchIndex)).size!==12||new Set(ps.map(p=>p.index)).size!==12||new Set(ps.map(p=>p.name)).size!==12||ps.some(p=>!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||!Number.isInteger(p.index)||p.index<0||p.index>11||['majorStars','supportStars'].some(k=>!Array.isArray(p[k])||p[k].some(s=>!s||typeof s.name!=='string'||!s.name.trim()))))return held('十二宫资料不完整，先重新排盘再核对观察顺序。');
 if(ps.some(p=>p.branchIndex!==mod(p.index+2)||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)))return held('本命宫名、地支或寅起索引不对应，先复查排盘资料。');
 if(!Array.isArray(topic?.palaces)||!topic.palaces.length||topic.palaces.some(n=>!ps.some(p=>p.name===n))||['父母','田宅','命宫','福德'].some(n=>!ps.some(p=>p.name===n)))return held('主题或全盘观察所需的宫位缺失。');
 const options=candidate?.options,natalFrame=reviewZiweiCurrentNatalFrame(candidate);
 if(natalFrame.status!=='ready')return held(natalFrame.reason);
 const pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,index:p.index,ganzhi:p.ganzhi,
  stars:p.majorStars.map(s=>({name:s.name,brightness:s.brightness||'未标示',mutagen:s.mutagen||null})),
  natal:[...p.majorStars,...p.supportStars].filter(s=>s.mutagen).map(s=>({star:s.name,kind:s.mutagen})),
  constraints:p.supportStars.filter(s=>s.type==='tough').map(s=>s.name)});
 const quartet=p=>[0,4,8,6].map((o,i)=>({...pack(ps.find(t=>t.branchIndex===mod(p.branchIndex+o))),relation:['本宫','三合','三合','对宫'][i]}));
 const byName=n=>ps.find(p=>p.name===n);
 const anchor=byName(topic.palaces[0]);
 const context=['父母','田宅'].map(n=>pack(byName(n)));
 const paired=['命宫','福德'].map(n=>({name:n,palaces:quartet(byName(n))}));
 const queryBasis=query?.date?reviewZiweiPeriodBasis(candidate,query.date,query.timeIndex,periods):null;
 let queryReason=query&&!queryBasis?'没有明确的当前查询日期与时辰，不沿用旧运限。':queryBasis&&queryBasis.status!=='ready'?(queryBasis.reason||'当前查询虚岁与独立核算不同，先复核日期及年龄。'):'';
 // Matching dates/ages do not establish that a layer belongs to this candidate.
 // Recompute frames once; four-hua completeness remains a separate check so a
 // damaged transformation list does not erase a known, matching palace frame.
 let currentPeriods;
 if(queryBasis?.status==='ready')try{currentPeriods=calculateZiweiHoroscope(options,query.date,query.timeIndex);}catch{queryReason='无法按当前候选与查询重新核对运限，先重新排盘。';}
 const frame=p=>p&&JSON.stringify([p.name,p.index,p.heavenlyStem,p.earthlyBranch,Array.isArray(p.palaceNames)?p.palaceNames.map(nameOf):null]);
 const layers=['decadal','yearly'].map(key=>{
  const p=periods?.[key],name=p?.name||(key==='decadal'?'大限':'流年');
  if(queryReason)return {key,name,status:'held',reason:queryReason,targets:[]};
  if(key==='decadal'&&p?.name==='童限'){
   if(currentPeriods&&frame(p)!==frame(currentPeriods[key]))return {key,name,status:'held',reason:'童限标签或位置与当前候选、查询不对应，不将它认作尚未起运。',targets:[]};
   return {key,name,status:'held',notStarted:true,reason:'尚未进入大限；本节不把软件童限四化套入大限观察顺序，另查童限本宫及三方四正。',targets:[]};
  }
  if(p?.index===-1)return {key,name,status:'held',reason:'尚未进入本层运限，不用占位宫名生成文献观察位置。',targets:[]};
  if(p&&p.name!==(key==='decadal'?'大限':'流年'))return {key,name,status:'held',reason:'运限层次名称不对应，不将其他层位置套入本层观察。',targets:[]};
  if(!p||!Array.isArray(p.palaceNames)||p.palaceNames.length!==12||new Set(p.palaceNames.map(nameOf)).size!==12||topic.palaces.some(n=>!p.palaceNames.some(t=>nameOf(t)===n)))return {key,name,status:'held',reason:`尚无完整${name}宫位，保留本命观察。`,targets:[]};
  if(!Number.isInteger(p.index)||p.index<0||p.index>11||p.palaceNames.some((n,i)=>nameOf(n)!==ZIWEI_PALACE_NAMES[mod(p.index-i)])||!'甲乙丙丁戊己庚辛壬癸'.includes(p.heavenlyStem)||typeof p.heavenlyStem!=='string'||p.heavenlyStem.length!==1||!ZIWEI_BRANCHES.includes(p.earthlyBranch))return {key,name,status:'held',reason:'本层宫名顺序、命宫索引或干支不对应，暂缓文献运限定位。',targets:[]};
  if(currentPeriods&&frame(p)!==frame(currentPeriods[key]))return {key,name,status:'held',reason:'本层宫位或干支与当前候选、查询日期及口径不对应，先重新计算，不沿用其他候选或旧层次。',targets:[]};
  const expected=candidate.options?.config?.mutagens?.[p.heavenlyStem];
  const tableMatches=Array.isArray(p.mutagen)&&p.mutagen.length===4&&new Set(p.mutagen).size===4&&Array.isArray(expected)&&expected.length===4&&p.mutagen.every((s,i)=>s===expected[i]);
  const transforms=(tableMatches?p.mutagen:[]).flatMap((star,i)=>{
   if(!kinds[i])return [];
   const hits=ps.filter(t=>[...t.majorStars,...t.supportStars].some(s=>s.name===star));
   return hits.length===1?[{star,kind:kinds[i],branchIndex:hits[0].branchIndex,palace:hits[0].name}]:[];
  });
  const target=n=>{
   const landing=ps.find(t=>nameOf(p.palaceNames[t.index])===n),surrounding=quartet(landing);
   return {name:n,landing:pack(landing),surrounding,transforms:transforms.filter(t=>surrounding.some(s=>s.branchIndex===t.branchIndex))};
  };
  return {key,name,status:'ready',ganzhi:p.heavenlyStem+p.earthlyBranch,targets:topic.palaces.map(target),pairedTargets:['命宫','福德'].map(target),transformsComplete:transforms.length===4&&new Set(transforms.map(t=>t.star)).size===4,
   transformsReason:!tableMatches?'本层四化清单与当前所选四化表不对应或不完整，暂不展开四化联系。':transforms.length!==4?'本层四化承星位置缺失或重复，暂不作完整交叉核对。':''};
 });
 return {status:'ready',source:WANG_READING_SOURCE,context,paired,focus:{name:topic.name,palaces:quartet(anchor)},layers,queryBasis,
  steps:[{id:'context',title:'父母、田宅：先核实家庭与居住条件',pages:'PDF 第110页',note:'先列两宫事实，再核实实际支持、居住与资源条件。宫位本身不能证明家境或资产。'},
   {id:'paired',title:'命宫与福德：并看外在处境和内在感受',pages:'PDF 第110—111页',note:'两宫各自展开三方四正；现实进展与主观感受可以不同，不互相替代。'},
   {id:'focus',title:'回到具体问题，复查对应宫位',pages:'PDF 第111—112页',note:'以下主题入口采用观易的主题分类。文献例题提示要继续检查相关宫位，不能从单一组合直接确定事件。'},
   {id:'layers',title:'再查大限、流年，区分重复与变化',pages:'PDF 第112—113页',note:'以每层实际宫名定位，再与本命对应。例题中的具体结果不迁移到当前盘；相似联系也不能确定同一事件。'}],
  boundary:'本节实现文献中的观察顺序与本盘位置核对，未实现该书完整事件判法。没有从星曜推断家庭贫富、婚姻结果或疾病。'};
}

