// SQ-2011 pp.146–148. Branch candidates are conditional rule facts, not dates.
import {analyzeTimingScale} from './qimenTimingScale.js';
import {analyzeRoleVoidTiming} from './qimenRoleVoidTiming.js';
import {analyzeInstrumentTiming} from './qimenInstrumentTiming.js';
import {analyzeStarDoorTiming} from './qimenStarDoorTiming.js';
import {buildTimingMethodScope} from './qimenTimingMethodScope.js';
const carriedBranch={戊:'子',己:'戌',庚:'申',辛:'午',壬:'辰',癸:'寅'};
const opposite={子:'午',午:'子',丑:'未',未:'丑',寅:'申',申:'寅',卯:'酉',酉:'卯',辰:'戌',戌:'辰',巳:'亥',亥:'巳'};
const combines={子:'丑',丑:'子',寅:'亥',亥:'寅',卯:'戌',戌:'卯',辰:'酉',酉:'辰',巳:'申',申:'巳',午:'未',未:'午'};
const punishmentPalace={戊:3,己:2,庚:8,辛:9,壬:4,癸:4};

export function analyzeQimenTiming(chart,roles,deadline,methodCase=''){
 const inner=chart.dun==='阳'?[1,8,3,4]:[9,2,7,6];
 const positions=roles.map(r=>({roleId:r.id,role:r.label,palace:r.palace,palaceName:r.palaceName,region:inner.includes(r.palace)?'内盘':'外盘'}));
 const scale=analyzeTimingScale(chart,positions);
 const roleVoid=analyzeRoleVoidTiming(chart,roles);
 const movement=[chart.starFuyin?'九星伏吟':null,chart.doorFuyin?'八门伏吟':null,chart.starFanyin?'九星反吟':null,chart.doorFanyin?'八门反吟':null].filter(Boolean);
 const branch=carriedBranch[chart.hidden],palace=chart.cells[chart.chief.starTarget];
 if(!branch||!palace)throw new Error('缺少本旬旬首仪或值符落宫，不能核对应期条件。');
 const branches=[...palace.branches],voidBranches=branches.filter(b=>chart.voids.includes(b));
 const voidCoverage=!voidBranches.length?'none':voidBranches.length===branches.length?'full':'partial';
 const checks=[
  {id:'CHIEF-CLASH',name:'值符相冲，以合取支',met:branches.includes(opposite[branch]),candidates:[combines[branch]],fact:branches.includes(opposite[branch])?`${chart.xun}所带${branch}与${palace.name}宫所含${opposite[branch]}相冲`:`${palace.name}宫含${branches.join('、')}，未见与${branch}相冲的${opposite[branch]}`},
  {id:'CHIEF-PUNISH',name:'值符相刑，以合取支',met:punishmentPalace[chart.hidden]===chart.chief.starTarget,candidates:[combines[branch]],fact:`本旬${chart.xun}遁${chart.hidden}临${palace.name}宫，${punishmentPalace[chart.hidden]===chart.chief.starTarget?'符合':'未符合'}本仪刑支宫条件`},
  {id:'CHIEF-VOID',name:voidCoverage==='partial'?'值符宫部分支落空，填实适用待核':'值符落旬空，填实取支',met:voidBranches.length>0,candidates:voidBranches,voidCoverage,fact:`${palace.name}宫含${branches.join('、')}；${voidBranches.length?'本宫「'+voidBranches.join('、')+'」支在本时旬空内':'均不在本时旬空内'}`}
 ].map(x=>({...x,sourceId:'SQ-TIMING',printedPages:[147,148],pdfPages:[165,166]}));
 const routes=checks.filter(x=>x.met),distinct=new Set(routes.map(x=>x.candidates.join('')));
 const instrumentTiming=analyzeInstrumentTiming(chart,checks);
 const starDoorTiming=analyzeStarDoorTiming(chart,instrumentTiming);
 const gates=[
  {id:'TIMING-METHOD-CLASS',status:'分类采用待核',reason:'两书的应期方法范围须先区分；尚未将本题完整成败前提与成功、失败或破获找寻类对应，不把主本转述法内部的先后检查当作所有事项的统一选法。'},
  {id:'TIMING-UNIT',status:'未核定',reason:`${scale.summary} 本版未固定本类别的单位选择，不能用用户截止日期代替单位。`},
  {id:'TIMING-CATEGORY',status:'未核定',reason:({'debt-collection':'借贷追讨章节另有戊会开门、内外盘等快慢提示；它与通用值符法如何配合尚未核齐，未据此选用某个候选支。','civil-job-self':'本书文职原例另用开门旬空取支，但该例的日应期未与记载结果对应；本题采用值符法或开门法的条件尚未核定。','joint-business':'合伙利害、经营收益与签约履约属于不同环节；本题应期所用对象和取法尚未按环节核定。'})[methodCase]||'通用值符法与具体类别原例的取法还需对应；不能从多个候选中任取一个结果。'},
  {id:'TIMING-OUTCOME',status:'未核定',reason:'本事项成败与适用前提尚未完成综合；不能先假定事项必然发生，再配一个时间。'}
 ];
 if(distinct.size>1)gates.push({id:'TIMING-PRIORITY',status:'分支并存',reason:'本局值符相冲或相刑与旬空法同时触发，候选支不一致；原书这几条未给出可直接套用的唯一优先级，全部保留。'});
 if(voidCoverage==='partial')gates.push({id:'TIMING-PARTIAL-VOID',status:'部分支重叠',reason:'值符宫含两支，仅其中一支旬空。本书本段举的是乾宫戌亥双空例；本局只登记空支重叠，尚未认定整宫同空或填实法已适用。'});
 if(roleVoid.groups.some(g=>g.voidBranches.length))gates.push({id:'TIMING-ROLE-VOID-OBJECT',status:'对象与取法待核',reason:'分类角色的旬空重叠已分别登记；尚未选择本题应期对象，也未决定填实或冲实。它与值符法分别保留，不能把所有候选拼成一个日期。'});
 if(instrumentTiming.prerequisite.met===true)gates.push({id:'TIMING-INSTRUMENT-OBJECT',status:'后续对象待选',reason:'值符三项未触发，已登记各天盘六仪的冲合条件；本题采用哪一仪及主寄适用仍须核定，不能把六仪候选合并或任选一项。'});
 gates.push({id:'TIMING-STAR-DOOR-COMPARISON',status:'比较对象与取支待核',reason:'已分列逐仪所乘星、门与宫位的五行比较事实；本题采用哪组比较、怎样对应地支和单位尚未核定，不将同宫误当比和，也不从多个方向任挑一个日期。'});
 const conditionalSummary=routes.length?`本局触发${routes.map(r=>r.name+'（'+r.candidates.join('、')+'）').join('；')}。这些只是取支条件，未选定为本题应期。`:'本局未触发已核的值符冲、刑、旬空取支条件；不据此断定没有应期，也不自动跳到另一种取法。';
 return {version:'GY-QM-TIMING-0.6',sourceId:'SQ-TIMING',methodScope:buildTimingMethodScope(methodCase),positions,movement,scale,roleVoid,instrumentTiming,starDoorTiming,window:deadline,computedDate:null,unit:null,selectedMethod:null,
  chief:{instrument:chart.hidden,xun:chart.xun,branch,palace:chart.chief.starTarget,palaceName:palace.name,branches,voidBranches,voidCoverage},checks,routes,gates,conditionalSummary,
  order:['先核本题目标及完整成败前提，区分事项采用哪类应期方法','再核本题对象与远近快慢，确定年、月、日、时的单位','若采用主本转述法，其内部先核值符、后核值使；先定支、后配干','逐项记录采用方法、相反分支和未满足前提，不因候选不合意而换法'],
  deferred:[
   {name:'六仪对象选择与星门生克',reason:'各仪冲合、先后前提与星门本身五行比较分别登记；本题选用哪一仪、主寄适用、哪组比较及取支与单位仍待核，不跨过前序条件自动配日期。'},
   {name:'用神生旺、墓绝、旬空冲实、冲墓、马星',reason:'须先核对象、条件及单位；未按候选日期的远近任意挑选。'},
   {name:'庚格应期',reason:'原书说明多用于破案与行人走失，不自动套入回款、文职求职或合伙经营。'},
   {name:'值使所临干、值使或时干宫数、日时支关系',reason:'本类别的采用顺序、数值单位与原例尚未核齐，不把宫数直接换算成几天。'}
  ],
  explanation:'已核值符冲、刑、旬空的条件分支，但应期单位、类别取法与成败前提尚未核定，当前不能给出具体日期。',
  boundary:'候选支不等于日期或承诺。内外、伏反吟不按多数表决快慢；多个候选不任选最早一个，截止日期仅为判断窗口。'};
}
