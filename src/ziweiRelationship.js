import {professionalPeriods,periodTransformations} from './ziweiProfessionalChart.js';
import {readZiweiPalace} from './ziweiPalaceReading.js';
import {readZiweiEmptyPalace} from './ziweiEmptyPalaceReading.js';
import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {ZIWEI_QUERY_HOURS} from './ziweiQueryNavigation.js';
const allStars=p=>[...p.majorStars,...p.supportStars];
const themes=[{name:'命宫',question:'各自表达自己、作决定的方式，能否说清楚？'},
 {name:'夫妻',question:'双方对陪伴、承诺和边界的期待分别是什么？'},
 {name:'福德',question:'各自怎样休息、恢复精力与处理内在感受？'},
 {name:'交友',question:'合作、信任和实际分工怎样安排？'}];
function personPalace(c,name){
 const p=c.chart.palaces.find(p=>p.name===name);
 if(!p)throw new Error('命盘缺少关系主题需要的宫位，请先重新排盘。');
 const r=readZiweiPalace(c.chart,p.branchIndex);
 return {name:p.name,branch:p.branch,ganzhi:p.ganzhi,majorStars:p.majorStars.map(s=>s.name),
  transformations:allStars(p).filter(s=>s.mutagen).map(s=>({star:s.name,kind:s.mutagen})),
  angle:r.readingAngle,notes:r.starNotes,supportNotes:r.supportNotes,combinationNote:r.combinationNote,
  emptyReading:p.majorStars.length?null:readZiweiEmptyPalace(c.chart,p.branchIndex)};
}
export function compareZiweiPeople(a,b,date,timeIndex=0){
 if(!a?.chart?.palaces||!b?.chart?.palaces)throw new Error('需要两份分别选定的出生候选盘。');
 const rows=themes.map(t=>({...t,a:personPalace(a,t.name),b:personPalace(b,t.name)}));
 const identity=c=>({time:c.time.calculationTime,basis:c.time.calculationBasis,policy:c.time.policyLabel,gender:c.chart.gender,algorithm:c.options.config.algorithm,lunar:c.chart.lunarDate});
 const sameRules=JSON.stringify({...a.options.config,fixLeap:a.options.fixLeap})===JSON.stringify({...b.options.config,fixLeap:b.options.fixLeap});
 const periods=[a,b].map(c=>{if(!date)return {status:'not-selected'};try{
  const p=professionalPeriods(c,date,timeIndex);
  const basis=reviewZiweiPeriodBasis(c,date,timeIndex,p);
  if(basis.status==='held')return {status:'held',reason:'本方运限日期与虚岁依据待核，请展开核对。',basis};
  return {status:basis.status,basis,year:p.yearly.heavenlyStem+p.yearly.earthlyBranch,age:p.age.nominalAge,decade:p.decadal.name+' '+p.decadal.heavenlyStem+p.decadal.earthlyBranch,
   related:periodTransformations(c,p.yearly).filter(t=>themes.some(th=>th.name===t.palace))};
 }catch(e){return {status:'held',reason:e.message};}});
 return {a:identity(a),b:identity(b),rows,sameRules,date,queryHour:Number.isInteger(timeIndex)&&timeIndex>=0&&timeIndex<=12?ZIWEI_QUERY_HOURS[timeIndex]+'时':'查询时辰待核',periods,
  scope:'两张单人盘的并列阅读。宫位相同、星曜相似或同一流年四化，不等于相处结果；双方意愿与关系事实需要实际沟通确认。',
  source:{title:'紫微研习社 · 宫位与关系主题',url:'https://docs.iztro.com/learn/palace'}};
}
