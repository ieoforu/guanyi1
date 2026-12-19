import {LunarUtil} from 'lunar-javascript';
import {buildZiweiBase,ZIWEI_BRANCHES} from './ziweiBase.js';
import {ZIWEI_MAJOR_VERSION,ZIWEI_MAJOR_PROFILE,ZIWEI_HEAVENLY_STEMS,ZIWEI_MAJOR_SOURCE,ZIWEI_MAJOR_RULES,ZIWEI_REMAINDER_BRANCHES,ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
const mod=(value,base=12)=>((value%base)+base)%base;
const BUREAUS=Object.freeze({水:2,木:3,金:4,土:5,火:6});

export function stemForZiweiLunarYear(year){
  if(!Number.isInteger(year)||year<1||year>9999)throw new Error('请提供有效的农历年份。');
  return ZIWEI_HEAVENLY_STEMS[mod(year-4,10)];
}
export function ziweiPalaceStems(yearStem){
  const yearIndex=ZIWEI_HEAVENLY_STEMS.indexOf(yearStem);
  if(yearIndex<0)throw new Error('请明确本次采用的生年天干，不能按生肖或公历年猜填。');
  const tigerStem=(yearIndex%5*2+2)%10;
  return ZIWEI_BRANCHES.map((branch,index)=>({branch,branchIndex:index,stem:ZIWEI_HEAVENLY_STEMS[(tigerStem+mod(index-2))%10]}));
}
export function ziweiFiveElement(stem,branch){
  if(!ZIWEI_HEAVENLY_STEMS.includes(stem)||!ZIWEI_BRANCHES.includes(branch))throw new Error('命宫干支无效。');
  const ganzhi=stem+branch,nayin=LunarUtil.NAYIN[ganzhi];
  if(!nayin)throw new Error('这组宫干与地支不能组成六十甲子，请复查宫干顺序。');
  const element=nayin.slice(-1),value=BUREAUS[element];
  if(!value)throw new Error('纳音五行无法识别。');
  return {ganzhi,nayin,element,value,label:element+['','','二','三','四','五','六'][value]+'局',sourceId:ZIWEI_MAJOR_SOURCE.id};
}
export function locateZiweiMajor(day,bureau){
  if(!Number.isInteger(day)||day<1||day>30)throw new Error('农历出生日须为初一至三十。');
  if(!Number.isInteger(bureau)||!ZIWEI_REMAINDER_BRANCHES[bureau])throw new Error('五行局须为水二、木三、金四、土五或火六局。');
  const quotient=Math.floor(day/bureau),remainder=day%bureau;
  const seed=ZIWEI_REMAINDER_BRANCHES[bureau][remainder];
  const branchIndex=remainder===0?mod(2+quotient-1):mod(seed+quotient);
  const tianfuIndex=mod(4-branchIndex);
  return {day,bureau,quotient,remainder,seedBranch:ZIWEI_BRANCHES[seed],branchIndex,branch:ZIWEI_BRANCHES[branchIndex],tianfuIndex,tianfu:ZIWEI_BRANCHES[tianfuIndex]};
}
export function arrangeZiweiMajorStars(ziweiIndex){
  if(!Number.isInteger(ziweiIndex)||ziweiIndex<0||ziweiIndex>11)throw new Error('紫微地支位置无效。');
  const tianfuIndex=mod(4-ziweiIndex);
  return ZIWEI_MAJOR_GROUPS.flatMap(group=>group.stars.map(([name,offset])=>{
    const branchIndex=mod((group.id==='ziwei'?ziweiIndex:tianfuIndex)+group.direction*offset);
    return {name,group:group.id,branchIndex,branch:ZIWEI_BRANCHES[branchIndex],offset};
  }));
}
export function buildZiweiMajor(input){
  const base=buildZiweiBase(input);
  const envelope={...base,kind:'guanyi.ziwei.major-research',version:ZIWEI_MAJOR_VERSION,baseVersion:base.version,profile:ZIWEI_MAJOR_PROFILE,
    majorSource:ZIWEI_MAJOR_SOURCE,majorRules:ZIWEI_MAJOR_RULES,formalEligible:false,
    boundary:'只试算命身十二宫、宫干、五行局与十四主星位置。未安齐辅星杂曜，未核庙旺四化、运限和综合解读；不输出事件预测。网络重排本的出版版次尚未核定。'};
  if(base.status==='held')return {...envelope};
  ziweiPalaceStems(input.yearStem);
  if(!Number.isInteger(input.lunarDay)||input.lunarDay<1||input.lunarDay>30)throw new Error('请补充本次采用的农历出生日，范围为初一至三十。');
  const yearBasis=input.yearBasis||'supplied-stem';
  if(!['supplied-stem','candidate-lunar-year'].includes(yearBasis))throw new Error('生年取用口径尚未明确。');
  if(yearBasis==='candidate-lunar-year'&&stemForZiweiLunarYear(input.lunarYear)!==input.yearStem)throw new Error('所填天干与所声明的农历年份不一致，请重新核对。');
  const stems=ziweiPalaceStems(input.yearStem);
  const candidates=base.candidates.map(candidate=>{
    const lifeIndex=ZIWEI_BRANCHES.indexOf(candidate.life),fiveElement=ziweiFiveElement(stems[lifeIndex].stem,candidate.life),position=locateZiweiMajor(input.lunarDay,fiveElement.value);
    const majorStars=arrangeZiweiMajorStars(position.branchIndex).map(star=>({...star,palace:candidate.palaces.find(p=>p.branchIndex===star.branchIndex).name}));
    const palaces=candidate.palaces.map(p=>({...p,stem:stems[p.branchIndex].stem,ganzhi:stems[p.branchIndex].stem+p.branch,majorStars:majorStars.filter(s=>s.branchIndex===p.branchIndex)}));
    return {...candidate,palaces,majorStars,fiveElement,position,steps:[...candidate.steps,
      {ruleId:'ZW-MAJOR-STEMS',text:`生年采用${input.yearStem}干，寅宫从${stems[2].stem}起；命宫干支为${fiveElement.ganzhi}。`},
      {ruleId:'ZW-MAJOR-BUREAU',text:`${fiveElement.ganzhi}纳音为${fiveElement.nayin}，五行属${fiveElement.element}，定为${fiveElement.label}。`},
      {ruleId:'ZW-MAJOR-ZIWEI',text:`${input.lunarDay}日除以局数${fiveElement.value}，商${position.quotient}、余${position.remainder}；${position.remainder===0?'寅宫计第一位，按商数定位':'余数落在'+position.seedBranch+'，再顺移商数'}，紫微在${position.branch}。`},
      {ruleId:'ZW-MAJOR-TIANFU',text:`沿寅申轴对应，紫微在${position.branch}，天府在${position.tianfu}。`},
      {ruleId:'ZW-MAJOR-GROUPS',text:'按紫微系逆排六星、天府系顺排八星，分别保留每颗主星的地支与宫名。'},
    ]};
  });
  return {...envelope,input:{...base.input,lunarDay:input.lunarDay,yearStem:input.yearStem,yearBasis,lunarYear:yearBasis==='candidate-lunar-year'?input.lunarYear:null},candidates,
    yearBasisNote:yearBasis==='candidate-lunar-year'?`本次研究按所选候选的农历${input.lunarYear}年取年干；未据此冻结两派的生年分界。`:'生年干由当前输入明确指定；未从公历年或生肖推算。',
    verificationScope:'基于已登记重排页的有限算法核查与独立软件对照；软件一致不代替原书版本、完整规则或现实预测效果的核验。'};
}
