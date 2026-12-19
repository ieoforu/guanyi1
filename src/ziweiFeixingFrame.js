import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {ziweiPalaceStems} from './ziweiMajor.js';

export const FEIXING_FRAME_SOURCE=Object.freeze({
 title:'紫微研习社 · 当前借用盘面的宫位与宫干规则',url:'https://docs.iztro.com/learn/setup',
 locator:'定寅首诀、定十二宫诀；软件位置沿当前候选，核对宫名逆序与寅起宫干',
 identity:'这是对借用软件本命框架的完整性核对，不代表梁氏或其他作者完整安星口径已核定。',
});
const stems='甲乙丙丁戊己庚辛壬癸',mod=n=>((n%12)+12)%12;

// Inspect the actual rows, never a cached frame attached to a previous graph.
// A coherent palace frame can be inspected even when the birth year is absent;
// this does not make that year's four transformations usable.
export function reviewFeixingFrame(palaces,yearStem){
 const source=FEIXING_FRAME_SOURCE,held=reason=>({status:'held',reason,source,rows:[],year:{status:'held',reason:'本命框架未通过，暂不核生年与寅首。'}});
 if(!Array.isArray(palaces)||palaces.length!==12||palaces.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)||typeof p.stem!=='string'||p.stem.length!==1||!stems.includes(p.stem))||new Set(palaces.map(p=>p.branchIndex)).size!==12||new Set(palaces.map(p=>p.name)).size!==12)return held('本命十二宫的宫名、地支或宫干不完整，暂缓飞化依据。');
 const rows=palaces.slice().sort((a,b)=>a.branchIndex-b.branchIndex).map(p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,stem:p.stem}));
 const life=rows.find(p=>p.name==='命宫');
 if(rows.some(p=>p.name!==ZIWEI_PALACE_NAMES[mod(life.branchIndex-p.branchIndex)]))return held('十二宫名未按命宫起逆序排列，暂缓飞化依据；不能只凭宫名唯一就视为完整框架。');
 const tiger=rows[2].stem,tigerIndex=stems.indexOf(tiger);
 if(tigerIndex%2||rows.some(p=>p.stem!==stems[(tigerIndex+mod(p.branchIndex-2))%10]))return held('十二宫干未按同一寅首顺排，暂缓飞化依据；单条四化符合十干表仍不足以证明宫干框架一致。');
 let year;
 if(typeof yearStem!=='string'||yearStem.length!==1||!stems.includes(yearStem))year={status:'held',yearStem:null,actualTigerStem:tiger,expectedTigerStem:null,reason:'已采用生年天干不足；宫名和宫干内部可核，生年与寅首对应仍待核。'};
 else{
  const expected=ziweiPalaceStems(yearStem)[2].stem,agrees=expected===tiger;
  year={status:agrees?'ready':'held',yearStem,actualTigerStem:tiger,expectedTigerStem:expected,agrees,reason:agrees?'已采用生年与寅首宫干对应。':'已采用生年与当前寅首宫干不对应，暂缓生年来源；不把另一年组的四化混入当前宫干路径。'};
 }
 return {status:'ready',source,life:{...life},rows,tigerStem:tiger,year,
  boundary:'本项只核对本命宫名与宫干框架。星曜完整安法、时间校正、各作者口径和事件判断仍有各自条件；生年不足或不对应时，不据此认定没有生年联系。'};
}
