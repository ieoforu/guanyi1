import {reviewWangReferencedPairs,wangReferencedPairMemberText} from './ziweiWangReferencedPairs.js';
import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';

export const WANG_RELATIONSHIP_PAIR_SOURCE=Object.freeze({...WANG_TIMING_SOURCE,pages:[107,108,116,117,118,125,133,134,136],locator:'第134页六亲宫单星须详查的提醒及第133—134页兄弟宫的同门同事、密切朋友角色；第136页父母、夫妻宫的辅弼、魁钺、昌曲单见例；事业父母宫角色另据第125页，见星范围与空宫参照另据第107—108、116—118页',identity:'只复现三组对星在父母、兄弟、夫妻阅读范围的出现条件，不迁移例题的婚姻、亲属或人事结局。与印本版次对应仍未核。'});
const pairIds=['左辅-右弼','天魁-天钺','文昌-文曲'],supported=['父母','兄弟','夫妻'],majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0])));
const boundary='本项只核三组对星是否齐见、单见或未进入已检查范围；单见提示继续详查，不确定亲属、同事或伴侣的能力、品行、支持与关系结果。两星齐见也不保证条件齐备。原位与空宫参照路径分别保留，同一颗星经过多条路径仍只算一颗；不以数量评分，也不移用例题的离异、再婚、牵连或发生年月。';
const pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi});

export function reviewWangRelationshipPairs(chart,branchIndex){
 const source=WANG_RELATIONSHIP_PAIR_SOURCE,held=reason=>({status:'held',reason,source,boundary,rows:[],sourceRuleComplete:false}),ps=chart?.palaces;
 if(!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11||!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||new Set(ps.map(p=>p?.name)).size!==12||ps.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)||typeof p.ganzhi!=='string'||!(/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u).test(p.ganzhi)||p.ganzhi[1]!==p.branch||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)))return held('当前十二宫、宫名或主辅星资料不足，暂缓关系宫位的对星核对。');
 const anchor=ps.find(p=>p.branchIndex===branchIndex);
 if(!supported.includes(anchor.name))return {status:'not-applicable',source,boundary,rows:[],sourceRuleComplete:false};
 const majors=ps.flatMap(p=>p.majorStars);
 if(majors.length!==14||new Set(majors.map(s=>s?.name)).size!==14||majors.some(s=>!majorNames.has(s?.name)))return held('十四主星存在缺失、重复或未知项，不能先把缺清单当成空宫，再判断对星单见。');
 const r=reviewWangReferencedPairs(chart,branchIndex);
 if(r.status!=='ready')return held(r.reason);
 const rows=pairIds.map(id=>{
  const p=r.rows.find(p=>p.id===id),members=p.members.map(s=>({...s,inScope:s.routes.length>0})),seen=members.filter(s=>s.inScope).map(s=>s.name),outside=members.filter(s=>!s.inScope).map(s=>s.name);
  // Presence is known from a valid route. Single/absence additionally require
  // complete borrowing; missing or duplicated counterparts never mean single.
  const pending=p.status==='held'||seen.length<2&&!r.borrowingComplete,status=pending?'held':seen.length===2?'paired':seen.length===1?'single':'outside-scope';
  const label=status==='held'?'成员或参照资料待核':status==='paired'?'两星齐见':status==='single'?'只见'+seen[0]:'本范围两星均未见';
  return {id,stars:[...p.stars],status,label,members,seen,outside,missingStars:[...p.missingStars],duplicateStars:[...p.duplicateStars],reason:pending?p.reason:status==='single'?outside[0]+'原位已知，但没有进入本宫及逐宫参照的四正范围；不表示原盘缺少这颗星。':status==='paired'?'两星均有明确的本有或空宫参照路径；不把参照位置改成原位同宫。':'两颗星的原位已知，均未进入本次完整检查的阅读范围。'};
 });
 return {status:rows.some(p=>p.status==='held')?'partial':'ready',source,boundary,anchor:pack(anchor),borrowingComplete:r.borrowingComplete,sourceRuleComplete:false,rows};
}

const contexts={
 career:{palaces:['父母','兄弟'],text:'父母宫沿已核上司观察角色，兄弟宫可另作同门、同事及关系密切朋友的观察入口。实际关系身份仍须核实；两宫不替代官禄主宫。'},
 family:{palaces:['父母','兄弟'],text:'分别核父母与兄弟宫的三组对星；亲子、照护分工与现实支持仍按本题条件核实。'},
 romance:{palaces:['夫妻'],text:'以夫妻宫为关系观察入口；恋爱意愿、是否确认关系与婚姻状态分别核实。'},
 marriage:{palaces:['夫妻'],text:'以夫妻宫为关系观察入口；不由对星齐见或单见确认登记、复合、分居与离婚。'},
};
export function buildWangRelationshipPairSynthesis(candidate,topicId){
 const context=contexts[topicId];if(!context)return {findings:[],evidence:[]};
 const source=WANG_RELATIONSHIP_PAIR_SOURCE,evidence=new Map(),scope=createZiweiRoleScope(),refs=[],checks=[],reviews=[];
 const add=(id,text,fact,role)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);scope.record(id,role);refs.push(id);};
 for(const name of context.palaces){
  const anchor=candidate?.chart?.palaces?.find(p=>p?.name===name),r=reviewWangRelationshipPairs(candidate?.chart,anchor?.branchIndex);reviews.push({name,...r});
  if(!r.rows.length){checks.push({id:name+':held',text:name+'：'+(r.reason||'当前资料仍待核。')});continue;}
  for(const row of r.rows){
   for(const s of row.members){const p=candidate.chart.palaces.find(p=>p.branchIndex===s.sourceBranchIndex),id=`wang:star:${p.branchIndex}:${s.name}`;
    add(id,`${s.name}${s.brightness?'〔'+s.brightness+'〕':''}${s.mutagen?'化'+s.mutagen:''}，原位${p.name}（${p.ganzhi}）`,{scope:'natal-source-review',name:s.name,branchIndex:p.branchIndex,palace:p.name,ganzhi:p.ganzhi,brightness:s.brightness||'',mutagen:s.mutagen||''},name+'对星核对的'+(s.inScope?'本有或对宫参照原位':'范围外对应星原位'));
   }
   const id=`wang:relationship-pair:${name}:${row.id}`,text=`${name}（${r.anchor.ganzhi}）的${row.stars.join('、')}：${row.label}。${row.reason}`;
   add(id,text,{scope:'wang-relationship-pair',status:row.status==='held'?'held':'ready',anchor:r.anchor,pairId:row.id,state:row.status,borrowingComplete:r.borrowingComplete,seen:row.seen,outside:row.outside,members:row.members,missingStars:row.missingStars,duplicateStars:row.duplicateStars},name+'三组对星的出现条件');
   checks.push({id:name+':'+row.id,text:text+' '+row.members.map(wangReferencedPairMemberText).join('；')});
  }
 }
 const pending=reviews.some(r=>r.status!=='ready'),summaries=reviews.flatMap(r=>r.rows.filter(p=>p.status==='single').map(p=>r.name+'四正只见'+p.seen[0]+'，对应的'+p.outside[0]+'在本范围之外'));
 const f=scope.finish({id:'source:wang:relationship-pairs',title:'关系宫位的辅佐对星：单见与齐见分别核对',status:pending?'held':'ready',coverageKind:'topic-specific',source,refs:[...new Set(refs)],checks,
  text:context.text+' '+(summaries.length?summaries.join('；')+'。':'已核部分没有列出单见项；各对实际状态仍分别展开。')+(pending?'部分成员或参照资料尚待核，不能概括为全部齐见或未见。':''),
  condition:{topicId,sourceRuleComplete:false,palaces:reviews.map(r=>({name:r.name,status:r.status,anchor:r.anchor||null,borrowingComplete:r.borrowingComplete??false,rows:r.rows})),requirements:reviews.filter(r=>r.status!=='ready').map(r=>({id:'relationship-pairs:'+r.name,status:'held',text:r.reason||r.name+'的成员或参照条件未齐。'}))},qualification:boundary+' 主题入口与展示顺序由观易组织；本项未实现原文完整六亲判法。'});
 return {findings:[f],evidence:[...evidence.values()]};
}
