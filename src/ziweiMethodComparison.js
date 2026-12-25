import {normalizeProfessionalChart} from './ziweiProfessionalChart.js';
import {buildZiweiNatalPairComparison} from './ziweiNatalPairComparison.js';
import {calculateZiweiNatal,withZiweiCalculationScope} from './ziweiCalculationScope.js';
import {ZIWEI_SOFTWARE_TRANSFORMATIONS,ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_TRANSFORMATION_SOURCES} from './data/ziweiTransformations.js';

export const ZIWEI_METHOD_COMPARISON_AXES=Object.freeze([
 {id:'algorithm',name:'安星算法'}, {id:'mutagens',name:'四化表'}, {id:'fixLeap',name:'闰月安星'}, {id:'dayDivide',name:'子时换日'}, {id:'yearDivide',name:'本命年界'},
].map(item=>Object.freeze(item)));
export const ZIWEI_PERIOD_METHOD_COMPARISON_AXES=Object.freeze([...ZIWEI_METHOD_COMPARISON_AXES,
 Object.freeze({id:'horoscopeDivide',name:'运限年月界'}),Object.freeze({id:'ageDivide',name:'虚岁分界'})]);
const sameTable=(a,b)=>a&&Object.keys(a).length===Object.keys(b).length&&JSON.stringify(Object.keys(b).map(k=>a[k]))===JSON.stringify(Object.values(b));
function alternative(options,axis){
 const c=options.config;
 const choices={algorithm:{zhongzhou:'中州安星（iztro）',default:'通行安星（iztro）'},dayDivide:{current:'0点换日',forward:'23点换日'},yearDivide:{normal:'农历正月初一',exact:'立春'},horoscopeDivide:{normal:'农历年月',exact:'立春与节气月'},ageDivide:{normal:'农历正月初一加岁',birthday:'农历生日次日加岁'}};
 if(Object.hasOwn(choices,axis)){
  const labels=choices[axis],keys=Object.keys(labels),current=c?.[axis];if(!Object.hasOwn(labels,current))throw new Error('当前'+ZIWEI_PERIOD_METHOD_COMPARISON_AXES.find(a=>a.id===axis).name+'设置待核，不猜采用值。');
  c[axis]=keys.find(k=>k!==current);return {current:labels[current],other:labels[c[axis]]};
 }
 if(axis==='fixLeap'){
  if(typeof options.fixLeap!=='boolean')throw new Error('当前闰月安星设置待核，不借默认值。');
  const label=b=>b?'初一至十五本月，十六起下月':'整月作同名月份',current=label(options.fixLeap);options.fixLeap=!options.fixLeap;return {current,other:label(options.fixLeap)};
 }
 const software=sameTable(c?.mutagens,ZIWEI_SOFTWARE_TRANSFORMATIONS),reproduction=sameTable(c?.mutagens,ZIWEI_REPRODUCTION_TRANSFORMATIONS);
 if(!software&&!reproduction)throw new Error('当前四化表不是两张已登记表之一，不擅自选择另一张表。');
 c.mutagens=structuredClone(software?ZIWEI_REPRODUCTION_TRANSFORMATIONS:ZIWEI_SOFTWARE_TRANSFORMATIONS);
 return {current:software?'iztro 通行表':'王氏补注采用表（指定扫描页）',other:software?'王氏补注采用表（指定扫描页）':'iztro 通行表'};
}
// Internal synchronous preparation shared by natal and point-query reviews.
// Callers return only review facts, never retain these temporary candidates.
export function prepareZiweiMethodComparison(candidate,axis){
  const spec=ZIWEI_PERIOD_METHOD_COMPARISON_AXES.find(a=>a.id===axis),held=reason=>({status:'held',axis,name:spec?.name||'口径',reason});
  if(!spec)return held('请选择已登记的单项口径。');
  if(typeof candidate?.id!=='string'||!candidate.id.trim())return held('请先选择身份明确的当前出生候选。');
  if(!candidate.options?.config)return held('出生采用设置不完整，未生成另一口径的盘。');
  try{
   const options=structuredClone(candidate.options),change=alternative(options,axis);
   if(options.dateStr==='2099-12-31'&&options.timeIndex===12&&options.config.dayDivide==='forward')return held('另一换日口径将采用日期推进到2100年，超出当前核对范围；未生成对照盘。');
   const chart=normalizeProfessionalChart(calculateZiweiNatal(options),options.brightnessTable);
   // These are read-only settings variants of the same adopted birth time,
   // not additional birth records, and cannot replace a primary candidate.
   const current={...candidate,id:'method-current'},other={...candidate,id:'method-alternative',options,chart,time:{...candidate.time,hour:chart.time,lunar:chart.rawDates.lunarDate,policyLabel:options.config.dayDivide==='forward'?'23点换日':'0点换日'}};
   const review=buildZiweiNatalPairComparison({candidates:[current,other]},current.id,other.id);
   if(review.status==='held')return held(review.reason);
   review.sides[0].context.label='当前采用';review.sides[1].context.label='仅切换'+spec.name;
   return {status:review.status,axis,name:spec.name,change,review,candidates:[current,other],
    sources:axis==='mutagens'?[ZIWEI_TRANSFORMATION_SOURCES.software,ZIWEI_TRANSFORMATION_SOURCES.reproduction]:[{title:'iztro 固定版本的安星与口径配置',url:'https://docs.iztro.com/posts/config-n-plugin',locator:'本次执行 iztro@2.6.5；在线文档用于查看配置含义，不作为完整作者体系的证明。',kind:'software-reference'}],
    boundary:'只比较本次所列本命项目，不包含宫干飞化、大小限或流年月日时，也不比较作者事件规则。没有盘面差异不表示两种规则或完整作者体系相同；不替换主盘，不确定出生时刻。'};
  }catch(e){return held(e.message||'当前口径无法复核。');}
}
export function buildZiweiMethodComparison(candidate,axis='algorithm'){
 return withZiweiCalculationScope(()=>{
  if(!ZIWEI_METHOD_COMPARISON_AXES.some(a=>a.id===axis))return {status:'held',axis,reason:'请选择已登记的本命单项口径。'};
  const {candidates,...result}=prepareZiweiMethodComparison(candidate,axis);return result;
 });
}

// Retain the legacy array API for callers, but never label stale/unknown
// current facts as algorithm differences. The page uses the richer review.
export function compareProfessionalMethods(candidate){
 const result=buildZiweiMethodComparison(candidate);
 if(result.status!=='ready')throw new Error(result.reason||'当前本命资料仍有待核项目，请先逐项复查。');
 return result.review.rows.filter(r=>r.hasDifferences).map(row=>({branch:row.branch,current:row.facets.map(f=>f.values[0].text).join('；'),other:row.facets.map(f=>f.values[1].text).join('；')}));
}
