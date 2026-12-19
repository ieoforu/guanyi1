import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
export const WANG_PAIR_NAME_BASIS=Object.freeze({page:121,adopted:Object.freeze(['天福','天寿']),notSubstituted:Object.freeze(['天才','天寿']),note:'本节依指定文件第121页使用“天福、天寿”；不以“天才”代替“天福”。网络重排本与印本的对应仍待核。'});
export const WANG_PAIR_SOURCE={...WANG_TIMING_SOURCE,pages:[120,121,122],identity:'指定网络重排本 PDF 第120—122页列出的对星、图示及段末补列的会合关系；这里只识别位置，不计算原文所说的力量。'+WANG_PAIR_NAME_BASIS.note};
export const WANG_PAIR_ANCHOR_TRINE_BASIS=Object.freeze({page:122,example:Object.freeze({anchor:'戌',members:Object.freeze([Object.freeze({star:'天哭',branch:'寅'}),Object.freeze({star:'天虚',branch:'戌'})])}),
 note:'第122页以寅、戌两宫的天哭天虚说明有别于午宫双飞蝴蝶式的会合，并在段末另列。这里按图例标为“本宫与一座三合宫相会”，只识别原位；不把它与分居两侧三合宫合并，不套用原文力量排序或事件断语。'});
export const WANG_STAR_PAIRS=[
 ['天府','天相'],['太阳','太阴'],['天同','天梁'],['廉贞','贪狼'],
 ['左辅','右弼'],['天魁','天钺'],['文昌','文曲'],['禄存','天马'],
 ['红鸾','天喜'],['咸池','大耗'],['龙池','凤阁'],['恩光','天贵'],['三台','八座'],
 ['孤辰','寡宿'],['天哭','天虚'],['天福','天寿'],['台辅','封诰'],
].map(stars=>Object.freeze({id:stars.join('-'),stars:Object.freeze(stars)}));
const labels={same:'本宫同宫',opposite:'本宫与对宫互照',balanced:'分居两座三合宫',oblique:'一在三合宫，一在对宫','anchor-trine':'本宫与一座三合宫相会'};
const mod=n=>(n%12+12)%12;
export function reviewWangPairs(chart,branchIndex){
 const ps=chart?.palaces,held=reason=>({status:'held',reason,source:WANG_PAIR_SOURCE,rows:[],matches:[]});
 if(!Number.isInteger(branchIndex)||branchIndex<0||branchIndex>11||!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p.branchIndex)).size!==12||ps.some(p=>!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)||!Array.isArray(p.adjectiveStars)))return held('完整宫位及星曜资料不足，暂不核对对星位置。');
 const anchor=ps.find(p=>p.branchIndex===branchIndex),all=ps.flatMap(p=>[...p.majorStars,...p.supportStars,...p.adjectiveStars].map(s=>({name:s.name,palace:p.name,branch:p.branch,branchIndex:p.branchIndex,offset:mod(p.branchIndex-branchIndex)})));
 const rows=WANG_STAR_PAIRS.map(pair=>{
  const hits=pair.stars.map(name=>all.filter(s=>s.name===name));
  if(hits.some(ss=>ss.length!==1))return {...pair,status:'held',reason:'星曜位置缺失或重复，暂不把缺资料当作不成立。',members:hits.flat(),relation:null};
  const members=hits.flat(),[a,b]=members.map(s=>s.offset);
  const relation=a===0&&b===0?'same':([a,b].includes(0)&&[a,b].includes(6))?'opposite':([a,b].includes(4)&&[a,b].includes(8))?'balanced':([a,b].includes(6)&&[a,b].some(v=>v===4||v===8))?'oblique':([a,b].includes(0)&&[a,b].some(v=>v===4||v===8))?'anchor-trine':null;
  return {...pair,status:relation?'matched':members.every(s=>[0,4,8,6].includes(s.offset))?'other-geometry':'outside-scope',members,relation,label:relation?labels[relation]:null,relationBasis:relation==='anchor-trine'?WANG_PAIR_ANCHOR_TRINE_BASIS:null,
   reason:relation?'两颗星各自原位符合此位置关系。':members.every(s=>[0,4,8,6].includes(s.offset))?'两星在四正范围，但不是本节已核的位置关系。':'未同时落在本宫及三方四正范围；不据此判断相关主题没有作用。'};
 });
 return {status:'ready',anchor:anchor.name,branch:anchor.branch,rows,matches:rows.filter(r=>r.status==='matched'),source:WANG_PAIR_SOURCE,nameBasis:WANG_PAIR_NAME_BASIS,anchorTrineBasis:WANG_PAIR_ANCHOR_TRINE_BASIS,
  boundary:'仅识别本命星曜的原位置，未把对宫参照当成新增同宫；不采用强弱分数，不从“成对”直接推出吉凶、事件或发生时间。这里也没有核定各对星的完整组合解释及例外。'};
}
