import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
const kinds=['禄','权','科','忌'],nameOf=n=>n==='仆役'?'交友':n;
// Validate the current software table and all four physical origins before a
// topic filter may call an empty result "not present". No literature rule is
// supplied here, and a second, raw star list cannot repair a missing origin.
export function reviewZiweiCandidateMutagens(candidate,period=null){
 const natal=period===null,label=natal?'生年四化':'本层四化',held=reason=>({status:'held',reason:label+'：'+reason,rows:[]});
 const ps=candidate?.chart?.palaces;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.index)).size!==12||new Set(ps.map(p=>p?.name)).size!==12||ps.some(p=>!p||!Number.isInteger(p.index)||p.index<0||p.index>11||p.branchIndex!==(p.index+2)%12||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)||!(/^[甲乙丙丁戊己庚辛壬癸]$/).test(p.heavenlyStem)||p.ganzhi!==p.heavenlyStem+p.branch||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)||[...p.majorStars,...p.supportStars].some(s=>!s||typeof s.name!=='string'||!s.name)))return held('本命宫位或承化星清单资料不足，暂不判断未见。');
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({p,s}))),stem=natal?candidate.chart.rawDates?.chineseDate?.yearly?.[0]:period?.heavenlyStem,expected=candidate.options?.config?.mutagens?.[stem];
 if(!Array.isArray(expected)||expected.length!==4||new Set(expected).size!==4||expected.some(n=>typeof n!=='string'||!n))return held('当前天干的四化表不足或重复，暂不判断未见。');
 if(!natal){
  const names=Array.isArray(period?.palaceNames)?period.palaceNames.map(nameOf):[];
  if(!Number.isInteger(period?.index)||period.index<0||period.index>11||!ZIWEI_BRANCHES.includes(period.earthlyBranch)||names.length!==12||new Set(names).size!==12||names.some(n=>!ZIWEI_PALACE_NAMES.includes(n)))return held('本层宫序或干支资料不足。');
  if(!Array.isArray(period.mutagen)||period.mutagen.length!==4||period.mutagen.some((n,i)=>n!==expected[i]))return held('实际承化星与当前配置表不对应或不完整。');
 }else{
  const marked=all.filter(({s})=>s.mutagen);
  if(marked.length!==4||kinds.some((kind,i)=>{const hits=marked.filter(({s})=>s.mutagen===kind);return hits.length!==1||hits[0].s.name!==expected[i];}))return held('承化标记缺失、重复或与当前配置表不对应。');
 }
 const rows=[];
 for(const [i,star]of expected.entries()){
  const hits=all.filter(({s})=>s.name===star);
  if(hits.length!==1)return held(star+'的承化星原位缺失或重复，不能过滤为未见。');
  const {p,s}=hits[0];if(s.branchIndex!==p.branchIndex||s.branch!==p.branch||s.palace!==p.name)return held(star+'的承化星与所在原位不对应。');
  rows.push({kind:kinds[i],star,palace:p.name,branch:p.branch});
 }
 return {status:'ready',reason:'',rows};
}
