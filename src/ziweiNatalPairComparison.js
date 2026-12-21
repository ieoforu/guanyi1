import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {normalizeProfessionalChart,ENGINE_VERSION} from './ziweiProfessionalChart.js';
import {calculateZiweiNatal} from './ziweiCalculationScope.js';
import {ziweiClockSlot,parseZiweiWallTime} from './ziweiTime.js';
import {buildZiweiComparisonContext} from './ziweiComparisonContext.js';
import {reviewZiweiCandidateFacts} from './ziweiCandidateFactComparison.js';
import {buildZiweiNatalStarChanges} from './ziweiNatalStarChanges.js';
import {ZIWEI_SOFTWARE_TRANSFORMATIONS,ZIWEI_REPRODUCTION_TRANSFORMATIONS} from './data/ziweiTransformations.js';

const canonical=value=>JSON.stringify(value);
const lunarIdentity=value=>JSON.stringify(['lunarYear','lunarMonth','lunarDay','isLeap'].map(k=>value?.[k]));
const tableMatches=(a,b)=>Object.entries(b).every(([k,row])=>Array.isArray(a?.[k])&&canonical(a[k])===canonical(row));
const stems=Object.keys(ZIWEI_SOFTWARE_TRANSFORMATIONS);
const textOf=value=>typeof value==='string'&&value.trim()?value:'资料待核';
const starsText=rows=>rows.length?rows.map(s=>s.name+(s.brightness?'〔'+s.brightness+'〕':'')+(s.mutagen?'生年化'+s.mutagen:'')).join('、'):'本清单为空';
function starList(p,key){
 if(!Array.isArray(p?.[key]))throw new Error('清单缺失');
 return Array.from(p[key],s=>{
  if(!s||typeof s.name!=='string'||!s.name.trim())throw new Error('有未具名星曜');
  if(['branchIndex','branch','palace'].some(k=>(key!=='adjectiveStars'||Object.hasOwn(s,k))&&s[k]!==p[k==='palace'?'name':k]))throw new Error('星曜原位标记与所在宫不符');
  if((s.brightness!==undefined&&typeof s.brightness!=='string')||(s.mutagen!==undefined&&!['','禄','权','科','忌'].includes(s.mutagen)))throw new Error('亮度或生年四化标记待核');
  return {name:s.name,type:s.type||'',brightness:s.brightness||'',mutagen:s.mutagen||''};
 }).sort((a,b)=>canonical(a).localeCompare(canonical(b)));
}
const fields=[
 {key:'frame',name:'宫名、宫干与标记',read:p=>{if(typeof p.isBody!=='boolean'||typeof p.isOriginalPalace!=='boolean')throw new Error('身宫或来因标记缺失');return {name:p.name,ganzhi:p.ganzhi,body:p.isBody,original:p.isOriginalPalace};},format:v=>`${v.name}（${v.ganzhi}）${v.body?' · 身宫':''}${v.original?' · 来因宫':''}`},
 ...[['majorStars','十四主星'],['supportStars','辅星'],['adjectiveStars','杂曜']].map(([key,name])=>({key,name,read:p=>starList(p,key),format:starsText})),
 ...[['changsheng12','长生十二神'],['boshi12','博士十二神'],['jiangqian12','将前'],['suiqian12','岁前']].map(([key,name])=>({key,name,read:p=>{if(typeof p[key]!=='string'||!p[key].trim())throw new Error('本项记录缺失');return p[key];},format:v=>v})),
];
const summaryFields=[['life','命宫'],['body','身宫'],['soul','命主'],['bodyStar','身主'],['fiveElementsClass','五行局']];
export function ziweiNatalCandidateOption(candidate,index,splitMinute=false){
 const interval=splitMinute?`原记录 ${candidate.recordRangeStart.slice(11)}–${candidate.recordRangeEnd.slice(11)} · `:'';
 const c=buildZiweiComparisonContext({candidates:[candidate]}).candidates[0],label=Number.isInteger(index)&&index>=0?`候选${index+1}`:'候选身份待核';
 return interval+`${label} · ${c.basis} · ${c.offset.replace(/^UTC/,'原记录UTC')} · ${c.calculationTime} · ${c.hour} · ${c.policy}`;
}
function settings(o){
 const c=o?.config,t=c?.mutagens;
 return [
  ['安星算法',({zhongzhou:'中州安星（iztro）',default:'通行安星（iztro）'})[c?.algorithm]],
  ['闰月安星',typeof o?.fixLeap==='boolean'?(o.fixLeap?'初一至十五本月，十六起下月':'整月作同名月份'):null],
  ['本命年界',({normal:'农历正月初一',exact:'立春'})[c?.yearDivide]],
  ['运限年月界',({normal:'农历年月',exact:'立春与节气月'})[c?.horoscopeDivide]],
  ['虚岁分界',({normal:'农历正月初一',birthday:'农历生日（固定库口径）'})[c?.ageDivide]],
  ['四化表',tableMatches(t,ZIWEI_SOFTWARE_TRANSFORMATIONS)?'iztro 通行表':tableMatches(t,ZIWEI_REPRODUCTION_TRANSFORMATIONS)?'王氏补注采用表（指定扫描页）':'自定义或待核表，请展开逐干明细'],
 ].map(([name,value])=>({name,value:value||'资料待核'}));
}
function prepare(candidate,index){
 const context=buildZiweiComparisonContext({candidates:[candidate]}).candidates[0];context.label=`候选${index+1}`;
 const side={candidateId:candidate.id,context,settings:settings(candidate.options),table:stems.map(stem=>({stem,text:Array.isArray(candidate.options?.config?.mutagens?.[stem])?candidate.options.config.mutagens[stem].join('、'):'资料待核'})),reason:'',candidate,expected:null};
 try{
  const o=candidate.options,c=o?.config;
  if(o?.type!=='solar'||o.language!=='zh-CN'||!['男','女'].includes(o.gender)||!Number.isInteger(o.timeIndex)||o.timeIndex<0||o.timeIndex>12||typeof o.fixLeap!=='boolean'||!['zhongzhou','default'].includes(c?.algorithm)||!['current','forward'].includes(c?.dayDivide)||!['normal','exact'].includes(c?.yearDivide)||!['normal','exact'].includes(c?.horoscopeDivide)||!['normal','birthday'].includes(c?.ageDivide)||stems.some(k=>!Array.isArray(c?.mutagens?.[k])||c.mutagens[k].length!==4||new Set(c.mutagens[k]).size!==4||Array.from(c.mutagens[k]).some(s=>typeof s!=='string'||!s)))throw new Error('出生采用设置不完整，不以软件默认值补盘');
  const clock=parseZiweiWallTime(candidate.time?.calculationTime),hour=ziweiClockSlot(clock.hour);
  if(clock.normalized.slice(0,10)!==o.dateStr||hour!==o.timeIndex)throw new Error('采用时间与出生日期或时辰设置不对应');
  const expected=normalizeProfessionalChart(calculateZiweiNatal(o),o.brightnessTable);
  if(lunarIdentity(candidate.chart?.rawDates?.lunarDate)!==lunarIdentity(expected.rawDates.lunarDate)||candidate.chart?.lunarDate!==expected.lunarDate)throw new Error('本盘采用的农历日期与出生设置不对应');
  side.expected=expected;side.lunarDate=candidate.chart.lunarDate;
 }catch(e){side.reason=e.message||'无法复核当前出生采用设置';}
 return side;
}
function checkedValue(side,read,format){
 const held=reason=>({candidateId:side.candidateId,available:false,fact:null,text:'待核：'+reason});
 if(side.reason)return held(side.reason);
 try{const {actual,expected}=read(side),text=format(actual);if(canonical(actual)!==canonical(expected))return held('所列为“'+text+'”；与本候选设置重算的项目不对应');return {candidateId:side.candidateId,available:true,fact:{value:actual},text};}
 catch(e){return held(e.message||'本项资料不足');}
}
function palaceOf(side,branchIndex){
 const ps=side.candidate.chart?.palaces,expected=side.expected.palaces.find(p=>p.branchIndex===branchIndex),hits=Array.isArray(ps)?ps.filter(p=>p?.branchIndex===branchIndex):[];
 if(hits.length!==1)throw new Error('该地支宫位缺失或重复');
 const p=hits[0];
 if(p.index!==expected.index||p.branch!==expected.branch||p.name!==expected.name||p.ganzhi!==expected.ganzhi||p.heavenlyStem!==expected.heavenlyStem)throw new Error('该地支的宫名、宫干或索引与当前出生设置不对应');
 return {actual:p,expected};
}
const compared=(key,name,values)=>({key,name,values,...reviewZiweiCandidateFacts(values),...(['majorStars','supportStars','adjectiveStars'].includes(key)?{starChanges:buildZiweiNatalStarChanges(values)}:{})});
export function buildZiweiNatalPairComparison(packet,leftId,rightId,alignment='branch'){
 const held=reason=>({status:'held',reason,rows:[],summary:[],sides:[]});
 if(!['branch','palace'].includes(alignment))return held('请选择同一地支位置或同一本命宫名进行对照。');
 const cs=packet?.candidates;
 if(!Array.isArray(cs)||cs.length<2||cs.some(c=>typeof c?.id!=='string'||!c.id.trim())||new Set(cs.map(c=>c.id)).size!==cs.length)return held('至少需要两份身份明确、互不重复的出生候选。');
 const left=cs.findIndex(c=>c.id===leftId),right=cs.findIndex(c=>c.id===rightId);
 if(left<0||right<0||left===right)return held('请选择本次排盘中的两份不同候选。');
 const sides=[prepare(cs[left],left),prepare(cs[right],right)];
 const summary=summaryFields.map(([key,name])=>compared(key,name,sides.map(side=>checkedValue(side,s=>{const actual=s.candidate.chart?.[key],expected=s.expected[key];if(typeof actual!=='string'||!actual)throw new Error('本项摘要缺失');return {actual,expected};},textOf))));
 const plan=alignment==='branch'?ZIWEI_BRANCHES.map((branch,branchIndex)=>({key:'branch:'+branchIndex,label:branch+'宫',branch,branchIndex})):ZIWEI_PALACE_NAMES.map(palaceName=>({key:'palace:'+palaceName,label:palaceName.endsWith('宫')?palaceName:palaceName+'宫',palaceName}));
 const rows=plan.map(spec=>{
  // A named palace can occupy a different physical branch in each candidate.
  // Never put a shared branchIndex on a palace-aligned comparison row.
  const placements=sides.map(side=>{
   try{if(side.reason)throw new Error(side.reason);const index=alignment==='branch'?spec.branchIndex:side.expected.palaces.find(p=>p.name===spec.palaceName)?.branchIndex;return palaceOf(side,index);}
   catch(e){return {reason:e.message||'本侧原位资料待核'};}
  });
  const locations=placements.map((p,i)=>p.reason?{candidateId:sides[i].candidateId,available:false,reason:p.reason}:{candidateId:sides[i].candidateId,available:true,branchIndex:p.actual.branchIndex,branch:p.actual.branch,palaceName:p.actual.name,ganzhi:p.actual.ganzhi});
  const facets=fields.map(f=>compared(f.key,f.name,sides.map((side,i)=>checkedValue(side,()=>{const p=placements[i];if(p.reason)throw new Error(p.reason);return {actual:f.read(p.actual),expected:f.read(p.expected)};},f.format))));
  const hasDifferences=facets.some(f=>f.hasDifferences),status=facets.some(f=>f.status==='held')?'held':hasDifferences?'different':'same';
  return {...spec,locations,facets,hasDifferences,status};
 });
 return {status:rows.some(r=>r.status==='held')||summary.some(r=>r.status==='held')?'partial':'ready',software:ENGINE_VERSION,alignment,summary,rows,
  sides:sides.map(({candidate,expected,...side})=>side),
  boundary:'只复查这里列出的本命项目；不含大小限、流年月日时或作者事件规则。每份清单沿各自采用设置复核，缺失或不对应的项目保留待核。盘面项目相同仍须分别核实出生记录，不能据此确定出生时刻。'};
}
