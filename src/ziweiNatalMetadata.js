import {calculateZiweiNatal} from './ziweiCalculationScope.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {ENGINE_VERSION} from './ziweiProfessionalChart.js';
const fields=[['life','命宫','earthlyBranchOfSoulPalace'],['body','身宫','earthlyBranchOfBodyPalace'],['soul','命主','soul'],['bodyStar','身主','body'],['fiveElementsClass','五行局','fiveElementsClass'],['gender','排盘性别','gender'],['lunarDate','采用农历日期','lunarDate'],['chineseDate','四柱文字','chineseDate'],['time','采用时辰','time']];
const flags=(palaces,key,branchKey)=>{if(!Array.isArray(palaces)||palaces.length!==12||palaces.some(p=>!p||typeof p[key]!=='boolean'||typeof p[branchKey]!=='string'))return null;return palaces.filter(p=>p[key]).map(p=>p[branchKey]).sort();};
export const ziweiNatalMetadataText=value=>Array.isArray(value)?value.length?value.map(branch=>branch+'宫').join('、'):'未列标记':typeof value==='string'&&value.trim()?value:'资料未列';
export const ziweiNatalMetadataValue=(review,key)=>review?.fields?.[key]?.status==='ready'?review.fields[key].actual:'待核';
// Display metadata only. This does not validate or replace star placements,
// four-hua, raw calendar inputs, or any literature/event rule.
export function reviewZiweiNatalMetadata(candidate){
 const frame=reviewZiweiCurrentNatalFrame(candidate),chart=candidate?.chart;let expected=null,reason=frame.reason;
 if(frame.status==='ready')try{expected=calculateZiweiNatal(candidate.options);}catch{reason='无法按当前采用设置核对显示资料。';}
 const rows=fields.map(([key,label,nativeKey])=>({key,label,actual:chart?.[key]??null,expected:expected?.[nativeKey]??null}));
 rows.push({key:'bodyFlags',label:'身宫标记',actual:flags(chart?.palaces,'isBody','branch'),expected:flags(expected?.palaces,'isBodyPalace','earthlyBranch')},{key:'originalFlags',label:'来因宫标记',actual:flags(chart?.palaces,'isOriginalPalace','branch'),expected:flags(expected?.palaces,'isOriginalPalace','earthlyBranch')});
 for(const row of rows){const complete=Array.isArray(row.actual)||typeof row.actual==='string'&&row.actual.trim(),reference=Array.isArray(row.expected)||typeof row.expected==='string'&&row.expected.trim();row.status=expected&&complete&&reference&&JSON.stringify(row.actual)===JSON.stringify(row.expected)?'ready':'held';row.reason=row.status==='ready'?'':!expected?reason:!complete?'本项显示资料缺失或格式不足。':'本项显示资料与当前采用设置的重算参照不对应。';}
 return {status:!expected?'held':rows.every(r=>r.status==='ready')?'ready':'partial',engine:ENGINE_VERSION,rows,fields:Object.fromEntries(rows.map(row=>[row.key,row])),pending:rows.filter(row=>row.status==='held').map(row=>row.label),boundary:'只核对列出的显示字段与标记；各项单独保留已知与待核状态。重算用于比对，不改写当前清单，不据显示资料判断事件或出生时刻。'};
}
