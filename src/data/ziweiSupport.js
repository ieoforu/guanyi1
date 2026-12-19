import {ZIWEI_MAJOR_SOURCE,ZIWEI_MAJOR_PROFILE} from './ziweiMajor.js';
export const ZIWEI_SUPPORT_VERSION='GY-ZW-SUPPORT-0.1.0';
export const ZIWEI_SUPPORT_SOURCE={...ZIWEI_MAJOR_SOURCE,locator:'PDF第46—54、58—59页：辅弼昌曲、空劫、魁钺、禄羊陀、火铃及年系天马。物理页已核对，出版版次仍未核定。'};
export const ZIWEI_SUPPORT_RULES=[
  {id:'ZW-SUPPORT-MONTH',title:'按农历生月安左辅右弼',pages:[46,47]},
  {id:'ZW-SUPPORT-HOUR',title:'按时支安文昌文曲、地空地劫',pages:[46,48,49]},
  {id:'ZW-SUPPORT-KUIYUE',title:'按生年干安天魁天钺',pages:[50,51]},
  {id:'ZW-SUPPORT-LUCUN',title:'按生年干安禄存及前后羊陀',pages:[51,52,53]},
  {id:'ZW-SUPPORT-HUOLING',title:'年支定起点，顺数时支安火铃',pages:[53,54]},
  {id:'ZW-SUPPORT-TIANMA',title:'按生年支三合局安年系天马',pages:[58,59]},
].map(rule=>({...rule,version:ZIWEI_SUPPORT_VERSION,method:ZIWEI_MAJOR_PROFILE,sourceId:ZIWEI_SUPPORT_SOURCE.id,status:'research-only',formalEligible:false}));
// Explicit branch positions; no conversion to the reference software's 寅=0 frame.
export const ZIWEI_KUIYUE=Object.freeze([[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[1,7],[6,2],[3,5],[3,5]].map(Object.freeze));
export const ZIWEI_LUCUN=Object.freeze([2,3,5,6,5,6,8,9,11,0]);
export const ZIWEI_SUPPORT_COLORS=Object.freeze({soft:'#9bbfb8',resource:'#d3b77d',movement:'#93b3d0',tension:'#c69c95',gap:'#a99bbf'});
export const ZIWEI_SUPPORT_SYMBOLS=Object.freeze({
  左辅:{tone:'soft',tag:'协作',text:'基础象意偏向协助与合作，可以从如何获得和提供支持来理解。'},
  右弼:{tone:'soft',tag:'支持',text:'基础象意偏向配合与支持，先关注关系中的倾听和分工。'},
  文昌:{tone:'soft',tag:'条理',text:'基础象意涉及文字、学习和条理，不能由此直接判断成绩。'},
  文曲:{tone:'soft',tag:'表达',text:'基础象意涉及才艺、感受和表达，需要和实际能力一起看。'},
  天魁:{tone:'soft',tag:'助力',text:'传统上讨论机会与助力，落宫不代表某位贵人一定会出现。'},
  天钺:{tone:'soft',tag:'机会',text:'传统上讨论支持与机会的象意，不能指定帮助者的身份。'},
  禄存:{tone:'resource',tag:'储备',text:'可从资源与储备理解，不直接等同于现实存款或收入。'},
  天马:{tone:'movement',tag:'流动',text:'可从流动与变化理解，不单凭这一星判断搬家或出国。'},
  擎羊:{tone:'tension',tag:'推进',text:'象意涉及直接推进及其摩擦，不从星名推断伤灾。'},
  陀罗:{tone:'tension',tag:'反复',text:'象意涉及反复、延迟与钻研，需要观察推进的实际条件。'},
  火星:{tone:'tension',tag:'急速',text:'可从急速与冲动的象意理解，不据此认定事情突然变坏。'},
  铃星:{tone:'tension',tag:'压力',text:'可从内在张力与积累的象意理解，不作心理或疾病诊断。'},
  地空:{tone:'gap',tag:'落地',text:'可从想法与落地之间的距离理解，不等于这个领域一无所有。'},
  地劫:{tone:'gap',tag:'取舍',text:'可从投入、落差与取舍理解，不直接推断财物损失。'},
});
// A documented disagreement, deliberately excluded from the position engine.
export const ZIWEI_TRANSFORMATION_DIFFERENCES=[
  {yearStem:'戊',aspect:'科',reproduction:'太阳',iztroDefault:'右弼'},
  {yearStem:'庚',aspect:'科',reproduction:'天府',iztroDefault:'太阴'},
  {yearStem:'壬',aspect:'科',reproduction:'天府',iztroDefault:'左辅'},
].map(item=>({...item,reproductionPage:49,reference:'iztro@2.6.5/lib/data/heavenlyStems.js',adopted:false,reason:'只登记两份资料的差异；不据此认定印刷原版、全部流派或现实效果，不在当前盘面套用任一四化表。'}));
