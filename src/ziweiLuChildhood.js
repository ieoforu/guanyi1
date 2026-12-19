import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {LU_WANG_GROUND_SOURCE} from './ziweiLuGround.js';
import {parseZiweiWallTime} from './ziweiTime.js';
export const LU_WANG_CHILDHOOD_SOURCE=Object.freeze({...LU_WANG_GROUND_SOURCE,reviewedPages:[1,4,81],printedPages:[145],locator:'PDF第81页，印刷第145页：小儿童限推算法及王氏补注',distinction:'陆氏正文列童限年龄所看的宫；王氏补注明确只看该宫及三方四正，不逆布成另一套十二宫。'});
export const LU_CHILDHOOD_PALACES=Object.freeze(['命宫','财帛','疾厄','夫妻','福德','官禄']);
const canonical=d=>String(d||'').split('-').map(Number).join('-');
export function reviewLuChildhood(candidate,date,timeIndex,periods){
 const source=LU_WANG_CHILDHOOD_SOURCE,held=reason=>({status:'held',reason,source,rows:[],palaces:[]});
 try{parseZiweiWallTime(date+'T12:00');}catch(e){return held(e.message);}
 if(!Number.isInteger(timeIndex)||timeIndex<0||timeIndex>12)return held('请提供有效查询时辰。');
 const ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.name)).size!==12||new Set(ps.map(p=>p?.index)).size!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||ps.some(p=>!p||!ZIWEI_PALACE_NAMES.includes(p.name)||!Number.isInteger(p.index)||p.index<0||p.index>11||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)||[...p.majorStars,...p.supportStars].some(s=>!s||typeof s.name!=='string')))return held('本命十二宫与星曜资料不足，暂缓童限核对。');
 if(!periods?.age||!periods.decadal||canonical(periods.solarDate)!==canonical(date))return held('运限资料缺失或与查询日期不同，先按当前日期重算。');
 if(!candidate.options?.dateStr||date<candidate.options.dateStr)return held('查询日期不能早于出生日期。');
 const age=periods.age.nominalAge,firstAge=candidate.decades?.[0]?.ageRange?.[0];
 if(!Number.isInteger(age)||age<1)return held('当前软件虚岁不足一岁或年龄资料无效，未套用童限序列。');
 if(!Number.isInteger(firstAge)||firstAge<2||firstAge>6)return held('首次起运年龄资料不足，暂不确定童限使用范围。');
 const rows=LU_CHILDHOOD_PALACES.map((name,i)=>({age:i+1,name,beforeDecade:i+1<firstAge,current:age===i+1&&age<firstAge}));
 const base={source,age,firstAge,rows,palaces:[],
  ageBasis:'虚岁数与首次起运年龄沿用当前软件及所选虚岁分界；本扫描页未独立规定公历日期分界，不以此声称作者的日期口径已核定。',
  boundary:'仅核童限所看的本命宫与三方四正，不逆布十二宫，不新造童限四化或流曜，不替代小限。年龄宫名不表示该岁发生婚姻、疾病、事业或其他事件。'};
 if(age>=firstAge)return {...base,status:'not-applicable',reason:`当前虚岁${age}，已达到当前口径的${firstAge}岁起运年龄，本节不再作为童限使用。`};
 if(age>6)return held('年龄超出已核童限序列。');
 const name=LU_CHILDHOOD_PALACES[age-1],anchor=ps.find(p=>p.name===name),software=ps.find(p=>p.index===periods.decadal.index);
 const pack=(p,relation)=>({name:p.name,branch:p.branch,ganzhi:p.ganzhi,relation,major:p.majorStars.map(s=>s.name),support:p.supportStars.map(s=>s.name)});
 const palaces=[0,4,8,6].map((offset,i)=>pack(ps.find(p=>p.branchIndex===(anchor.branchIndex+offset)%12),['本宫','三合','三合','对宫'][i]));
 return {...base,status:'ready',name,palaces,software:{name:periods.decadal.name,landing:software?.name||null,agrees:periods.decadal.name==='童限'&&software?.name===name},
  reason:`当前虚岁${age}，尚未进入${firstAge}岁起运的大限；本节查看本命${name}及其三方四正。`};
}
