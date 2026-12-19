// Outcome-known printed example. Research only, never a production method.
import lunar from 'lunar-javascript';
import {castQimen,buildQimenPlate} from '../../src/qimen.js';
const sources=[
 {sourceId:'SQ-2011',printedPages:[185,186,187],pdfPages:[203,204,205],sha256:'4c8609c73079cf72680409bc66e70efd629bc6d323ff837fcb3eb4715b8dd7f2'},
 {sourceId:'SQ-2011',section:'序言旁证',printedPages:[5],pdfPages:[11],sha256:'4c8609c73079cf72680409bc66e70efd629bc6d323ff837fcb3eb4715b8dd7f2'},
 {sourceId:'KW-2004',printedPages:[99,100],pdfPages:[133,134],sha256:'2fa624a1f5f0e40e1a59b860fd6474151358d24d783152d4e524dfffb1ccf685'}
];
const slots=chart=>Object.values(chart.cells).filter(c=>c.number!==5).flatMap(c=>['heaven','heavenExtra','earth','earthExtra'].filter(key=>c[key]==='丁').map(key=>({palace:c.number,layer:key,branches:[...c.branches],voidBranches:[...c.branches].filter(b=>chart.voids.includes(b))})));
const fields=chart=>({dun:chart.dun,ju:chart.ju,hourGz:chart.hourGz,xun:chart.xun,chiefStar:chart.chief.star,chiefHost:chart.chief.starTarget,chiefDoor:chart.chief.door,doorTarget:chart.chief.doorTarget,doorFuyin:chart.doorFuyin,
 heavenDing:slots(chart).filter(s=>s.layer==='heaven'||s.layer==='heavenExtra').map(s=>s.palace),earthDing:slots(chart).filter(s=>s.layer==='earth'||s.layer==='earthExtra').map(s=>s.palace)});
const sourceExpected={dun:'阴',ju:1,hourGz:'癸卯',xun:'甲午',chiefStar:'天柱',chiefHost:2,chiefDoor:'惊',doorTarget:7,doorFuyin:true,heavenDing:[3],earthDing:[4]};
export function auditSourceNoticeTiming(){
 const body=castQimen('1997-08-23T05:30'),introComparison=castQimen('1997-08-24T05:30');
 const sourcePlate=buildQimenPlate({dun:'阴',ju:1,hourGz:'癸卯'}),actual=fields(body),specified=fields(sourcePlate);
 const mismatchKeys=Object.keys(sourceExpected).filter(k=>JSON.stringify(actual[k])!==JSON.stringify(sourceExpected[k]));
 const lunarStart=lunar.Lunar.fromYmd(1997,9,1).getSolar().toYmd(),lunarEnd=lunar.Lunar.fromYmd(1997,10,1).getSolar().toYmd();
 const solar=lunar.Solar.fromYmdHms(1997,10,9,12,0,0),terms=solar.getLunar().getJieQiTable();
 const coldDew=terms['寒露'].toYmdHms(),startWinter=terms['立冬'].toYmdHms();
 const observations=[{event:'证书发出',sourceDate:'1997-10-07',source:'SQ序言PDF11',datePrecision:'仅日期，无地点时区及具体时刻'},
  {event:'通知书收到',sourceDate:'1997-10-09',source:'SQ正文PDF204、205及KW PDF134',datePrecision:'仅日期，无地点时区及具体时刻'}].map(o=>({...o,
   insideLunarNinthMonth:o.sourceDate>=lunarStart&&o.sourceDate<lunarEnd,
   insideJieqiXuMonthByUnambiguousDate:o.sourceDate>coldDew.slice(0,10)&&o.sourceDate<startWinter.slice(0,10)?true:o.sourceDate<coldDew.slice(0,10)||o.sourceDate>startWinter.slice(0,10)?false:null,
   independentlyVerified:false,validatedHit:null}));
 return {schema:'GY-QM-SOURCE-NOTICE-TIMING-AUDIT-1',sources:structuredClone(sources),calendarVersion:'lunar-javascript 1.7.8',outcomeKnown:true,
  subject:'父亲代问女儿考试录取与通知，非本人文职求职。',
  questionTimeClaims:[{source:'SQ正文PDF203、204',date:'1997-08-23',hour:'卯',minute:30,pillars:['丁丑','戊申','丁酉','癸卯']},
   {source:'SQ序言PDF11',date:'1997-08-24',hour:'卯',minute:null,pillars:null}],
  dateConflict:{resolved:false,preferredByProgram:null,introComparisonInput:introComparison.input,comparisonMinuteAssumption:'05:30只用于同一卯时比较；序言没有给出分钟。',introComparisonPillars:[introComparison.yearGz,introComparison.monthGz,introComparison.dayGz,introComparison.hourGz]},
  sourcePlate:{expected:structuredClone(sourceExpected),rawChiefTarget:'5宫寄2宫',numericHostUsedForComparison:2,actual:specified,selectedFieldsMatch:JSON.stringify(specified)===JSON.stringify(sourceExpected),scope:'11个指定字段和两个丁的位置集合，不宣称全盘逐格复核。'},
  civilTimeReconstruction:{input:body.input,pillars:[body.yearGz,body.monthGz,body.dayGz,body.hourGz],actual,mismatchKeys,calendarMatch:mismatchKeys.length===0,
   term:body.term,termAt:body.termAt,nextTerm:body.nextTerm,nextTermAt:body.nextTermAt,
   boundary:'原问时刻不改，原书阴一另作指定盘；交节时刻只提供差异背景，尚未确定作者定局不同的全部原因。'},
  noticeObject:{sourcePlateSlots:slots(sourcePlate),datePlateSlots:slots(body),sourceAdoptedLayer:'earth',sourceAdoptedPalace:4,sourceAdoptedVoidBranches:['辰','巳'],sourceSelectedMonthBranch:'戌',
   oppositeBranchesForBothRecordedVoids:['戌','亥'],oppositeBranchesAdoptedAsCalendar:false,otherBranchSelectionReason:null,
   boundary:'原例用地盘丁所在巽四，不是天盘丁震三，也不是文职工作开门。两空支的冲支只是分别列明；原例没有在已阅段落解释为什么不另取亥月，不据结果补定通用优先级。'},
  timingPhrases:{bodyPrediction:'阴历九月份、阳历10月份，10月7号以后收到',bodyExplanation:'寒露开始进入庚戌月后，戌月冲实巽四',kwReview:'阴历九月（戌月），阳历10月7日或8日交寒露后',unit:'month',exactDayPredicted:null,selectedCalendar:null,computedWindow:null,
   boundary:'原文几种表述分别保留；没有把一个月级、事后解释的候选自动缩成10月9日预报。'},
  calendarComparisons:{lunarNinthMonth:{from:lunarStart,toExclusive:lunarEnd},jieqiXuMonth:{from:coldDew,toExclusive:startWinter},equivalent:false,
   boundary:'这是同一历法库下的换算与词义区分，不构成独立历法交叉认证；日级事件文本不补造具体时刻或时区。'},
  observations,
  actionChange:{reported:true,description:'书载采纳建议后收集并寄送证明材料；不是保持行动不变的独立验证。',causalAttribution:null},
  unresolved:['序言与正文日期未统一，不猜改其中一处。','正文指定阴一与当前交节时刻拆补阴二不同，不借改时强求通过。','地盘丁与天盘丁、开门属于不同观察层次，未有可普遍推广的选择算法。','农历九月与节气戌月范围不同，不能按已知结果选取历法。','书载发出与收到是不同事件，原问多环节与事前逐题成功标准未独立封存。','戌与亥冲支、月份选择及例外的通用采用仍待核。'],
  productionMethodAdded:false,forecastAdded:false,independentCases:0,validatedHit:null,accuracy:null,
  boundary:'已知结果的出版案例只用于方法、字段和语义校核，不作为盲测、真实前瞻样本或准确率；不加入现行正式通知预测，不重算或改写旧档。'};
}
