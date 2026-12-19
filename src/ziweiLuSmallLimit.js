import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {LU_WANG_GROUND_SOURCE} from './ziweiLuGround.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {reviewZiweiNatalMetadata} from './ziweiNatalMetadata.js';
export const LU_SMALL_LIMIT_SOURCE=Object.freeze({...LU_WANG_GROUND_SOURCE,reviewedPages:[1,4,76,77],printedPages:[134,135,136],locator:'PDF第76—77页，印刷134—136页〈定小限法〉及〈流年太岁〉',distinction:'正文列起宫与男女顺逆，也明确将小限限为辅助参考，主张流年以太岁为主。本项只核位置公式，不移植吉凶断语。'});
const mod=n=>(n%12+12)%12;
export function calculateLuSmallLimit({birthBranch,gender,age}={}){
 if(!ZIWEI_BRANCHES.includes(birthBranch))throw new Error('本命采用年支缺失，不能从生肖猜填。');
 if(!['男','女'].includes(gender))throw new Error('排盘性别资料不足。');
 if(!Number.isInteger(age)||age<1)throw new Error('本节小限序列从一岁起，当前年龄不足或无效。');
 const start=[['寅午戌','辰'],['申子辰','戌'],['亥卯未','丑'],['巳酉丑','未']].find(([group])=>group.includes(birthBranch))[1],direction=gender==='男'?1:-1,branchIndex=mod(ZIWEI_BRANCHES.indexOf(start)+direction*(age-1));
 return {birthBranch,gender,age,start,direction,branchIndex,branch:ZIWEI_BRANCHES[branchIndex],rule:gender==='男'?'男命顺行，一岁一宫，不分年干阴阳。':'女命逆行，一岁一宫，不分年干阴阳。'};
}
export function reviewLuSmallLimit(candidate,date,timeIndex,periods){
 const source=LU_SMALL_LIMIT_SOURCE,held=reason=>({status:'held',reason,source}),basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods);
 if(basis.status!=='ready')return held(basis.reason||'独立虚岁核算与软件不同，先核年龄后定小限。');
 if(reviewZiweiNatalMetadata(candidate).fields.gender.status!=='ready')return held('本盘排盘性别资料待核，不据此计算本节小限顺逆。');
 const ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||new Set(ps.map(p=>p?.index)).size!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]))return held('十二宫原位资料不足，暂缓小限核对。');
 let formula;
 try{formula=calculateLuSmallLimit({birthBranch:candidate.chart.rawDates.chineseDate?.yearly?.[1],gender:candidate.chart.gender,age:basis.age.expected});}catch(e){return held(e.message);}
 const reference=ps.find(p=>p.branchIndex===formula.branchIndex),software=ps.find(p=>p.index===periods.age.index),pack=p=>p?{name:p.name,branch:p.branch,ganzhi:p.ganzhi}:null;
 return {status:'ready',source,formula,reference:pack(reference),software:pack(software),agrees:software?software.branch===formula.branch:null,age:basis.age.expected,
  ageNote:'年龄沿当前候选所选虚岁分界，已按查询采用日独立核算；原书本节未单独规定公历日期边界。',
  boundary:'小限、童限、十年大限和流年太岁分别看。本节不逆布新的十二宫，不生成独立小限四化或事件结果，也不让小限替代流年、大限。软件缺结果时保留缺失，不按推算位置补写软件盘面。'};
}
