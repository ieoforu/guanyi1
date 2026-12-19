import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewWangTiming,WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {reviewFeixingTiming,FEIXING_TIMING_SOURCES} from './ziweiFeixingTiming.js';
import {reviewWangLectureHour,WANG_LECTURE_HOUR_SOURCE} from './ziweiWangLectureHour.js';

const layers=[['monthly','流月'],['daily','流日'],['hourly','流时']];
const safe=fn=>{try{return fn();}catch(e){return {status:'held',reason:e.message};}};
const validLanding=p=>p&&ZIWEI_PALACE_NAMES.includes(p.name)&&Number.isInteger(p.index)&&p.index>=0&&p.index<12&&p.branchIndex===(p.index+2)%12&&p.branch===ZIWEI_BRANCHES[p.branchIndex]&&/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(p.ganzhi)&&p.ganzhi[1]===p.branch;
const pack=p=>p?{name:p.name,ganzhi:p.ganzhi,branch:p.branch,branchIndex:p.branchIndex,index:p.index}:null;
const landingText=p=>`${p.branch} → 本命${p.name}（${p.ganzhi}）`;
const softwareSource={title:'iztro · 运限计算',url:'https://docs.iztro.com/posts/horoscope'};

// Compare already implemented position formulas. This makes no decision about
// which author's event/timing interpretation is valid, and never rewrites a chart.
export function reviewZiweiFlowMethods(candidate,periods,query){
 if(!query)return {status:'inactive',facets:[],hasDifferences:false};
 const ps=candidate?.chart?.palaces,chartReady=Array.isArray(ps)&&ps.length===12&&ps.every(validLanding)&&new Set(ps.map(p=>p.index)).size===12&&new Set(ps.map(p=>p.name)).size===12;
 const invalid={status:'held',reason:'本命宫名、宫干或地支索引不足，先复核当前候选。'};
 const wang=chartReady?safe(()=>reviewWangTiming(candidate,query.date,query.timeIndex,periods)):invalid;
 const zhang=chartReady?safe(()=>reviewFeixingTiming(candidate,query.date,query.timeIndex,periods)):invalid;
 const lecture=chartReady?safe(()=>reviewWangLectureHour(candidate,query.date,query.timeIndex)):invalid;
 const byBranch=branch=>pack(ps?.find(p=>p.branch===branch));
 const facets=layers.map(([key,label],i)=>{
  const w=wang.rows?.find(r=>r.key===key),z=zhang.rows?.find(r=>r.key===key);
  const wp=wang.status==='review'&&w&&w.referenceStatus!=='held'?byBranch(w.branch):null,zp=zhang.status==='review'&&z?.referenceStatus==='ready'?pack(z.referenceLanding):null;
  const software=[wang.status==='review'&&w?.softwareStatus==='ready'?byBranch(w.softwareBranch):null,zhang.status==='review'&&z?.softwareStatus==='ready'?pack(z.softwareLanding):null].filter(validLanding);
  const softwareDisagrees=new Set(software.map(p=>JSON.stringify(p))).size>1,sp=softwareDisagrees?null:software[0]||null;
  const value=(id,title,p,source,rule,reason)=>({id,title,status:validLanding(p)?'ready':'held',position:validLanding(p)?p:null,text:validLanding(p)?landingText(p):reason,source,rule});
  const values=[
   value('software','当前软件配置',sp,softwareSource,'沿当前所选年界、换日、闰月与运限配置显示计算位置。',softwareDisagrees?'两份对照中的软件位置不一致，先重新计算当前盘面。':w?.softwareReason||z?.softwareReason||'当前软件本层对照不足或运限已不对应，暂缓比较。'),
   value('wang-reference','指定王氏文献',wp,{...WANG_TIMING_SOURCE,pages:i===0?[81,82,85,86]:[86,87]},w?.rule||'',wang.reason||'该层公式或输入仍待核。'),
   value('zhang-reference','张世贤网页资料',zp,FEIXING_TIMING_SOURCES[i===2?1:0],z?.rule||'',z?.reason||zhang.reason||'该层公式或输入仍待核。'),
  ];
  if(key==='hourly')values.push({...value('wang-lecture-hourly','讲义网页转录 · 固定地支起法',lecture.status==='ready'?lecture.position:null,WANG_LECTURE_HOUR_SOURCE,lecture.rule||'',lecture.reason||'本节流时位置仍待核。'),sourceStatus:'transcription-only',sourceRuleComplete:false,qualification:lecture.qualification||'网页转录的印本版次及书影仍待核。'});
  const known=values.filter(v=>v.status==='ready'),hasDifferences=new Set(known.map(v=>v.position.branchIndex)).size>1;
  const status=known.length===values.length?(hasDifferences?'different':'same'):known.length?'partial':'held';
  return {key,label,status,hasDifferences,values,
   summary:status==='same'?'本次已列位置相同，仍只说明定位相合。':hasDifferences?'已知位置存在差异，分别保留各自公式。':status==='partial'?'部分公式或对照待核，不把缺资料算作一致或冲突。':'本层资料不足，暂不比较。'};
 });
 const different=facets.filter(f=>f.hasDifferences),incomplete=facets.some(f=>['partial','held'].includes(f.status));
 return {status:incomplete?'partial':different.length?'different':'same',facets,hasDifferences:different.length>0,
  query:{date:query.date,timeIndex:query.timeIndex,effectiveDate:zhang.scope?.effectiveDate||wang.scope?.effectiveDate||lecture.scope?.effectiveDate||null},
  summary:different.length?`本次${different.map(f=>f.label).join('、')}的已知位置存在差异，先核对计算口径。`:incomplete?'本次时间公式还有待核部分，不能宣称各体系已经一致。':'本次流月、流日、流时定位相合；这不等于完整推断体系一致。',
  decision:'当前命盘继续按已选软件配置显示。指定王氏重排本、讲义网页转录与张世贤网页的公式各自保留；转录不会解除另一版本的待核。在原文、版本及适用条件尚未统一前，暂缓跨体系的事件和应期合读。此处不自动替换排盘设置，也不按结果是否有利选择公式。',
  boundary:'仅比较当前候选、查询日与时辰下的位置公式；不同位置不等于哪一套已被证实正确，相同位置也不增加事件概率。未核定的闰月部分继续暂停，不借另一资料补齐。',
  eventMergeStatus:'held'};
}
