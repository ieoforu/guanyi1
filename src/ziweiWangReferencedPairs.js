import {reviewWangBorrowing} from './ziweiWangBorrowing.js';
import {reviewWangPairs,WANG_PAIR_SOURCE,WANG_STAR_PAIRS} from './ziweiWangPairs.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
export const WANG_REFERENCED_PAIR_SOURCE={...WANG_PAIR_SOURCE,pages:[116,117,118,120,121,122,124],identity:'指定重排本逐宫借入完整星系、见星寻偶的位置原则及第124页的衔接例题。以下核对星曜进入阅读范围的路径，不扩展例题为通用格局判法。'};
export const WANG_REFERENCED_PAIR_EXAMPLE=Object.freeze(['左辅-右弼','文昌-文曲','三台-八座','龙池-凤阁','台辅-封诰']);
const boundary='同一星曜经本有与参照路径进入时仍只有一个本命原位，不从参照位置新造同宫、四化或强弱分数。两星进入同一阅读范围，不等于已符合已核原位关系或完整格局。第124页所列五对还处在太阳巨门、日生及其他条件的具体例题中，本项不迁移其地位或家族结局。本命四化随原星保留，本项未混入运限四化或宫干飞化。';

export function reviewWangReferencedPairs(chart,branchIndex){
 const source=WANG_REFERENCED_PAIR_SOURCE,held=reason=>({status:'held',complete:false,reason,source,rows:[],present:[],examplePairIds:WANG_REFERENCED_PAIR_EXAMPLE,boundary});
 const borrowing=reviewWangBorrowing(chart,branchIndex);
 if(borrowing.status!=='ready')return held(borrowing.reason);
 const ps=chart.palaces;
 if(ps.some(p=>typeof p.name!=='string'||!p.name||p.branch!==ZIWEI_BRANCHES[p.branchIndex])||new Set(ps.map(p=>p.name)).size!==12)return held('本命宫名或地支资料不对应，暂缓借星后的对星路径。');
 const native=reviewWangPairs(chart,branchIndex),all=ps.flatMap(p=>[['main',p.majorStars],['support',p.supportStars],['other',p.adjectiveStars]].flatMap(([group,ss])=>ss.map(s=>({name:s.name,group,brightness:s.brightness||null,mutagen:s.mutagen||null,sourcePalace:p.name,sourceBranch:p.branch,sourceBranchIndex:p.branchIndex}))));
 const borrowingComplete=borrowing.rows.every(r=>r.status==='ready');
 const routes=s=>borrowing.rows.flatMap(r=>[['own',r.own],['opposite-reference',r.borrowed]].flatMap(([kind,ss])=>ss.some(x=>x.name===s.name&&x.group===s.group&&x.sourceBranchIndex===s.sourceBranchIndex)?[{kind,relation:r.relation,target:{...r.target}}]:[]));
 const rows=WANG_STAR_PAIRS.map(pair=>{
  const hits=pair.stars.map(name=>all.filter(s=>s.name===name)),members=hits.filter(h=>h.length===1).map(([s])=>({...s,routes:routes(s)})),missingStars=pair.stars.filter((_,i)=>hits[i].length===0),duplicateStars=pair.stars.filter((_,i)=>hits[i].length>1),original=native.rows.find(r=>r.id===pair.id);
  const common={...pair,exampleListed:WANG_REFERENCED_PAIR_EXAMPLE.includes(pair.id),members,missingStars,duplicateStars,nativeRelation:original?.relation||null,nativeLabel:original?.label||null,nativeRelationBasis:original?.relationBasis||null};
  if(missingStars.length||duplicateStars.length)return {...common,status:'held',nativePresent:false,requiresReference:false,reason:'对星成员缺失或重复，只保留位置明确的成员，不任选一颗补齐。'};
  const present=members.every(s=>s.routes.length),nativePresent=members.every(s=>s.routes.some(r=>r.kind==='own'));
  if(!present&&!borrowingComplete)return {...common,status:'held',nativePresent,requiresReference:false,reason:'另有空宫与对宫主星资料不齐，不能把尚未进入范围当作完整未见。'};
  return {...common,status:present?'present':'outside-scope',nativePresent,requiresReference:present&&!nativePresent,reason:present?nativePresent?'两星本有原位均在阅读四正；参照路径另列，不改变原位关系。':'两星经逐宫完整参照进入同一阅读四正；其中有星曜原位在四正之外。':'完整参照后，两星仍未同时进入本项阅读四正；不据此否定主题或其他组合。'};
 });
 return {status:'ready',complete:borrowingComplete&&rows.every(r=>r.status!=='held'),borrowingComplete,anchor:borrowing.rows[0].target,rows,present:rows.filter(r=>r.status==='present'),examplePairIds:WANG_REFERENCED_PAIR_EXAMPLE,source,boundary};
}

export function wangReferencedPairMemberText(s){
 return `${s.name}原位${s.sourcePalace}（${s.sourceBranch}）${s.routes.length?'：'+s.routes.map(r=>r.kind==='own'?`${r.relation}${r.target.name}本有`:`经${r.relation}${r.target.name}（${r.target.branch}）空宫对宫参照`).join('、'):'；未进入本项阅读四正'}`;
}
