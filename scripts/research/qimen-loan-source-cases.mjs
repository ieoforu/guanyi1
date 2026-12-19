import {castQimen} from '../../src/qimen.js';
import {inspectLoanApplication,loanApplicationProtocol} from './qimen-loan-application.mjs';
export function auditLoanSourceCases(){
 const cases=[
  {id:'KW2004-LOAN-02',date:'1997-09-03T09:30',printedPages:[246,247,248],pdfPages:[280,281,282],expected:{pillars:['丁丑','戊申','戊申','丁巳'],dun:'阴',ju:7,chiefStar:'天芮',chiefDoor:'死',lenderPalace:1,borrowerPalace:8,relation:'controlled-by'},
   question:'向指定朋友借五千元做生意，能否借到。',sourceDirection:'不成',observations:[{event:'约一周后口述没有借到钱',date:null,independentlyVerified:false}],
   finding:'通则的申请方克资方支持关系已对应；同例还保存资方宫全空、申请方宫部分空支重叠及其他制约，原书并未仅据该支持关系判成功。',
   remaining:'不能从已知结果反推所有空亡必定覆盖支持，也不能将此例当作部分空亡单独导致失败的证据。'},
  {id:'KW2004-FUNDING-04',date:'1998-08-04T20:54',printedPages:[250,251,252],pdfPages:[284,285,286],expected:{pillars:['戊寅','己未','癸未','壬戌'],dun:'阴',ju:7,chiefStar:'天芮',chiefDoor:'死',lenderPalace:3,borrowerPalace:3,relation:'same-palace'},
   question:'拨款、贷款等多来源资金申请，原例包含金额判断。',sourceDirection:'列有同宫支持，并合参其他资金及方向取法',observations:[{event:'国家科技基金批准',date:'1998-12-01',amount:30000000,cashReceived:null,independentlyVerified:false},{event:'省级配套债券贷款批准',date:'1999-01',amount:20000000,cashReceived:null,independentlyVerified:false}],
   finding:'首组SQ203四种关系均未对应；KW251另以值符值使同宫说明支持。两种资金及日期不合并成一个结果，也不把批准改成实际到账。',
   remaining:'同宫是否普遍适用、两种资金目标如何分别预先绑定、方向法与首组关系的优先级仍未核定。'}
 ].map(example=>{
  const chart=castQimen(example.date),inspection=inspectLoanApplication(chart);
  const actual={pillars:[chart.yearGz,chart.monthGz,chart.dayGz,chart.hourGz],dun:chart.dun,ju:chart.ju,chiefStar:chart.chief.star,chiefDoor:chart.chief.door,lenderPalace:inspection.roles[0].palace,borrowerPalace:inspection.roles[1].palace,relation:inspection.relation.kind};
  return {...example,sourceId:'KW-2004',outcomeKnown:true,sourceIndependent:false,chartFieldsMatch:JSON.stringify(example.expected)===JSON.stringify(actual),actual,inspection,validatedHit:null};
 });
 return {schema:'GY-QM-LOAN-SOURCE-AUDIT-1',protocol:loanApplicationProtocol(),cases,
  scope:'只核四柱、阴阳局数、符使身份与位置、两宫关系及旬空覆盖；未宣称全盘逐格或现实结果独立校验。',
  productionMethodAdded:false,forecastAdded:false,independentCases:0,accuracy:null};
}
