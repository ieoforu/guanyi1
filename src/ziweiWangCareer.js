import {reviewWangReading} from './ziweiWangReading.js';
import {reviewWangBorrowing} from './ziweiWangBorrowing.js';
import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';

export const WANG_CAREER_NAMED_STARS=Object.freeze(['天官','天福','恩光','天贵','三台','八座','台辅','封诰','天巫']);
export const WANG_CAREER_SOURCE=Object.freeze({...WANG_TIMING_SOURCE,pages:[107,108,116,117,118,158,159,160],locator:'第158页官禄两例中的讲义节引及第159—160页对照例；原位术语据第107—108页，空宫参照据第116—118页',identity:'第158页引用另一讲义且含省略号，未核为完整条文。这里只核贪狼原位坐官禄的入口、当前四化及点名杂曜的位置；不采用两例的职业、品行、成败或应期结论。'});
const majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0]))),kinds=['禄','权','科','忌'],mod=n=>(n%12+12)%12;
const pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi});
const relation=offset=>offset===0?'本宫原位同度':offset===6?'对宫原位拱照':offset===4||offset===8?'三合原位会照':'原位在官禄四正之外';
const boundary='本项只展开指定文件官禄两例的有限条件。四化沿当前软件所选表，不宣称与节引讲义的完整四化体系相同；同度、对宫拱照、三合会照与空宫参照分别保留。未把点名九曜全到齐设成原文门槛，也不以数量评分。不能由贪狼或这些位置确定职业身份、适合任职或创业、正式晋升、事业成败及发生年月。';

export function reviewWangCareerTanLang(candidate){
 const source=WANG_CAREER_SOURCE,held=reason=>({status:'held',reason,source,boundary,rows:[],transforms:[],sourceRuleComplete:false,requirements:[{id:'wang-career-frame',status:'held',text:reason}]});
 let frame;try{frame=reviewWangReading(candidate,{name:'官禄贪狼条文入口',palaces:['官禄']});}catch{return held('当前本命宫位或星曜资料不足。');}
 if(frame.status!=='ready')return held(frame.reason);
 const ps=candidate.chart.palaces,majors=ps.flatMap(p=>p.majorStars);
 if(majors.length!==14||new Set(majors.map(s=>s?.name)).size!==14||majors.some(s=>!majorNames.has(s?.name)))return held('十四主星缺失、重复或未知，不能确认贪狼是否原位坐官禄。');
 if(ps.some(p=>typeof p.ganzhi!=='string'||!(/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u).test(p.ganzhi)||p.ganzhi[1]!==p.branch))return held('本命宫干支与地支不对应。');
 const anchor=ps.find(p=>p.name==='官禄'),origin=ps.find(p=>p.majorStars.some(s=>s.name==='贪狼')),applies=origin.branchIndex===anchor.branchIndex;
 const inventory=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({p,s}))),yearStem=candidate.chart.rawDates?.chineseDate?.yearly?.[0],table=candidate.options?.config?.mutagens?.[yearStem],adopted=inventory.filter(({s})=>s.mutagen);
 const transformsComplete=Array.isArray(table)&&table.length===4&&new Set(table).size===4&&adopted.length===4&&kinds.every((k,i)=>adopted.filter(({s})=>s.mutagen===k&&s.name===table[i]).length===1&&inventory.filter(({s})=>s.name===table[i]).length===1);
 const borrowing=applies?reviewWangBorrowing(candidate.chart,anchor.branchIndex):null,borrowingComplete=borrowing?.status==='ready'&&borrowing.rows.every(r=>r.status==='ready');
 const row=name=>{
  const hits=ps.flatMap(p=>[...p.majorStars,...p.supportStars,...(Array.isArray(p.adjectiveStars)?p.adjectiveStars:[])].filter(s=>s?.name===name).map(s=>({p,s})));
  if(hits.length!==1)return {name,status:'held',reason:hits.length?'原位重复，不任选一条作为条文前提。':'原位清单缺失，不当作本条未见。',routes:[]};
  const [{p,s}]=hits,offset=mod(p.branchIndex-anchor.branchIndex),nativeInQuartet=[0,4,8,6].includes(offset),routes=borrowing?.status==='ready'?borrowing.rows.flatMap(r=>[['own',r.own],['opposite-reference',r.borrowed]].flatMap(([kind,ss])=>ss.some(x=>x.name===name&&x.sourceBranchIndex===p.branchIndex)?[{kind,relation:r.relation,target:r.target}]:[])):[];
  return {name,status:'ready',origin:pack(p),nativeId:`wang:star:${p.branchIndex}:${name}`,brightness:s.brightness||'',mutagen:s.mutagen||'',mutagenReady:transformsComplete,offset,nativeRelation:relation(offset),nativeInQuartet,routes,readingState:nativeInQuartet?'native':routes.length?'opposite-reference':borrowingComplete?'outside-scope':'held'};
 };
 const rows=['贪狼',...(applies?WANG_CAREER_NAMED_STARS:[])].map(row),transforms=applies&&transformsComplete?kinds.map((kind,i)=>({...row(table[i]),kind})):[];
 const requirements=applies?[
  {id:'wang-career-excerpt',status:'held',text:'第158页仍是含省略号的讲义节引。已另核到讲义网页转录的上下文，见独立转录条目；两者与印本版本的对应仍待核，不以另一转录解除本文件省略项待核。'},
  {id:'wang-career-categories',status:'held',text:'本段的辅佐诸曜及煞忌刑耗采用范围尚未核定，不用软件分类或其他章节名录补齐。'},
  {id:'wang-career-quantifiers',status:'held',text:'化禄、化权、化科及点名杂曜的完整会照门槛、组合和取舍尚未核定；逐项列位置，不擅定全有、任一或数量标准。'},
 ]:[];
 if(applies&&!transformsComplete)requirements.push({id:'wang-career-transformations',status:'held',text:'当前生年四化与所选表或承化原位不对应，四化条件待核。'});
 if(applies&&!borrowingComplete)requirements.push({id:'wang-career-borrowing',status:'held',text:borrowing?.reason||'官禄四正的完整空宫参照仍待核；已知原位保留，不据部分路径认定未见。'});
 for(const r of rows.filter(r=>r.status==='held'||applies&&r.readingState==='held'))requirements.push({id:'wang-career-star:'+r.name,status:'held',text:r.name+'的完整原位或进入路径待核。'});
 for(const r of transforms.filter(r=>r.status==='held'||r.readingState==='held'))requirements.push({id:'wang-career-transformation:'+r.kind,status:'held',text:`当前${r.name}化${r.kind}的唯一原位或完整进入路径待核，不以其他同名记录补齐。`});
 return {status:requirements.length?'partial':'ready',applies,anchor:pack(anchor),origin:pack(origin),rows,transforms,transformsComplete,yearStem:yearStem||null,adoptedTable:Array.isArray(table)?[...table]:null,borrowingComplete,requirements,sourceRuleComplete:false,source,boundary};
}

const positionText=r=>r.status==='held'?r.name+'原位待核':`${r.name}原在${r.origin.name}（${r.origin.ganzhi}），${r.nativeRelation}${r.readingState==='opposite-reference'?'；另经空宫对宫参照进入阅读范围，原位不移动':r.readingState==='held'?'；完整参照范围仍待核':''}`;
export function buildWangCareerSynthesis(candidate){
 const r=reviewWangCareerTanLang(candidate),source=r.source,roles=createZiweiRoleScope(),evidence=new Map(),refs=[],checks=[];
 const add=(id,text,fact,role)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);refs.push(id);};
 const native=(row,role)=>add(row.nativeId,`${row.name}${row.brightness?'〔'+row.brightness+'〕':''}${row.mutagenReady?(row.mutagen?'化'+row.mutagen:''):'（四化身份待核）'}，原位${row.origin.name}（${row.origin.ganzhi}）`,{scope:'natal-source-review',status:row.mutagenReady?'ready':'held',name:row.name,branchIndex:row.origin.branchIndex,palace:row.origin.name,ganzhi:row.origin.ganzhi,brightness:row.brightness,mutagen:row.mutagen},role);
 for(const row of r.rows){
  checks.push({id:'star:'+row.name,text:positionText(row)});if(row.status!=='ready')continue;
  const role=row.name==='贪狼'?'官禄贪狼条文的原位适用入口':'官禄节引点名杂曜的原位与进入路径';native(row,role);
  if(r.applies)add('wang:career-reading:'+row.name,positionText(row),{scope:'wang-career-star-in-reading',status:row.readingState==='held'?'held':'ready',anchor:r.anchor,name:row.name,origin:row.origin,nativeRelation:row.nativeRelation,readingState:row.readingState,routes:row.routes},role);
 }
 for(const row of r.transforms){const role='官禄节引的当前生年'+row.kind+'原位，未代作作者完整四化';if(row.status==='ready')native(row,role);const text=`当前所选表${row.name}化${row.kind}：${positionText(row)}。`;checks.push({id:'transform:'+row.kind,text});add('wang:career-transformation:'+row.kind,text,{scope:'wang-career-current-transformation',status:row.status==='ready'&&row.readingState!=='held'?'ready':'held',kind:row.kind,star:row.name,origin:row.origin||null,yearStem:r.yearStem,adoptedTable:r.adoptedTable,nativeRelation:row.nativeRelation||null,readingState:row.readingState||'held',routes:row.routes},role);}
 const text=r.status==='held'?r.reason:r.applies?'贪狼原位坐官禄，符合本节核对入口。第158页节引还涉及四化、辅佐与点名杂曜；第159页另用条件不同的例子作对照。以下保留各项当前原位及参照路径，不由同一主星选定职业身份、成败或晋升结果。':`当前贪狼原在${r.origin.name}（${r.origin.ganzhi}），不套入贪狼原位坐官禄这一入口；空宫参照也不改称原位坐守。`;
 const stateRole='官禄节引的适用入口及未核条件';add('wang:career:tan-lang-condition',text,{scope:'wang-career-tan-lang-condition',status:r.status==='held'||r.applies?'held':'ready',applies:r.applies??null,anchor:r.anchor||null,origin:r.origin||null,sourceRuleComplete:false,requirements:r.requirements},stateRole);
 return {findings:[roles.finish({id:'source:wang:career:tan-lang',title:'官禄贪狼：四化与点名杂曜逐项核对',status:r.status==='held'||r.applies?'held':'ready',source,text,refs:[...new Set(refs)],checks,qualification:boundary,coverageKind:'topic-specific',condition:{applies:r.applies??null,anchor:r.anchor||null,sourceRuleComplete:false,transformsComplete:r.transformsComplete??false,borrowingComplete:r.borrowingComplete??false,namedStars:[...WANG_CAREER_NAMED_STARS],requirements:r.requirements}})],evidence:[...evidence.values()]};
}
