// Published, outcome-known example. Calendar reconstruction, never a forecast.
import lunar from 'lunar-javascript';
import {castQimen} from '../../src/qimen.js';

export function auditSourceJobTiming(){
 const questionChart=castQimen('1996-02-09T18:00');
 const asked=lunar.Solar.fromYmdHms(1996,2,9,18,0,0).getLunar();
 const converted=[7,8,9].map(day=>{
  const l=lunar.Lunar.fromYmd(1996,1,day),solar=l.getSolar(),e=l.getEightChar();e.setSect(1);
  return {sourceLunar:{year:1996,month:1,day},solar:solar.toYmd(),dayGz:e.getDay()};
 });
 const candidateBranches=['辰','巳'];
 const observations=converted.map((date,i)=>({...date,
  event:['单位未上班，未记载签约','上班拜年，尚未正式工作','签署就业协议'][i],
  agreementSigned:i===2,sourceHourGz:i===2?'己巳':null,
  calendarDayBranchInCandidateSet:candidateBranches.includes(date.dayGz[1]),
  eventIndependentlyVerified:false}));
 const signed=observations[2];
 const askedMonthStart=lunar.Lunar.fromYmd(asked.getYear(),asked.getMonth(),1).getSolar().toYmd();
 const nextLunarMonthStart=lunar.Lunar.fromYmd(1996,1,1).getSolar().toYmd();
 const calendars=[
  {id:'gregorian-month',from:'1996-02-01',toExclusive:'1996-03-01'},
  {id:'asked-lunar-month',from:askedMonthStart,toExclusive:nextLunarMonthStart}
 ].map(w=>({...w,adopted:false,recordedCandidateDaysInside:observations.slice(0,2).map(o=>o.solar>=w.from&&o.solar<w.toExclusive)}));
 return {schema:'GY-QM-SOURCE-JOB-TIMING-AUDIT-1',
  source:{sourceId:'SQ-2011',printedPages:[191,192],pdfPages:[209,210],manualTimingPage:210,
   sha256:'4c8609c73079cf72680409bc66e70efd629bc6d323ff837fcb3eb4715b8dd7f2',
   outcomeKnown:true,independentlyVerified:false},
  calendarVersion:'lunar-javascript 1.7.8',
  question:{input:questionChart.input,timePrecision:'18点多，18:00只代表酉时',pillars:[questionChart.yearGz,questionChart.monthGz,questionChart.dayGz,questionChart.hourGz],
   lunar:{year:asked.getYear(),month:asked.getMonth(),day:asked.getDay()}},
  originalTiming:{unit:'day',candidateBranches,monthPhrase:'本月',selectedCalendar:null,computedWindow:null,
   eventScope:'原文讨论毕业分配；没有预先明确将签协议与正式分配到岗分别作为应期目标。'},
  observations,
  rawAgreementDateComparison:{day:signed.solar,dayBranch:signed.dayGz[1],dayBranchMatches:candidateBranches.includes(signed.dayGz[1]),
   hourBranch:signed.sourceHourGz[1],hourBranchInDayCandidateSet:candidateBranches.includes(signed.sourceHourGz[1]),unitSubstitutionPermitted:false,
   meaning:'所记签约日为午，未对应辰、巳日；巳时不能补算成巳日命中。这只是书载日期字面核对，不证明原问目标或现实事件已经独立核实。'},
  laterAssignment:{year:1996,month:8,day:null,stage:'正式分配到单位工作',comparison:'日级日期未记载；不得由签约日补为到岗日，也不从月份推算实际地支。'},
  calendarHypotheses:calendars,
  unresolved:[
   '问时为农历上年腊月，结果列次年正月；“本月”不能未经说明自动固定为所问农历月。',
   '公历月与问时农历月下的候选范围不同；节气月等其他解释未在本脚本归一化，不按已知结果选择历法。',
   '原问事件、预先成功标准与签约/到岗环节未形成独立可审计绑定，不能从一个结果转判另一个环节。',
   '原例为结果已知的出版教学材料，无独立凭证或可认证的事前记录，不进入盲测或前瞻预测统计。'
  ],
  nextSourceAcceptance:[
   '取法校核材料须能分别抄录起局时刻、采用对象、触发条件、取支方法与所用单位。',
   '日期窗口须明示历法或保留不能归一化的原词，不根据结果反选公历、农历或节气月。',
   '签协议、发通知、正式到岗等环节各自绑定，原文未明确时不把结果移给另一个事件。',
   '先完成条件及例外审查，再决定是否进入生产方法；已知结果的原例只核规则解释，不用于选模准确率或盲测成绩。'
  ],
  validatedHit:null,accuracy:null,adoptedAsTimingRule:false,
  scope:'仅将书载日期换算、单位和环节分开记录。换算与本项目排盘共用同一历法库，不构成独立历法交叉校验；本例不生成生产应期或修正旧档。'};
}
