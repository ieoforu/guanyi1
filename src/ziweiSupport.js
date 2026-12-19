import {buildZiweiMajor,stemForZiweiLunarYear} from './ziweiMajor.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {ZIWEI_MAJOR_PROFILE,ZIWEI_HEAVENLY_STEMS} from './data/ziweiMajor.js';
import {ZIWEI_SUPPORT_VERSION,ZIWEI_SUPPORT_SOURCE,ZIWEI_SUPPORT_RULES,ZIWEI_KUIYUE,ZIWEI_LUCUN,ZIWEI_SUPPORT_SYMBOLS,ZIWEI_TRANSFORMATION_DIFFERENCES} from './data/ziweiSupport.js';
const mod=n=>((n%12)+12)%12;
export function branchForZiweiLunarYear(year){stemForZiweiLunarYear(year);return ZIWEI_BRANCHES[mod(year-4)];}
export function arrangeZiweiSupport(input){
  if(input?.monthKind!=='regular')throw new Error('辅星排布须明确为普通农历月，闰月采用口径尚未核定。');
  if(!Number.isInteger(input.lunarMonth)||input.lunarMonth<1||input.lunarMonth>12)throw new Error('辅星采用的农历生月须为一至十二。');
  if(!Number.isInteger(input.hourIndex)||input.hourIndex<0||input.hourIndex>11)throw new Error('辅星采用的时支索引须为零至十一。');
  const stem=ZIWEI_HEAVENLY_STEMS.indexOf(input.yearStem),branch=ZIWEI_BRANCHES.indexOf(input.yearBranch);
  if(stem<0||branch<0||(stem-branch)%2!==0)throw new Error('请明确有效的生年干支，不能用公历年或生肖猜填。');
  const m=input.lunarMonth-1,h=input.hourIndex,lu=ZIWEI_LUCUN[stem],[kui,yue]=ZIWEI_KUIYUE[stem];
  const fireStart=[2,3,1,9][branch%4],bellStart=branch%4===2?3:10,horse=[2,11,8,5][branch%4];
  return [
    ['左辅',4+m,'ZW-SUPPORT-MONTH'],['右弼',10-m,'ZW-SUPPORT-MONTH'],
    ['文昌',10-h,'ZW-SUPPORT-HOUR'],['文曲',4+h,'ZW-SUPPORT-HOUR'],
    ['天魁',kui,'ZW-SUPPORT-KUIYUE'],['天钺',yue,'ZW-SUPPORT-KUIYUE'],
    ['禄存',lu,'ZW-SUPPORT-LUCUN'],['天马',horse,'ZW-SUPPORT-TIANMA'],
    ['擎羊',lu+1,'ZW-SUPPORT-LUCUN'],['陀罗',lu-1,'ZW-SUPPORT-LUCUN'],
    ['火星',fireStart+h,'ZW-SUPPORT-HUOLING'],['铃星',bellStart+h,'ZW-SUPPORT-HUOLING'],
    ['地空',11-h,'ZW-SUPPORT-HOUR'],['地劫',11+h,'ZW-SUPPORT-HOUR'],
  ].map(([name,index,ruleId])=>({name,branchIndex:mod(index),branch:ZIWEI_BRANCHES[mod(index)],ruleId,sourceId:ZIWEI_SUPPORT_SOURCE.id,tone:ZIWEI_SUPPORT_SYMBOLS[name].tone}));
}
export function buildZiweiSupport(input){
  const major=buildZiweiMajor(input);
  const envelope={kind:'guanyi.ziwei.support-research',version:ZIWEI_SUPPORT_VERSION,profile:ZIWEI_MAJOR_PROFILE,major,
    source:ZIWEI_SUPPORT_SOURCE,rules:ZIWEI_SUPPORT_RULES,pendingRuleDifferences:ZIWEI_TRANSFORMATION_DIFFERENCES,formalEligible:false,candidates:[],status:major.status,
    boundary:'只增加十四辅星的位置，未接入其庙旺、四化、格局和运限，不用辅星数量打分或生成现实预测。'};
  if(major.status==='held')return {...envelope,reason:major.reason};
  let yearBranch=input.yearBranch;
  if(major.input.yearBasis==='candidate-lunar-year'){
    const derived=branchForZiweiLunarYear(major.input.lunarYear);
    if(yearBranch!==undefined&&yearBranch!==derived)throw new Error('所填年支与当前候选的农历年份不一致。');
    yearBranch=derived;
  }
  const candidates=major.candidates.map(chart=>{
    const supportStars=arrangeZiweiSupport({...major.input,hourIndex:chart.hourIndex,yearBranch}).map(star=>({...star,palace:chart.palaces.find(p=>p.branchIndex===star.branchIndex).name}));
    const position=name=>supportStars.find(s=>s.name===name).branch;
    return {...chart,supportStars,palaces:chart.palaces.map(p=>({...p,supportStars:supportStars.filter(s=>s.branchIndex===p.branchIndex)})),steps:[...chart.steps,
      {ruleId:'ZW-SUPPORT-MONTH',text:`农历${major.input.lunarMonth}月，左辅在${position('左辅')}、右弼在${position('右弼')}。`},
      {ruleId:'ZW-SUPPORT-HOUR',text:`${chart.hour}时，文昌在${position('文昌')}、文曲在${position('文曲')}；地空在${position('地空')}、地劫在${position('地劫')}。`},
      {ruleId:'ZW-SUPPORT-KUIYUE',text:`生年${major.input.yearStem}干，天魁在${position('天魁')}、天钺在${position('天钺')}。`},
      {ruleId:'ZW-SUPPORT-LUCUN',text:`禄存在${position('禄存')}；地支顺行前一宫为擎羊${position('擎羊')}，后一宫为陀罗${position('陀罗')}。`},
      {ruleId:'ZW-SUPPORT-HUOLING',text:`年支采用${yearBranch}，据对应起点顺数至${chart.hour}时，火星在${position('火星')}、铃星在${position('铃星')}。`},
      {ruleId:'ZW-SUPPORT-TIANMA',text:`按${yearBranch}年所属三合局安年系天马，位置在${position('天马')}。此处不混入月系天马。`},
    ]};
  });
  return {...envelope,input:{...major.input,yearBranch},candidates};
}
