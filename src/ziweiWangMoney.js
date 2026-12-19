import {reviewWangReading} from './ziweiWangReading.js';
import {reviewWangBorrowing} from './ziweiWangBorrowing.js';
import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
const four=['火星','铃星','擎羊','陀罗'],emptyStars=['地空','地劫'],names=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0]))),pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi});
export const WANG_MONEY_TIAN_LIANG_SOURCE=Object.freeze({...WANG_TIMING_SOURCE,pages:[106,107,108,116,117,118,145,146],locator:'第145页天梁原位坐财帛的太阴会合及附加条件；第146页续例；煞曜四／六范围据第106页分别保留，位置与借星另据第107—108、116—118页',identity:'只核指定文件条文的适用入口和已知位置前提；动荡星曜范围、四／六煞采用及完整取舍尚未核定，不迁移例题的财务结果。'});
const boundary='本项仅保留王氏指定资料内部的有限条件，不确定收入、积蓄、破财或发生年月，也不形成交易指令。四煞与空劫分别列出；原文允许有时合称六煞，本条未明确采用范围，不能按结果是否有利挑选。动荡星曜的完整名录与适用条件未核，不用单星基础文案补齐。这些条件不用于解除张氏网页的待核性格前提。';
export const WANG_MONEY_TIAN_LIANG_PREMISE=Object.freeze({star:'太阴',page:145,clause:'必须会合太阴'});

export function reviewWangMoneyTianLiang(candidate){
 const source=WANG_MONEY_TIAN_LIANG_SOURCE,held=reason=>({status:'held',reason,source,boundary,rows:[],requirements:[{id:'wang-money-frame',status:'held',text:reason}],sourceRuleComplete:false});
 let frame;try{frame=reviewWangReading(candidate,{name:'财帛天梁条文',palaces:['财帛']});}catch{return held('当前本命宫位或星曜内容不足，暂缓财务条文核对。');}
 if(frame.status!=='ready')return held(frame.reason);
 const ps=candidate.chart.palaces,majors=ps.flatMap(p=>p.majorStars);
 if(majors.length!==14||new Set(majors.map(s=>s?.name)).size!==14||majors.some(s=>!names.has(s?.name)))return held('十四主星缺失、重复或未知，不能确认天梁是否原位坐财帛。');
 if(ps.some(p=>typeof p.ganzhi!=='string'||!(/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u).test(p.ganzhi)||p.ganzhi[1]!==p.branch))return held('本命宫干支与地支不对应，暂缓财务条文核对。');
 const anchor=ps.find(p=>p.name==='财帛'),origin=ps.find(p=>p.majorStars.some(s=>s.name==='天梁')),applies=origin.branchIndex===anchor.branchIndex;
 const quartet=frame.focus.palaces.map(pack),borrowing=reviewWangBorrowing(candidate.chart,anchor.branchIndex),borrowingComplete=borrowing.status==='ready'&&borrowing.rows.every(r=>r.status==='ready');
 const rows=['天梁',...(applies?[WANG_MONEY_TIAN_LIANG_PREMISE.star,...four,...emptyStars]:[])].map(name=>{
  const hits=ps.flatMap(p=>[...p.majorStars,...p.supportStars,...(Array.isArray(p.adjectiveStars)?p.adjectiveStars:[])].filter(s=>s?.name===name).map(s=>({p,s})));
  if(hits.length!==1)return {name,status:'held',reason:hits.length?'星曜原位重复，不任选一个作为条文前提。':'星曜原位缺失，不将缺清单当作未见。',routes:[]};
  const [{p,s}]=hits,nativeInQuartet=quartet.some(t=>t.branchIndex===p.branchIndex),routes=borrowing.status==='ready'?borrowing.rows.flatMap(r=>[['own',r.own],['opposite-reference',r.borrowed]].flatMap(([kind,ss])=>ss.some(t=>t.name===name&&t.sourceBranchIndex===p.branchIndex)?[{kind,relation:r.relation,target:r.target}]:[])):[];
  const readingState=nativeInQuartet?'native':routes.length?'opposite-reference':borrowingComplete?'outside-scope':'held';
  return {name,status:'ready',origin:pack(p),brightness:s.brightness||'',mutagen:s.mutagen||'',nativeId:`wang:star:${p.branchIndex}:${name}`,nativeInQuartet,readingState,routes};
 });
 const requirements=applies?[
  {id:'wang-money-moving-stars',status:'held',text:'第145页“动荡性质”的完整星曜范围及组合条件尚未核定，不能用观易单星标签替代。'},
  {id:'wang-money-four-or-six',status:'held',text:'第106页分别列四煞与空劫，并说明有时合称六煞；第145页未指明采用范围，保留两组事实，暂缓合判。'},
 ]:[];
 if(applies&&!borrowingComplete)requirements.push({id:'wang-money-borrowing',status:'held',text:borrowing.reason||'财帛四正的完整空宫参照仍待核，不能将范围外位置直接当作未见。'});
 if(applies)for(const row of rows.filter(r=>r.status==='held'||r.readingState==='held'))requirements.push({id:'wang-money-star:'+row.name,status:'held',text:row.name+'的原位或完整进入路径仍待核。'});
 return {status:requirements.length?'partial':'ready',applies,anchor:pack(anchor),origin:pack(origin),quartet,rows,borrowingComplete,requirements,premise:WANG_MONEY_TIAN_LIANG_PREMISE,sourceRuleComplete:false,source,boundary,
  termGroups:{four:[...four],empty:[...emptyStars],adoption:applies?'held':'not-applied'}};
}

const presence=r=>r.status==='held'?r.name+'原位待核':r.readingState==='native'?r.name+'原在'+r.origin.name+'（'+r.origin.ganzhi+'），位于财帛原位四正':r.readingState==='opposite-reference'?r.name+'原在'+r.origin.name+'（'+r.origin.ganzhi+'），经空宫对宫参照进入阅读范围':r.readingState==='outside-scope'?r.name+'原在'+r.origin.name+'（'+r.origin.ganzhi+'），本次完整阅读范围未见':'已知'+r.name+'原在'+r.origin.name+'，完整进入路径待核';
export function buildWangMoneySynthesis(candidate){
 const r=reviewWangMoneyTianLiang(candidate),source=r.source,roles=createZiweiRoleScope(),evidence=[],refs=[],checks=[],base={id:'source:wang:money:tian-liang',title:'财帛天梁：太阴、四煞与空劫分别核对',source,qualification:boundary};
 for(const row of r.rows.filter(r=>r.status==='ready')){
  const role=row.name==='天梁'?'财帛天梁条文的原位适用入口':row.name==='太阴'?'财帛条文的太阴原位与进入路径':four.includes(row.name)?'财帛条文的四煞原位，空劫另列':'财帛条文的空劫原位，未自动并入四煞';
  const native={scope:'natal-source-review',name:row.name,branchIndex:row.origin.branchIndex,palace:row.origin.name,ganzhi:row.origin.ganzhi,brightness:row.brightness,mutagen:row.mutagen};
  evidence.push({id:row.nativeId,text:`${row.name}${row.brightness?'〔'+row.brightness+'〕':''}${row.mutagen?'化'+row.mutagen:''}，原位${row.origin.name}（${row.origin.ganzhi}）`,fact:native,source,roles:[role]});roles.record(row.nativeId,role);refs.push(row.nativeId);
  if(r.applies){const id='wang:money-reading:'+row.name,text=presence(row),state=row.readingState==='held'?'held':'ready';evidence.push({id,text,source,roles:[role],fact:{scope:'wang-money-star-in-reading',status:state,anchor:r.anchor,name:row.name,origin:row.origin,readingState:row.readingState,routes:row.routes}});roles.record(id,role);refs.push(id);checks.push({id:row.name,text});}
 }
 const stateId='wang:money:tian-liang-condition',stateRole='王氏财帛条文的适用状态及未核前提';
 evidence.push({id:stateId,source,roles:[stateRole],text:r.status==='held'?r.reason:r.applies?'天梁原位坐财帛；太阴与所列星曜位置可分别核对，动荡星范围及四／六煞采用仍待核。':'天梁原位不在财帛，本条坐守前提未满足；不以对宫参照替代原位。',fact:{scope:'wang-money-tian-liang-condition',status:r.status==='held'||r.applies?'held':'ready',applies:r.applies??null,anchor:r.anchor||null,origin:r.origin||null,sourceRuleComplete:false,requirements:r.requirements}});roles.record(stateId,stateRole);refs.push(stateId);
 const moon=r.rows.find(r=>r.name===WANG_MONEY_TIAN_LIANG_PREMISE.star),text=r.status==='held'?r.reason:r.applies?`天梁原位坐财帛。指定文件第145页所列会合对象为太阴，以下按该条文核对。${presence(moon)}。四煞的火、铃、羊、陀与地空、地劫分别展开，不按数量抵消。第145页另有动荡星条件及“煞”的采用范围待核，当前不形成完整财务取舍。`:`当前天梁原在${r.origin.name}（${r.origin.ganzhi}）；本条只在天梁原位坐财帛时适用。当前不套入这一条文，也不把其他宫位或借星阅读改成坐守。`;
 return {findings:[roles.finish({...base,status:r.applies||r.status==='held'?'held':'ready',text,refs,checks,coverageKind:'topic-specific',condition:{applies:r.applies??null,premise:r.premise||WANG_MONEY_TIAN_LIANG_PREMISE,anchor:r.anchor||null,quartet:r.quartet||[],borrowingComplete:r.borrowingComplete??false,termGroups:r.termGroups||null,sourceRuleComplete:false,requirements:r.requirements}})],evidence};
}
