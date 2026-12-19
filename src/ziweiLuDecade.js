import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {ziweiPalaceStems,ziweiFiveElement} from './ziweiMajor.js';
import {LU_WANG_GROUND_SOURCE} from './ziweiLuGround.js';
import {LU_BODY_MUTAGENS,WANG_ANNOTATED_MUTAGENS} from './data/ziweiLuMutagens.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {reviewZiweiNatalMetadata} from './ziweiNatalMetadata.js';
const mod=n=>(n%12+12)%12,kinds=['禄','权','科','忌'];
export const LU_DECADE_SOURCE=Object.freeze({...LU_WANG_GROUND_SOURCE,reviewedPages:[1,4,75],printedPages:[132,133],locator:'PDF第75页，印刷132—133页〈定大限法〉及王氏补注',distinction:'正文：按局数起运，由命宫起每宫十年，阳男阴女顺、阴男阳女逆；王氏补注：大限流曜按大限命宫干支取用。本节只校验位置与四化表，不移植吉凶断语。'});
export function calculateLuDecade({lifeBranch,yearStem,gender,age}={}){
 if(!ZIWEI_BRANCHES.includes(lifeBranch)||!['男','女'].includes(gender)||!Number.isInteger(age)||age<0)throw new Error('命宫地支、排盘性别或查询虚岁无效。');
 const stems=ziweiPalaceStems(yearStem),lifeIndex=ZIWEI_BRANCHES.indexOf(lifeBranch),bureau=ziweiFiveElement(stems[lifeIndex].stem,lifeBranch),yang='甲丙戊庚壬'.includes(yearStem),direction=yang===(gender==='男')?1:-1;
 const base={bureau,lifeBranch,yearStem,gender,age,yang,direction,directionText:direction===1?'阳男／阴女顺行':'阴男／阳女逆行'};
 if(age<bureau.value)return {...base,status:'not-started',reason:`当前虚岁${age}，尚未到${bureau.value}岁起运，不以童限位置代作大限。`};
 const step=Math.floor((age-bureau.value)/10);
 if(step>=12)throw new Error('查询已超出本节十二宫的大限核对范围，不循环重用第一限。');
 const branchIndex=mod(lifeIndex+direction*step),branch=ZIWEI_BRANCHES[branchIndex],stem=stems[branchIndex].stem;
 return {...base,status:'ready',step,branchIndex,branch,stem,ganzhi:stem+branch,ageRange:[bureau.value+step*10,bureau.value+step*10+9]};
}
export function reviewLuDecade(candidate,date,timeIndex,periods){
 const source=LU_DECADE_SOURCE,held=reason=>({status:'held',reason,source,rows:[]}),basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods);
 if(basis.status!=='ready')return held(basis.reason||'查询年龄核算与软件不同，先核年龄。');
 const metadata=reviewZiweiNatalMetadata(candidate),pending=['life','gender'].map(key=>metadata.fields[key]).filter(row=>row.status!=='ready');
 if(pending.length)return held('本盘'+pending.map(row=>row.label).join('、')+'资料待核，不据此计算本节顺逆与起点。');
 const chart=candidate.chart,ps=chart.palaces;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.index)).size!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)))return held('本命十二宫或主辅星资料不足。');
 let f;
 try{f=calculateLuDecade({lifeBranch:chart.life,yearStem:chart.rawDates.chineseDate.yearly?.[0],gender:chart.gender,age:basis.age.expected});}catch(e){return held(e.message);}
 const common={source,formula:f,rows:[],basis:'本命命宫、已采用年干与性别沿当前候选；宫干及纳音局数另用既有五虎遁／纳音函数计算。虚岁按当前日期口径独立核算，不另从公历年推定年干。'};
 if(f.status==='not-started')return {...common,status:'not-applicable',reason:f.reason};
 const expected=ps.find(p=>p.branchIndex===f.branchIndex),software=ps.find(p=>p.index===periods.decadal?.index);
 if(expected.heavenlyStem!==f.stem||expected.ganzhi!==f.ganzhi)return held('当前宫干与独立五虎遁结果不同，暂缓四化定位。');
 const active=candidate.options?.config?.mutagens?.[f.stem];
 if(!Array.isArray(active)||active.length!==4||new Set(active).size!==4)return held('当前宫干所用四化表不完整。');
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({s,p}))),locate=name=>{const hits=all.filter(r=>r.s?.name===name);if(hits.length!==1)throw new Error(name+'的承化原位缺失或重复。');const {s,p}=hits[0];if(s.branch!==p.branch||s.branchIndex!==p.branchIndex)throw new Error(name+'的原位与宫位不对应。');return {star:name,palace:p.name,branch:p.branch};};
 let rows;
 try{rows=kinds.map((kind,i)=>({kind,body:locate(LU_BODY_MUTAGENS[f.stem][i]),annotation:locate(WANG_ANNOTATED_MUTAGENS[f.stem][i]),active:locate(active[i]),software:periods.decadal?.mutagen?.[i]||null,agrees:periods.decadal?.mutagen?.[i]?active[i]===periods.decadal.mutagen[i]:null}));}catch(e){return held(e.message);}
 const pack=p=>p?{name:p.name,branch:p.branch,ganzhi:p.ganzhi}:null;
 return {...common,status:'ready',expected:pack(expected),software:pack(software),softwareName:periods.decadal?.name,agrees:software?periods.decadal.name==='大限'&&software.branch===f.branch:null,rows,
  boundary:'同一大限宫干下，正文与王注采用的四化分别列出；当前表与软件结果另比。这里只核大限位置及四化承星，不把生年四化代成大限四化，不自动评定十年吉凶、事件或月份。'};
}
