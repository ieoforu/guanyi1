import {reviewWangReading,WANG_READING_SOURCE} from './ziweiWangReading.js';
import {inspectZiweiStructures} from './ziweiStructures.js';
import {ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {ziweiPalaceStems} from './ziweiMajor.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
const mod=n=>(n%12+12)%12,kinds=['禄','权','科','忌'],majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0])));
export const WANG_PAIRED_CONTRAST_SOURCE=Object.freeze({...WANG_READING_SOURCE,pages:[110,111,112],locator:'PDF第110页命宫与福德同时观察；111—112页例题说明还须查主题宫位与运限',identity:'指定网络重排本的观察原则与例题；以下禄权科／忌对照为观易整理的核对提示，不是原书命名格局或完整取舍公式。'});
export const WANG_PAIRED_CALCULATION_SOURCE=Object.freeze({title:'iztro · 当前所选本命四化',url:'https://docs.iztro.com/learn/mutagen',locator:'固定软件当前生年干及配置四化表；星曜原位沿当前候选',identity:'本命四化按当前软件配置计算，不自动认定为指定王氏文献的完整安星和四化口径。'});
const boundary='两组分别观察外在处境与内在体验，是指定文献的观察顺序；本节对照条件由观易整理，仅核当前所选软件四化的位置。禄权科齐不单独证明整体顺利，福德范围见忌也不确定真实感受、关系结果或其他事件。两组共用同一星曜时只保留一个原位，不能相加或互相抵消；未出现本项提示不等于其他条件已满足。';
export function reviewWangPairedContrast(candidate){
 const source=WANG_PAIRED_CONTRAST_SOURCE,held=reason=>({status:'held',state:'held',reason,source,calculationSource:WANG_PAIRED_CALCULATION_SOURCE,rows:[],groups:[],sharedIds:[],boundary});
 let r;try{r=reviewWangReading(candidate,{name:'命福对照',palaces:['命宫']});}catch{return held('本命星曜内容缺失或不完整，暂缓命福对照。');}
 if(r.status!=='ready')return held(r.reason);
 const ps=candidate.chart.palaces,life=ps.find(p=>p.name==='命宫'),structure=inspectZiweiStructures(candidate.chart,life.branchIndex);
 if(structure.status!=='ready')return held(structure.reason);
 if(ps.flatMap(p=>p.majorStars).some(s=>!majorNames.has(s.name))||ps.some(p=>p.name!==ZIWEI_PALACE_NAMES[mod(life.index-p.index)])||candidate.chart.life!==life.branch)return held('当前十四主星或本命宫序与命宫不对应，暂缓命福对照。');
 const yearStem=candidate.chart.rawDates?.chineseDate?.yearly?.[0];let stems;try{stems=ziweiPalaceStems(yearStem);}catch(e){return held(e.message);}
 if(ps.some(p=>p.heavenlyStem!==stems[p.branchIndex].stem||p.ganzhi!==p.heavenlyStem+p.branch))return held('本命宫干与已采用生年干不对应，暂缓四化对照。');
 const expected=candidate.options?.config?.mutagens?.[yearStem],all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({s,p}))),actual=all.filter(x=>x.s.mutagen);
 if(!Array.isArray(expected)||expected.length!==4||new Set(expected).size!==4||actual.length!==4||kinds.some((kind,i)=>actual.filter(x=>x.s.mutagen===kind).length!==1||actual.find(x=>x.s.mutagen===kind)?.s.name!==expected[i])||actual.some(({s,p})=>all.filter(x=>x.s.name===s.name).length!==1||s.branchIndex!==p.branchIndex||s.branch!==p.branch||s.palace!==p.name))return held('当前本命四化与所选生年表、承化原位缺失或不对应，不能把缺资料判为未见条件。');
 const rows=kinds.map(kind=>{const {s,p}=actual.find(x=>x.s.mutagen===kind);return {id:`natal:${kind}:${s.name}:${p.branchIndex}`,kind,star:s.name,natal:{name:p.name,ganzhi:p.ganzhi,branch:p.branch,branchIndex:p.branchIndex},memberships:r.paired.filter(g=>g.palaces.some(x=>x.branchIndex===p.branchIndex)).map(g=>g.name)};});
 const groups=r.paired.map(g=>{const own=rows.filter(x=>x.memberships.includes(g.name));return {name:g.name,palaces:g.palaces.map(p=>({name:p.name,ganzhi:p.ganzhi,branch:p.branch,branchIndex:p.branchIndex,relation:p.relation})),rowIds:own.map(x=>x.id),kinds:kinds.filter(kind=>own.some(x=>x.kind===kind)),luQuanKeComplete:['禄','权','科'].every(kind=>own.some(x=>x.kind===kind)),jiPresent:own.some(x=>x.kind==='忌')};});
 const met=groups.find(g=>g.name==='命宫').luQuanKeComplete&&groups.find(g=>g.name==='福德').jiPresent;
 const explanation=met?'观易对照提示：命宫四正中的禄权科与福德四正中的忌分别保留，不能从前一组直接概括整体顺利，也不能从后一组确定真实感受。继续回到本题的具体宫位、运限与现实资料。':'本次完整四化位置未形成“命宫四正禄权科齐、福德四正见忌”这项观易对照提示；两组实际信息仍分别保留，不反推整体评价。';
 return {status:'ready',state:met?'met':'not-met',source,calculationSource:WANG_PAIRED_CALCULATION_SOURCE,yearStem,selectedStars:[...expected],rows,groups,sharedIds:rows.filter(x=>x.memberships.length>1).map(x=>x.id),explanation,boundary};
}
export function buildWangPairedContrastSynthesis(candidate,topic){
 const r=reviewWangPairedContrast(candidate),roles=createZiweiRoleScope(),base={id:'source:wang:reading:paired-contrast',title:'命福两组四化与整体概括的限制',source:WANG_PAIRED_CONTRAST_SOURCE,qualification:boundary,coverageKind:'method-common'},evidence=[];
 if(r.status!=='ready')return {findings:[roles.finish({...base,status:'held',text:r.reason,refs:[]})],evidence};
 const softwareId='wang:paired:software-four',contrastId='wang:paired:contrast-condition';
 roles.record(softwareId,'当前所选本命四化与两组观察范围');roles.record(contrastId,'观易按文献顺序整理的对照条件');
 evidence.push({id:softwareId,text:r.rows.map(x=>`${x.star}化${x.kind}在本命${x.natal.name}（${x.natal.ganzhi}）：${x.memberships.length?x.memberships.map(n=>n+'四正').join('／'):'所列两组范围之外'}`).join('；'),fact:{scope:'selected-natal-mutagens-for-paired-reading',yearStem:r.yearStem,selectedStars:r.selectedStars,rows:r.rows},source:r.calculationSource,roles:['当前所选本命四化与两组观察范围']});
 evidence.push({id:contrastId,text:r.explanation,fact:{scope:'guanyi-source-guided-paired-contrast',nature:'guanyi-review-condition',state:r.state,groups:r.groups,sharedIds:r.sharedIds},source:r.source,roles:['观易按文献顺序整理的对照条件']});
 return {findings:[roles.finish({...base,status:'ready',text:r.explanation+(topic?.alternatives?' 本题仍须区分：'+topic.alternatives:''),refs:[softwareId,contrastId],condition:{state:r.state,groups:r.groups,sharedIds:r.sharedIds,table:{yearStem:r.yearStem,stars:r.selectedStars}},checks:[...r.groups.map(g=>({id:g.name,text:`${g.name}四正：${g.palaces.map(p=>p.name+'（'+p.branch+'）').join('、')}；本命四化见${g.kinds.join('、')||'未落入本组'}。`})),...r.rows.map(x=>({id:x.id,text:`${x.star}化${x.kind}：本命${x.natal.name}（${x.natal.ganzhi}）→ ${x.memberships.length?x.memberships.map(n=>n+'四正').join('／'):'两组之外'}；同一原位保留一行。`}))]})],evidence};
}

