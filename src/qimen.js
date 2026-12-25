import {addLifeReading} from './qimenLife.js';
import lunar from 'lunar-javascript';
import {annotateQimenPlate,annotateQimenDay} from './qimenAnnotations.js';
import {QIMEN_RULES,QIMEN_CONFLICTS} from './data/qimenRules.js';
import witnesses from './data/qimenWitnesses.json' with {type:'json'};
import verification from './data/qimenVerification.json' with {type:'json'};
import {QIMEN_PROTOCOLS,questionAspects,asksTimingBasisOnly,parseQimenQuestions} from './data/qimenProtocols.js';
import {buildModernStudy} from './qimenModern.js';
import {explainQimenQuestion} from './qimenCaseReading.js';
import {validateNatalScope} from './qimenNatal.js';
import {buildPlainQimenAnswer} from './qimenPlainAnswer.js';
import {assessQimenRule} from './qimenRuleAssessment.js';
import {normaliseQuestionCriteria,resolveQuestionCriterion} from './qimenQuestionCriteria.js';
import {validateQimenDeadline} from './qimenDeadline.js';
import {reviewProspectiveChronology,applyProspectiveChronology} from './qimenProspectiveChronology.js';
import {parseQimenChartInput} from './qimenTime.js';
import {reviewQimenInputTime,applyInputTimeReview} from './qimenInputTimeReview.js';

export const QIMEN_PROFILE=Object.freeze({id:'GY-SJ-ZP-CB-0.2',name:'时家转盘 · 拆补法',zone:'北京时间 UTC+8',dayBoundary:'子初 23:00 换日',center:'中五寄坤二，天禽随天芮',spirits:'值符、腾蛇、太阴、六合、白虎、玄武、九地、九天；阳顺阴逆',annotations:'天盘六仪刑支、古典三奇入墓、星门伏吟反吟与五不遇时；寄干身份分开',status:'盘面研读与规则研校版；分类成败及应期待核'});
export const QIMEN_SOURCES=[
 {id:'J1',title:'《遁甲演义》卷一 · 时家奇门',url:'https://www.shidianguji.com/book/SK1616/chapter/1l9lop9pxtqgk',use:'阳一、阴九六旬值符值使与三奇六仪本位的原文例证。'},
 {id:'J2',title:'《遁甲演义》卷一 · 闰诀、又引证；卷三 · 奇遁布局法',url:'https://zh.wikisource.org/zh/遁甲演義',use:'符头分元、交节拆补、地盘顺逆、值符随时干、值使随时宫与寄宫；不同章节的方法已分开。'},
 {id:'L1',title:'lunar-javascript · 历法实现',url:'https://github.com/6tail/lunar-javascript',use:'公历、干支、节气时刻；实际安装版本记入档案。'},
 {id:'M1',title:'《神奇之门》2011年5月第1版',url:'https://item.xhsd.com/items/1010000101398179',use:'版权页及分类选页已核，讨债、本人文职求职与合伙经营取用研读；不是完整综合成败或应期认证。'},
 {id:'M2',title:'《开悟之门》2004年6月第1版',url:'https://github.com/wuyanmei/books/blob/master/%E5%BC%80%E6%82%9F%E4%B9%8B%E9%97%A8-%E5%BC%A0%E5%BF%97%E6%98%A5.pdf',use:'十二状态正文作为经主本关键点核对的补充；应期分类另登记方法范围和待选前提，未自动采用日期算法或不同九星优先级。'}
];
export const RING=[1,8,3,4,9,2,7,6], GRID=[4,9,2,3,5,7,8,1,6];
export const PALACES={1:{name:'坎一',direction:'北',element:'水',branches:'子'},2:{name:'坤二',direction:'西南',element:'土',branches:'未申'},3:{name:'震三',direction:'东',element:'木',branches:'卯'},4:{name:'巽四',direction:'东南',element:'木',branches:'辰巳'},5:{name:'中五',direction:'中央',element:'土',branches:''},6:{name:'乾六',direction:'西北',element:'金',branches:'戌亥'},7:{name:'兑七',direction:'西',element:'金',branches:'酉'},8:{name:'艮八',direction:'东北',element:'土',branches:'丑寅'},9:{name:'离九',direction:'南',element:'火',branches:'午'}};
const STARS={1:'天蓬',2:'天芮',3:'天冲',4:'天辅',5:'天禽',6:'天心',7:'天柱',8:'天任',9:'天英'};
const DOORS={1:'休',2:'死',3:'伤',4:'杜',6:'开',7:'惊',8:'生',9:'景'};
const DOOR_ELEMENTS={休:'水',生:'土',伤:'木',杜:'木',景:'火',死:'土',惊:'金',开:'金'};
const SPIRITS=['值符','腾蛇','太阴','六合','白虎','玄武','九地','九天'];
const INSTRUMENTS=[...'戊己庚辛壬癸丁丙乙'],STEMS=[...'甲乙丙丁戊己庚辛壬癸'],BRANCHES=[...'子丑寅卯辰巳午未申酉戌亥'];
const JIAZI=Array.from({length:60},(_,i)=>STEMS[i%10]+BRANCHES[i%12]);
export const TERM_JU={冬至:[1,7,4],小寒:[2,8,5],大寒:[3,9,6],立春:[8,5,2],雨水:[9,6,3],惊蛰:[1,7,4],春分:[3,9,6],清明:[4,1,7],谷雨:[5,2,8],立夏:[4,1,7],小满:[5,2,8],芒种:[6,3,9],夏至:[9,3,6],小暑:[8,2,5],大暑:[7,1,4],立秋:[2,5,8],处暑:[1,4,7],白露:[9,3,6],秋分:[7,1,4],寒露:[6,9,3],霜降:[5,8,2],立冬:[6,9,3],小雪:[5,8,2],大雪:[4,7,1]};
const wrap=(n,m)=>((n%m)+m)%m,host=n=>n===5?2:n;
const hourVoid=['戌亥','申酉','午未','辰巳','寅卯','子丑'];
const controls=(a,b)=>({木:'土',土:'水',水:'火',火:'金',金:'木'}[a]===b);
const generates=(a,b)=>({木:'火',火:'土',土:'金',金:'水',水:'木'}[a]===b);

export function buildQimenPlate({ju,dun,hourGz}){
 if(!Number.isInteger(ju)||ju<1||ju>9||!['阳','阴'].includes(dun)||!JIAZI.includes(hourGz))throw new Error('局数、阴阳遁或时干支无效。');
 const direction=dun==='阳'?1:-1,index=JIAZI.indexOf(hourGz),xunIndex=Math.floor(index/10),hidden=INSTRUMENTS[xunIndex];
 const earth={};INSTRUMENTS.forEach((stem,i)=>earth[wrap(ju-1+direction*i,9)+1]=stem);
 const find=stem=>Number(Object.keys(earth).find(n=>earth[n]===stem));
 const origin=find(hidden),originHost=host(origin),hourStem=hourGz[0]==='甲'?hidden:hourGz[0],starTarget=host(find(hourStem));
 const doorNumeric=wrap(origin-1+direction*(index%10),9)+1,doorTarget=host(doorNumeric);
 const starShift=wrap(RING.indexOf(starTarget)-RING.indexOf(originHost),8),doorShift=wrap(RING.indexOf(doorTarget)-RING.indexOf(originHost),8);
 const cells=Object.fromEntries(Object.entries(PALACES).map(([n,p])=>[n,{number:Number(n),...p,earth:earth[n],earthExtra:Number(n)===2?earth[5]:null,heaven:null,heavenExtra:null,star:null,door:null,spirit:null,flags:[]}]));
 RING.forEach((source,i)=>{
  const target=RING[(i+starShift)%8];cells[target].star=STARS[source];cells[target].starSource=source;cells[target].heaven=earth[source];if(source===2){cells[target].companion='天禽';cells[target].heavenExtra=earth[5];}
  cells[RING[(i+doorShift)%8]].door=DOORS[source];
 });
 SPIRITS.forEach((name,i)=>cells[RING[wrap(RING.indexOf(starTarget)+direction*i,8)]].spirit=name);
 const voids=hourVoid[xunIndex];
 RING.forEach(n=>{const c=cells[n];c.voidBranches=[...c.branches].filter(b=>voids.includes(b));if(c.voidBranches.length)c.flags.push(`时旬空 ${c.voidBranches.join('')}`);if(controls(DOOR_ELEMENTS[c.door],c.element))c.flags.push('门迫');});
 const result={ju,dun,hourGz,xun:JIAZI[xunIndex*10],hidden,voids,earth,cells,chief:{star:STARS[origin],door:DOORS[originHost],origin,starTarget,doorTarget,doorNumeric},starFuyin:RING.every(n=>cells[n].star===STARS[n]),doorFuyin:RING.every(n=>cells[n].door===DOORS[n])};
 return Object.assign(result,annotateQimenPlate(result));
}

export function castQimen(input){
 const parsed=parseQimenChartInput(input);if(!parsed)throw new Error('请填写有效的北京时间。');
 const [year,month,day,hour,minute,second]=parsed.normalised.split(/[-T:]/).map(Number);if(year<1901||year>2099)throw new Error('本版支持 1901—2099 年。');
 const leap=year%4===0&&(year%100!==0||year%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(month<1||month>12||day<1||day>days[month-1]||hour<0||hour>23||minute<0||minute>59)throw new Error('日期或时间无效，请核对。');
 const solar=lunar.Solar.fromYmdHms(year,month,day,hour,minute,second);if(solar.toYmdHms()!==parsed.normalised.replace('T',' '))throw new Error('日期无效，请核对。');
 const l=solar.getLunar(),eight=l.getEightChar();eight.setSect(1);
 const dayGz=eight.getDay(),hourGz=eight.getTime(),index=JIAZI.indexOf(dayGz),headIndex=index-index%5,head=JIAZI[headIndex];
 const yuan='子午卯酉'.includes(head[1])?0:'寅申巳亥'.includes(head[1])?1:2;
 const term=l.getPrevJieQi(false),termName=term.getName();if(!TERM_JU[termName])throw new Error('当前节气名称未能匹配，已停止排盘。');
 const dun=Object.keys(TERM_JU).indexOf(termName)<12?'阳':'阴',ju=TERM_JU[termName][yuan];
 const plate=buildQimenPlate({ju,dun,hourGz});plate.globalSignals.push(...annotateQimenDay(dayGz,hourGz));
 return {...plate,input,profile:QIMEN_PROFILE.id,calendarVersion:'lunar-javascript 1.7.8',yearGz:eight.getYear(),monthGz:eight.getMonth(),dayGz,head,yuan:['上','中','下'][yuan],term:termName,termAt:term.getSolar().toYmdHms(),nextTerm:l.getNextJieQi(false).getName(),nextTermAt:l.getNextJieQi(false).getSolar().toYmdHms(),dayHidden:INSTRUMENTS[Math.floor(index/10)],steps:[
  {id:'L1',text:`输入 ${input.replace('T',' ')}，按北京时间解释；子初 23:00 换日。四柱为 ${eight.getYear()} ${eight.getMonth()} ${dayGz} ${hourGz}。`},
  {id:'J2',text:`前一节气为${termName}，交节时刻 ${term.getSolar().toYmdHms()}。本日日干支${dayGz}，符头${head}，属${['上','中','下'][yuan]}元，查${termName}${TERM_JU[termName].join('·')}，得${dun}遁${ju}局。`},
  {id:'J2',text:`从${ju}宫起，按洛书数序${dun==='阳'?'顺':'逆'}布戊己庚辛壬癸丁丙乙。中宫干为${plate.earth[5]}，寄坤二。`},
  {id:'J1',text:`${hourGz}属${plate.xun}旬，甲遁${plate.hidden}。旬首仪在${plate.chief.origin}宫，值符为${plate.chief.star}，值使为${plate.chief.door}门。`},
  {id:'J2',text:`值符随时干至${plate.chief.starTarget}宫；值使从旬首所在${plate.chief.origin}宫，按九宫数序${dun==='阳'?'顺':'逆'}数${JIAZI.indexOf(hourGz)%10}位至${plate.chief.doorNumeric}宫${plate.chief.doorNumeric===5?'，中五寄坤二':''}。余星与门沿八宫同转。`},
  {id:'J2',text:`八神从值符落宫起${dun==='阳'?'顺':'逆'}布；时旬空${plate.voids}。附注按${QIMEN_PROFILE.id}固定条件列出；刑支、三奇入墓等须区分天盘、寄干和本旬值符，不单独判成败。`}
 ]};
}

export const DOOR_GLOSSES={休:'休整、沟通与恢复。',生:'生长、资源与经营。',伤:'行动、竞争与损耗。',杜:'阻隔、技术与隐蔽。',景:'展示、文书与可见性。',死:'停滞、终止与收束。',惊:'惊动、争议与消息。',开:'开放、启动与机会。'};
export function explainPalace(c){return {facts:`${c.name}宫属${c.element}，位于${c.direction}。地盘${c.earth}${c.earthExtra?'，寄干'+c.earthExtra:''}；天盘${c.heaven||'—'}${c.heavenExtra?'，随禽干'+c.heavenExtra:''}。`,structure:c.number===5?'中宫不排八门；天禽与中宫干随天芮转动。':`${c.star}${c.companion?'与'+c.companion:''}、${c.door}门、${c.spirit}同宫。${DOOR_GLOSSES[c.door]}`,caution:c.flags.length?`${c.flags.join('；')}。须区分本旬值符、天盘主干和随禽寄干，不以条目数量直接判定成败。`:'本宫未触发当前已实现的位置标记；不表示全部规则均已覆盖，也不等于吉。'};}

export function makeQimenReport(chart,caseInfo){
 caseInfo=JSON.parse(JSON.stringify(caseInfo));
 const natalGz=validateNatalScope(caseInfo);if(natalGz)caseInfo.natalGz=natalGz;
 const questions=parseQimenQuestions(caseInfo.questions);
 if(!questions.length)throw new Error('至少填写一个要回答的问题。');
 validateQimenDeadline(caseInfo.deadline,chart?.input?.slice(0,10));
 if(!caseInfo.success.trim())throw new Error('请补全判断期限和成功标准。');
 if(questions.length>8)throw new Error('一次最多记录八个问题。');
 caseInfo.success=caseInfo.success.trim();if(caseInfo.success.length>240)throw new Error('共用成功标准请控制在240字以内。');
 const criteria=normaliseQuestionCriteria(caseInfo.questionCriteria,questions);if(criteria.length)caseInfo.questionCriteria=criteria;else delete caseInfo.questionCriteria;
 const dayStem=chart.dayGz[0]==='甲'?chart.dayHidden:chart.dayGz[0],hourStem=chart.hourGz[0]==='甲'?chart.hidden:chart.hourGz[0];
 const find=stem=>RING.filter(n=>chart.cells[n].heaven===stem||chart.cells[n].heavenExtra===stem);
 const dayPalaces=find(dayStem),hourPalaces=find(hourStem);
 const self=chart.cells[dayPalaces[0]],matter=chart.cells[hourPalaces[0]];
 let relation='取用位置不足，不能解释宫位关系。';
 let relationKey;
 if(self&&matter){
  const a=self.element,b=matter.element;
  relationKey=self.number===matter.number?'same':a===b?'peer':generates(b,a)?'receive':generates(a,b)?'give':controls(b,a)?'constrained':'manage';
  relation={
   same:'日干与时干同宫，表示两个观察点落在同一宫位。',peer:'日干宫与时干宫五行比和。',
   receive:'时干宫五行生日干宫，为宫位相生关系。',give:'日干宫五行生时干宫，为宫位相生关系。',
   constrained:'时干宫五行克日干宫，为宫位相克关系。',manage:'日干宫五行克时干宫，为宫位相克关系。'
  }[relationKey];
 }
 const protocol=QIMEN_PROTOCOLS[caseInfo.category]||QIMEN_PROTOCOLS.其他;
 const modernStudy=buildModernStudy(chart,caseInfo);
 const inputTimeReview=reviewQimenInputTime(chart);
 if(caseInfo.timePrecision!==undefined&&(!['minute','second'].includes(caseInfo.timePrecision)||caseInfo.timePrecision!==inputTimeReview.precision))throw new Error('所选时间精度与起局输入不一致，请核对分钟或秒数。');
 const createdAt=new Date().toISOString(),registrationReview=reviewProspectiveChronology({createdAt,chartInput:chart.input,deadline:caseInfo.deadline});
 const research={protocol,relatedPalaces:[...new Set([...dayPalaces,...hourPalaces])],relevantSignals:[...new Set([...dayPalaces,...hourPalaces])].flatMap(n=>chart.cells[n].signals||[]),globalSignals:chart.globalSignals||[],explanation:'这些是基础观察宫与全盘的已核条件，不等同于分类用神已经核定，更不是所问事件的预测证据。'};
 return addLifeReading({
  createdAt,inputTimeReview,registrationReview:{...registrationReview,applies:caseInfo.purpose==='前瞻观察'},reportVersion:'GY-QM-REPORT-0.2.68',profile:chart.profile,profileSnapshot:structuredClone(QIMEN_PROFILE),sourcesSnapshot:structuredClone(QIMEN_SOURCES),rulesSnapshot:structuredClone(QIMEN_RULES),conflictsSnapshot:structuredClone(QIMEN_CONFLICTS),witnessVersion:witnesses.version,witnessSourcesSnapshot:structuredClone(witnesses.sources),verificationSnapshot:structuredClone(verification),caseInfo:structuredClone(caseInfo),chart,research,modernStudy,
  questions:questions.map((question,i)=>{const criterion=resolveQuestionCriterion(caseInfo,question,i+1),questionInfo={...caseInfo,success:criterion.success};const aspects=questionAspects(question),basisOnly=asksTimingBasisOnly(question)&&aspects.length===1&&aspects[0]==='时间',reasoning=explainQimenQuestion(question,aspects,modernStudy,basisOnly,criterion.success,caseInfo.situation||''),ruleAssessment=applyInputTimeReview(applyProspectiveChronology(assessQimenRule({question,aspects,study:modernStudy,reasoning,caseInfo:questionInfo,basisOnly}),registrationReview,caseInfo.purpose),inputTimeReview),plainAnswer=buildPlainQimenAnswer({question,aspects,study:modernStudy,reasoning,basisOnly,deadline:caseInfo.deadline,assessment:ruleAssessment});return {index:i+1,question,successCriterion:criterion.success,criterionSource:criterion.source,aspects,intent:basisOnly?'timing-capability':'event',conclusion:ruleAssessment.issued?'传统规则倾向：'+ruleAssessment.forecast.direction+'，尚待验证':ruleAssessment.inputTimeReview?.issues.length?'起局分钟内跨交节，暂不作结果判断':ruleAssessment.registrationReview?.issues.length?'时间顺序未通过本地核对，未登记新的前瞻预测':basisOnly?'本版不能给出有依据的具体时间':'无法据本版已核规则判定',answer:ruleAssessment.inputTimeReview?.issues.length||ruleAssessment.issued||ruleAssessment.registrationReview?.issues.length?plainAnswer.explanation:reasoning?.summary||(basisOnly?'本项询问能否提供应期依据。本版尚未核定此类事项的应期取法、适用条件与原例，当前不能据盘推出具体日期。填写的截止日期仅是判断窗口，不是计算出的应期。':`本项涉及${aspects.join('、')}。${protocol.scope} 当前尚未完成该类事项的专用取用与综合占断校勘，不能将基础宫位或单一标记转换为此问题的确定答案。`),timing:`期限固定为${caseInfo.deadline}；未核齐应期方法的采用条件，不能给出具体日期。`,missing:reasoning?.missing.join('；')||modernStudy.missing?.join('；')||protocol.taking,...(reasoning?{reasoning}:{}),plainAnswer,ruleAssessment,status:ruleAssessment.issued?(ruleAssessment.forecast.registeredAsPrediction?'待验证预测':'规则倾向，未验证'):'未形成可验证预测'};}),
  selection:{dayStem,hourStem,dayIdentity:{real:chart.dayGz[0],position:dayStem},hourIdentity:{real:chart.hourGz[0],position:hourStem},dayPalaces,hourPalaces,note:modernStudy.protocol?modernStudy.protocol.selection+' 基础日时干观察与分类取用分别保留；完整综合成败与应期待核。':protocol.taking},relation,
  contrary:research.relatedPalaces.flatMap(n=>chart.cells[n].flags.map(f=>`${chart.cells[n].name}宫：${f}`)),
  boundary:'基础盘交叉一致不等于预测准确。问题、期限、成功标准与规则快照固定保存；盘面标记不按吉凶计票，应期不猜报。'
 },relationKey);
}


