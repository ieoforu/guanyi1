import {calculateZiweiHoroscope} from './ziweiCalculationScope.js';
import {WANG_ANNOTATED_MUTAGENS,LU_WANG_MUTAGEN_SOURCES} from './data/ziweiLuMutagens.js';
import {ZIWEI_SOFTWARE_TRANSFORMATIONS,ZIWEI_TRANSFORMATION_SOURCES} from './data/ziweiTransformations.js';
import {FEIXING_REFERENCE_TABLE,FEIXING_SOURCES} from './ziweiFeixing.js';
import {reviewFeixingFrame} from './ziweiFeixingFrame.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
const kinds=['禄','权','科','忌'],stems=Object.keys(WANG_ANNOTATED_MUTAGENS),nameOf=n=>n==='仆役'?'交友':n;
const frame=p=>p&&JSON.stringify([p.name,p.index,p.heavenlyStem,p.earthlyBranch,Array.isArray(p.palaceNames)?p.palaceNames.map(nameOf):null]);
const validRow=row=>Array.isArray(row)&&row.length===4&&new Set(row).size===4&&row.every(s=>typeof s==='string'&&s);

// A lookup at the same already-selected stem. These references do not create
// either author's period frame, calendar, decade start or event interpretation.
export function reviewZiweiTransformationScopes(candidate,periods,query,branchIndex){
 const ps=candidate?.chart?.palaces,active=candidate?.options?.config?.mutagens,yearStem=candidate?.chart?.rawDates?.chineseDate?.yearly?.[0];
 const boundary='本命位置沿当前候选，宫干与运限天干取当前软件配置。这里只在同一天干下分别查三张表并定位承化星，不生成王氏或张氏的完整运限盘，不替代各自年界、起运、月日时公式、体用与事件取舍。日时公式中的来源差异与待核仍见运限定位对照，不因本处查表解除。';
 const held=reason=>({status:'held',reason,layers:[],hasDifferences:false,boundary,eventMergeStatus:'held'});
 if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||p.branchIndex!==(p.index+2)%12||p.ganzhi!==p.heavenlyStem+p.branch||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)||[...p.majorStars,...p.supportStars].some(s=>!s||typeof s.name!=='string'||!s.name)))return held('本命宫位、宫干或主辅星资料不足，先复查当前候选。');
 const nativeFrame=reviewFeixingFrame(ps.map(p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,stem:p.heavenlyStem})),yearStem);
 if(nativeFrame.status!=='ready')return held(nativeFrame.reason);
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({s,p})));
 const locate=star=>{
  const hits=all.filter(x=>x.s.name===star);
  if(hits.length!==1)throw new Error(star+'的承化原位缺失或重复。');
  const {s,p}=hits[0];if(s.branchIndex!==p.branchIndex||s.branch!==p.branch||s.palace!==p.name)throw new Error(star+'与本命宫位的对应不一致。');
  return {star,palace:p.name,ganzhi:p.ganzhi,branch:p.branch,branchIndex:p.branchIndex};
 };
 const activeSource={...ZIWEI_TRANSFORMATION_SOURCES.software,id:'IZTRO-2.6.5-ACTIVE-MUTAGEN',title:'iztro 2.6.5 · 当前配置四化表',locator:'固定软件按 candidate.options.config.mutagens 采用的表；不限定为包的默认表。'};
 const sources=[{id:'active',title:'当前配置',source:activeSource,table:active},{id:'wang-annotation',title:'王氏补注采用表',source:LU_WANG_MUTAGEN_SOURCES.annotation,table:WANG_ANNOTATED_MUTAGENS},{id:'zhang-reference',title:'张世贤网页表',source:FEIXING_SOURCES[0],table:FEIXING_REFERENCE_TABLE}];
 const matches=table=>stems.every(stem=>validRow(active?.[stem])&&active[stem].every((s,i)=>s===table[stem][i]));
 const activeTable=matches(WANG_ANNOTATED_MUTAGENS)?'王氏补注采用表':matches(ZIWEI_SOFTWARE_TRANSFORMATIONS)?'iztro 通行表':'当前自定义或不完整表';
 let currentPeriods,basis,queryReason='没有明确的当前查询，不沿用旧运限天干。';
 if(query?.date){basis=reviewZiweiPeriodBasis(candidate,query.date,query.timeIndex,periods,{requireMonthly:false});queryReason=basis.status==='ready'?'':basis.reason||'当前查询与运限年龄不对应。';if(!queryReason)try{currentPeriods=calculateZiweiHoroscope(candidate.options,query.date,query.timeIndex);}catch{queryReason='无法按当前候选重新核对查询运限。';}}
 const layer=(key,label,stem,{reason='',actual=null}={})=>{
  if(reason||!stems.includes(stem))return {key,label,stem:stems.includes(stem)?stem:null,status:'held',reason:reason||'本层天干不足，不从公历年份或其他层借填。',rows:[]};
  const activeExpected=active?.[stem],actualMatches=validRow(activeExpected)&&(!actual||actual.length===4&&actual.every((s,i)=>s===activeExpected[i]));
  const rows=kinds.map((kind,i)=>{
   const values=sources.map(source=>{const row=source.table?.[stem],star=validRow(row)?row[i]:null;let position=null,error='';try{if(!star)throw new Error('本层采用的四化表不完整。');if(source.id==='active'&&!actualMatches)throw new Error('本层实际四化标记与当前配置表不对应或不完整。');position=locate(star);}catch(e){error=e.message;}return {id:source.id,title:source.title,source:source.source,status:position?'ready':'held',star,position,reason:error};});
   const known=values.filter(v=>v.status==='ready'),hasDifferences=new Set(known.map(v=>v.star)).size>1;
   return {kind,values,hasDifferences,status:known.length===3?(hasDifferences?'different':'same'):known.length?'partial':'held'};
  });
  const hasDifferences=rows.some(r=>r.hasDifferences),partial=rows.some(r=>['held','partial'].includes(r.status));
  return {key,label,stem,rows,hasDifferences,status:partial?'partial':hasDifferences?'different':'same'};
 };
 const actualNatal=kinds.map(kind=>{const hits=all.filter(x=>x.s.mutagen===kind);return hits.length===1?hits[0].s.name:null;});
 const layers=[layer('origin','本命生年',yearStem,{reason:nativeFrame.year.status!=='ready'?nativeFrame.year.reason:'',actual:actualNatal})];
 const anchor=ps.find(p=>p.branchIndex===branchIndex);
 if(branchIndex!==undefined)layers.push(layer('palace',anchor?`主题主宫${anchor.name}（${anchor.ganzhi}）`:'主题主宫',anchor?.heavenlyStem,{reason:anchor?'':'所选主题主宫不足。'}));
 for(const [key,label] of [['decadal','大限'],['yearly','流年'],['monthly','流月'],['daily','流日'],['hourly','流时']]){
  const p=periods?.[key],expected=currentPeriods?.[key],reason=queryReason||(!p||frame(p)!==frame(expected)?'本层宫位或干支与当前候选、查询及口径不对应，先重新计算。':'');
  if(!reason&&key==='decadal'&&p.name==='童限'){layers.push({key,label,stem:null,status:'not-started',reason:'当前尚未进入大限，不用童限天干补大限四化对照。',rows:[]});continue;}
  const result=layer(key,label,p?.heavenlyStem,{reason,actual:p?.mutagen||[]});
  result.frameOrigin='current-software';
  if(['daily','hourly'].includes(key))result.scopeNote='本层只按当前软件取得的天干查三张表，定位到本命承化原位；不代表该文献的流日、流时公式已经核定或与软件一致，不用于决定事件发生。';
  layers.push(result);
 }
 const hasDifferences=layers.some(l=>l.hasDifferences),partial=layers.some(l=>['held','partial'].includes(l.status));
 return {status:partial?'partial':hasDifferences?'different':'same',activeTable,layers,hasDifferences,queryDate:query?.date||null,queryTimeIndex:query?.timeIndex??null,queryHour:basis?.hour||null,effectiveDate:basis?.effectiveDate||null,
  summary:hasDifferences?'本题所用天干下，三张表存在承化星差异；相同宫位也不把不同承化星合成一项。':partial?'部分层次或承化原位待核，不把缺资料算作三表一致。':'本题所列天干下承化星相同；这不证明三套完整体系相同。',
  decision:'当前盘面及软件运限继续采用同一张已选表；两份参考资料各自查表。差异保留原位与出处，跨表事件合读暂缓；这里不自动切换设置。',boundary,eventMergeStatus:'held'};
}
