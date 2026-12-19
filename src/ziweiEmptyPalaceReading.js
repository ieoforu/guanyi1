import {readZiweiPalace} from './ziweiPalaceReading.js';
import {reviewWangBorrowing,WANG_BORROWING_SOURCE} from './ziweiWangBorrowing.js';
import {inspectZiweiStructures} from './ziweiStructures.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
const majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0])));
const pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi});
export function readZiweiEmptyPalace(chart,branchIndex){
 const ps=chart?.palaces,source=WANG_BORROWING_SOURCE,boundary='空宫采用指定文献的对宫完整星系参照方式，主辅星说明沿已登记的基础象意。来源宫的宫位主题不移给当前宫，星曜不移动、不复制为本宫原位同宫；本命四化随原星显示，未混入运限四化。这里不构成完整吉凶、事件或年份判断，也不按星数评分。';
 const held=reason=>({status:'held',reason,source,boundary,known:[]});
 if(!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11||!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||new Set(ps.map(p=>p?.name)).size!==12||ps.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)||typeof p.ganzhi!=='string'||!(/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u).test(p.ganzhi)||p.ganzhi[1]!==p.branch||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)))return held('本命十二宫、地支、宫干或主辅星资料不足，先复核当前盘面。');
 const target=ps.find(p=>p.branchIndex===branchIndex),opposite=ps.find(p=>p.branchIndex===(branchIndex+6)%12);
 if(target.majorStars.length)return {status:'not-applicable',source,boundary,reason:'本宫已有十四主星，不生成空宫的对宫参照阅读。'};
 const known=[target,opposite].map(p=>({...pack(p),stars:[...p.majorStars,...p.supportStars,...(Array.isArray(p.adjectiveStars)?p.adjectiveStars:[])].filter(s=>s&&typeof s.name==='string').map(s=>s.name)}));
 const inventory=ps.flatMap(p=>p.majorStars);
 if(inventory.length!==14||new Set(inventory.map(s=>s?.name)).size!==14||inventory.some(s=>!majorNames.has(s?.name)))return {...held('十四主星清单存在缺失、重复或未知项，不能把未列清单当成已核空宫。'),known};
 const borrowing=reviewWangBorrowing(chart,branchIndex),row=borrowing.rows?.[0];
 if(borrowing.status!=='ready'||row?.status!=='ready')return {...held(borrowing.reason||'本宫或对宫完整星系仍待核，不递归借入其他宫位补齐。'),known};
 const ownReading=readZiweiPalace(chart,branchIndex),referenceReading=readZiweiPalace(chart,opposite.branchIndex),structure=inspectZiweiStructures(chart,opposite.branchIndex);
 const origin=(s,role)=>({...s,nativeId:`wang:star:${s.sourceBranchIndex}:${s.name}`,role,origin:{name:s.sourcePalace,branch:s.sourceBranch,branchIndex:s.sourceBranchIndex,ganzhi:ps.find(p=>p.branchIndex===s.sourceBranchIndex).ganzhi}});
 const own=row.own.map(s=>origin(s,'本宫原有')),reference=row.borrowed.map(s=>origin(s,'空宫对宫参照'));
 const notes=(stars,group,read,role)=>stars.filter(s=>s.group===group).map(s=>({...s,...(group==='main'?read.starNotes:read.supportNotes).find(n=>n.name===s.name),role,nativeId:s.nativeId,origin:s.origin}));
 const combinations=structure.matches.filter(r=>r.relation==='same').map(r=>({id:r.id,name:r.name,interpretation:r.interpretation,source:r.source,origin:pack(opposite),stars:r.evidence.map(s=>s.name)}));
 return {status:structure.status==='ready'?'ready':'partial',reason:structure.status==='ready'?'':structure.reason,target:pack(target),reference:pack(opposite),theme:ownReading.theme,
  own,borrowed:reference,ownSupportNotes:notes(own,'support',ownReading,'本宫原有'),referenceStarNotes:notes(reference,'main',referenceReading,'空宫对宫参照'),referenceSupportNotes:notes(reference,'support',referenceReading,'空宫对宫参照'),
  combinations,source,majorSource:referenceReading.source,supportSource:referenceReading.supportSource,boundary,
  readingAngle:`本题仍以${target.name}为阅读入口。本宫的${own.filter(s=>s.group!=='main').map(s=>s.name).join('、')||'已排辅杂曜'}保留自身条件；对宫${opposite.name}（${opposite.ganzhi}）的${opposite.majorStars.map(s=>s.name).join('、')}提供参照星系。`,
  combinationNote:combinations.length?`下列${combinations.map(c=>c.name).join('、')}原在${opposite.name}，作为${target.name}的参照阅读；不改称${target.name}原位同宫。`:'对宫同宫星系尚无当前已登记的组合说明；各星基础象意单独保留，不相加成完整个人结论。'};
}
