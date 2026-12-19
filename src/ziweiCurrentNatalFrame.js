import {calculateZiweiNatal} from './ziweiCalculationScope.js';
import {parseZiweiWallTime} from './ziweiTime.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
const nameOf=n=>n==='仆役'?'交友':n;
// Only the adopted birth options and twelve physical palace headers are
// verified here. Star inventory, four-hua and author rules remain independent.
export function reviewZiweiCurrentNatalFrame(candidate){
 const held=reason=>({status:'held',reason}),ps=candidate?.chart?.palaces,options=candidate?.options;
 if(!Array.isArray(ps)||ps.length!==12||ps.some(p=>!p)||new Set(ps.map(p=>p.index)).size!==12||new Set(ps.map(p=>p.branchIndex)).size!==12||new Set(ps.map(p=>p.name)).size!==12)return held('十二宫资料不完整，先重新排盘再核对本命宫位。');
 if(ps.some(p=>!Number.isInteger(p.index)||p.index<0||p.index>11||p.branchIndex!==(p.index+2)%12||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)))return held('本命宫名、地支或寅起索引不对应，先复查排盘资料。');
 if(options?.type!=='solar'||!Number.isInteger(options.timeIndex)||options.timeIndex<0||options.timeIndex>12||!['男','女'].includes(options.gender))return held('当前出生采用日期、时辰或性别不足，无法复核本命宫位；不以默认资料补盘。');
 if(typeof options.fixLeap!=='boolean'||!['zhongzhou','default'].includes(options.config?.algorithm)||!['current','forward'].includes(options.config?.dayDivide)||!['normal','exact'].includes(options.config?.yearDivide))return held('当前安星、换日、闰月或年界设置不足，先核实采用口径；不以库默认设置代替。');
 let current;try{parseZiweiWallTime(options.dateStr+'T12:00');current=calculateZiweiNatal(options);}catch{return held('无法按当前出生采用资料重新核对本命宫位，先重新排盘。');}
 if(current.palaces.some(p=>{const a=ps.find(a=>a.index===p.index);return !a||a.name!==nameOf(p.name)||a.branch!==p.earthlyBranch||a.heavenlyStem!==p.heavenlyStem||a.ganzhi!==p.heavenlyStem+p.earthlyBranch;}))return held('当前本命宫名或宫干与出生采用资料不对应，先重新排盘；不把旧候选的完整宫位带入本次阅读。');
 return {status:'ready',reason:''};
}
