import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {matchesZiweiStarLabel} from './ziweiStarLabelMatch.js';
const groups=[['major','majorStars','主星'],['support','supportStars','辅星'],['adjective','adjectiveStars','杂曜']];
const cycles=[['changsheng','changsheng12','长生十二神'],['boshi','boshi12','博士十二神'],['jiangqian','jiangqian12','将前'],['suiqian','suiqian12','岁前']];
export const ZIWEI_STAR_LOOKUP_CATEGORIES=Object.freeze([...groups,...cycles].map(([id,,label])=>Object.freeze({id,label})));
// Index the current natal lists only. No borrowed positions, flow stars or
// literature meanings are inferred, and repeated records remain separate.
export function buildZiweiStarLookup(candidate){
 const rows=[],issues=[],ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps))return {rows,issues:['当前候选的宫位清单待核。']};
 if(ps.length!==12)issues.push('当前宫位清单不完整。');
 for(const [pi,p] of ps.entries()){
  if(!p||typeof p!=='object'){issues.push(`第${pi+1}项宫位资料待核。`);continue;}
  const frame=Number.isInteger(p.index)&&p.index>=0&&p.index<12&&p.branchIndex===(p.index+2)%12&&p.branch===ZIWEI_BRANCHES[p.branchIndex]&&ZIWEI_PALACE_NAMES.includes(p.name)&&/^[甲乙丙丁戊己庚辛壬癸]$/.test(p.heavenlyStem)&&p.ganzhi===p.heavenlyStem+p.branch&&ps.filter(x=>x?.branchIndex===p.branchIndex).length===1&&ps.filter(x=>x?.name===p.name).length===1;
  for(const [kind,list,label] of groups){
   if(!Array.isArray(p[list])){issues.push(`${p.name||'未知宫'}的${label}清单待核。`);continue;}
   for(const [si,s] of p[list].entries()){
    if(!s||typeof s.name!=='string'||!s.name.trim()){issues.push(`${p.name||'未知宫'}有未具名的${label}记录。`);continue;}
    const keys=[['branchIndex',p.branchIndex],['branch',p.branch],['palace',p.name]];
    const metadata=keys.every(([k,v])=>kind==='adjective'&&!Object.hasOwn(s,k)||s[k]===v);
    const reason=!frame?'所在宫位框架待核。':!metadata?'星曜自身标记与所在宫位不符，先核对原位。':'';
    rows.push({id:`${pi}:${kind}:${si}`,name:s.name,kind,kindLabel:label,field:list,listType:'stars',palace:p.name||'宫位待核',branch:p.branch||'',branchIndex:p.branchIndex,ganzhi:typeof p.ganzhi==='string'?p.ganzhi:'',brightness:typeof s.brightness==='string'?s.brightness:'',mutagen:['禄','权','科','忌'].includes(s.mutagen)?s.mutagen:'',status:reason?'held':'ready',reason});
   }
  }
  for(const [kind,field,label] of cycles){
   const name=p[field];
   if(typeof name!=='string'||!name.trim()){issues.push(`${p.name||'未知宫'}的${label}记录待核。`);continue;}
   rows.push({id:`${pi}:${kind}:0`,name,kind,kindLabel:label,field,listType:'cycle',palace:p.name||'宫位待核',branch:p.branch||'',branchIndex:p.branchIndex,ganzhi:typeof p.ganzhi==='string'?p.ganzhi:'',brightness:'',mutagen:'',status:frame?'ready':'held',reason:frame?'':'所在宫位框架待核。'});
  }
 }
 const duplicates=new Map(),names=new Map();
 for(const r of rows){const key=JSON.stringify([r.branchIndex,r.kind,r.name]);duplicates.set(key,(duplicates.get(key)||0)+1);names.set(r.name,(names.get(r.name)||0)+1);}
 for(const r of rows){r.sameNameCount=names.get(r.name);if(duplicates.get(JSON.stringify([r.branchIndex,r.kind,r.name]))>1){r.status='held';r.reason=[r.reason,'同宫同类有重复记录，先核对清单。'].filter(Boolean).join('');}}
 return {rows,issues:[...new Set(issues)]};
}
export function filterZiweiStarLookup(model,query='',kind='all'){
 const text=String(query).trim();if(!text||!['all',...ZIWEI_STAR_LOOKUP_CATEGORIES.map(g=>g.id)].includes(kind))return [];
 return (model?.rows||[]).filter(r=>matchesZiweiStarLabel(r.name,text)&&(kind==='all'||r.kind===kind));
}
// The caller supplies its current computed model. Row identity rejects an
// older render even when a new chart happens to reuse the same candidate id.
export function resolveZiweiStarLookupSelection(candidate,model,row){
 if(!model?.rows?.includes(row)||row.status!=='ready')return null;
 const current=buildZiweiStarLookup(candidate).rows.find(r=>r.id===row.id&&r.name===row.name&&r.kind===row.kind&&r.branchIndex===row.branchIndex&&r.status==='ready');
 return current?{branchIndex:current.branchIndex,kind:current.kind,name:current.name,field:current.field,listType:current.listType}:null;
}
