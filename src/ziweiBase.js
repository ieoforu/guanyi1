import {ZIWEI_BASE_VERSION,ZIWEI_BASE_RULES,ZIWEI_RESEARCH_SOURCES} from './data/ziweiResearch.js';
import {reviewZiweiRule} from './ziweiRuleReview.js';

export const ZIWEI_BRANCHES=Object.freeze(['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']);
export const ZIWEI_PALACE_NAMES=Object.freeze(['命宫','兄弟','夫妻','子女','财帛','疾厄','迁移','交友','官禄','田宅','福德','父母']);
// Traditional fixed branch frame: 巳午未申 / 辰□□酉 / 卯□□戌 / 寅丑子亥.
export const ZIWEI_BRANCH_POSITIONS=Object.freeze([[4,3],[4,2],[4,1],[3,1],[2,1],[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4]].map(p=>Object.freeze(p)));
const mod=n=>((n%12)+12)%12;

export function buildZiweiBase(input){
  if(!input||!Number.isInteger(input.lunarMonth)||input.lunarMonth<1||input.lunarMonth>12)throw new Error('农历月份须为正月至十二月，请勿用公历月份代替。');
  if(!['regular','leap','unknown'].includes(input.monthKind))throw new Error('请明确是否为闰月。');
  if(!Array.isArray(input.hours)||input.hours.length<1||input.hours.length>12||input.hours.some(h=>!Number.isInteger(h)||h<0||h>11))throw new Error('请至少选一个有效时辰；不确定时可以保留多个。');
  const hours=[...new Set(input.hours)].sort((a,b)=>a-b);
  const normalized={lunarMonth:input.lunarMonth,monthKind:input.monthKind,hours};
  const audit=ZIWEI_BASE_RULES.map(rule=>({id:rule.id,...reviewZiweiRule(rule,{method:'classical-research',scope:'base-palaces',facts:{lunarMonthConfirmed:true,regularMonth:input.monthKind==='unknown'?null:input.monthKind==='regular',hourBranchConfirmed:hours.length===1?true:null}},ZIWEI_RESEARCH_SOURCES)}));
  const base={kind:'guanyi.ziwei.base-research',version:ZIWEI_BASE_VERSION,profile:'classical-research',input:normalized,formalEligible:false,audit,
    sourceId:'ZW-QUANSHU-850734',sourceRevision:'850734',
    boundary:'仅按固定转录规则演算命宫、身宫与十二宫；尚未安星或生成命理解读。输入须是已确认的农历月及时辰，未换算公历、时区、夏令时或太阳时。',
  };
  if(input.monthKind!=='regular')return {...base,status:'held',reason:input.monthKind==='leap'?'闰月采用口径尚未核定，本版暂停试算，不自动当作本月或下月。':'须先确认该农历月份是否为闰月。',candidates:[],differences:[]};
  const monthAnchor=mod(2+input.lunarMonth-1);
  const candidates=hours.map(hour=>{
    const life=mod(monthAnchor-hour),body=mod(monthAnchor+hour);
    const palaces=ZIWEI_PALACE_NAMES.map((name,offset)=>{
      const branchIndex=mod(life-offset);
      return {name,branchIndex,branch:ZIWEI_BRANCHES[branchIndex],isBody:branchIndex===body};
    });
    return {id:`month-${input.lunarMonth}-hour-${hour}`,hourIndex:hour,hour:ZIWEI_BRANCHES[hour],life:ZIWEI_BRANCHES[life],body:ZIWEI_BRANCHES[body],bodyPalace:palaces.find(p=>p.isBody).name,palaces,
      steps:[
        {ruleId:'ZW-BASE-LIFE',text:`寅宫起正月，顺数${input.lunarMonth-1}步，生月起点在${ZIWEI_BRANCHES[monthAnchor]}。`},
        {ruleId:'ZW-BASE-LIFE',text:`该宫起子时，逆数${hour}步至${ZIWEI_BRANCHES[hour]}时，命宫在${ZIWEI_BRANCHES[life]}。`},
        {ruleId:'ZW-BASE-BODY',text:`从同一起点顺数${hour}步，身宫在${ZIWEI_BRANCHES[body]}，叠于${palaces.find(p=>p.isBody).name}。`},
        {ruleId:'ZW-BASE-TWELVE',text:'从命宫沿地支逆序，依次安兄弟、夫妻、子女、财帛、疾厄、迁移、交友、官禄、田宅、福德、父母。'},
      ],
    };
  });
  const differences=ZIWEI_PALACE_NAMES.map(name=>({name,positions:[...new Set(candidates.map(c=>c.palaces.find(p=>p.name===name).branch))]})).filter(x=>x.positions.length>1);
  return {...base,status:hours.length===1?'research-single':'research-candidates',candidates,differences,
    uncertainty:hours.length>1?'这些是输入时辰不同产生的候选，不能按候选个数换算概率，也不能据此认定出生时辰。':null};
}
