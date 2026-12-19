import {MODERN_STUDY,MODERN_CASES} from './data/qimenModernStudy.js';
import {analyzeQimenStates,analyzeRoleIdentities} from './qimenStates.js';
import {analyzeQimenPatterns} from './qimenPatterns.js';
import {analyzeQimenTiming} from './qimenTiming.js';
import {buildCaseReading} from './qimenCaseReading.js';
import {analyzeAdversePatterns} from './qimenAdverse.js';
import {validateNatalScope,natalPositionStem} from './qimenNatal.js';
import {analyzeJobPalaceOpposition} from './qimenPalaceOpposition.js';
import {buildRoleContext} from './qimenRoleContext.js';

const ring=[1,8,3,4,9,2,7,6];
const nativeStars={1:'天蓬',2:'天芮',3:'天冲',4:'天辅',6:'天心',7:'天柱',8:'天任',9:'天英'};
const generates={木:'火',火:'土',土:'金',金:'水',水:'木'};
const controls={木:'土',土:'水',水:'火',火:'金',金:'木'};

function onePalace(chart,predicate){
 const found=ring.filter(n=>predicate(chart.cells[n]));
 if(found.length!==1)throw new Error('分类取用位置不能唯一确定，停止本项研读。');
 return found[0];
}

export function resolveModernRoles(chart,methodCase,caseInfo={}){
 const role=(id,label,symbol,palace,basis)=>({id,label,symbol,palace,palaceName:chart.cells[palace].name,element:chart.cells[palace].element,basis});
 const stemRole=(id,label,gz,hidden)=>{const realStem=gz?.[0],stem=realStem==='甲'?hidden:realStem;return {...role(id,label,realStem===stem?stem:`${realStem}（遁${stem}）`,onePalace(chart,c=>c.heaven===stem||c.heavenExtra===stem),realStem===stem?'天盘干位置；随禽寄干单列身份':`真实天干${realStem}，借旬仪${stem}定位；两者状态不互相代替`),realStem,positionStem:stem,identityGz:gz};};
 const doorRole=(id,label,door)=>role(id,label,door+'门',onePalace(chart,c=>c.door===door),'八门现落宫');
 if(methodCase==='debt-collection'){
  const chiefPalace=chart.chief.starTarget,debtorStar=nativeStars[chiefPalace];
  if(!debtorStar)throw new Error('天乙本位星不能确定，停止本项研读。');
  const debtorPalace=onePalace(chart,c=>c.star===debtorStar||c.companion===debtorStar);
  return [role('creditor','债权方',chart.chief.star,chiefPalace,'本旬大值符现落宫'),role('debtor','欠债方',debtorStar,debtorPalace,`值符在${chart.cells[chiefPalace].name}宫 → 本位星${debtorStar} → 该星天盘现落${chart.cells[debtorPalace].name}宫；此为天乙`),doorRole('collector','讨债方','伤')];
 }
 if(methodCase==='civil-job-self'){
  const roles=[stemRole('self','求职本人',chart.dayGz,chart.dayHidden),doorRole('work','文职工作及单位','开')];
  if(caseInfo.natalGz){const n=validateNatalScope({...caseInfo,category:caseInfo.category||'求职',methodCase});roles.push({...stemRole('natal','本人年命观察点',n,natalPositionStem(n)),natalGz:n,basis:'本人出生年干支'+n+'；'+(n[0]==='甲'?'以本年命所遁'+natalPositionStem(n)+'定位，不借起局日时旬仪':'以年命天干的天盘位置定位')+'。与日干观察同一求职者，不是另一位当事人'});}
  return roles;
 }
 if(methodCase==='joint-business')return [stemRole('self','我方',chart.dayGz,chart.dayHidden),stemRole('partner','合伙方',chart.hourGz,chart.hidden),doorRole('profit','经营收益观察点','生')];
 throw new Error('分类取用范围尚未登记。');
}

function compare(a,b){
 const kind=a.palace===b.palace?'same-palace':a.element===b.element?'same-element':generates[a.element]===b.element?'generates':generates[b.element]===a.element?'generated-by':controls[a.element]===b.element?'controls':'controlled-by';
 const verb={'same-palace':'同宫','same-element':'五行比和',generates:'生','generated-by':'受生于',controls:'克','controlled-by':'受克于'}[kind];
 return {from:a.id,to:b.id,kind,text:`${a.label}（${a.palaceName}·${a.element}）${verb}${b.label}（${b.palaceName}·${b.element}）`};
}

export function buildModernStudy(chart,caseInfo){
 validateNatalScope(caseInfo);
 const reference=structuredClone(MODERN_STUDY),methodCase=caseInfo.methodCase||'';
 const base={version:reference.version,reference,methodCase,status:'待明确分类范围',roles:[],relations:[],conditions:[],timing:null,states:analyzeQimenStates(chart),patterns:analyzeQimenPatterns(chart),prediction:false};
 base.adverse=analyzeAdversePatterns(chart,base.patterns);
 if(!methodCase)return {...base,scope:'先选择具体事项类型，再显示对应取用；不从问题关键词猜选断法。'};
 const protocol=MODERN_CASES.find(x=>x.id===methodCase&&x.category===caseInfo.category);
 if(!protocol)throw new Error('事项类别与取用范围不匹配，请重新选择。');
 const roles=resolveModernRoles(chart,methodCase,caseInfo),byId=id=>roles.find(r=>r.id===id),rel=(a,b)=>compare(byId(a),byId(b));
 base.states.identities=analyzeRoleIdentities(chart,roles);
 const pairs=methodCase==='debt-collection'?[['collector','creditor'],['collector','debtor'],['debtor','creditor']]:methodCase==='civil-job-self'?[['work','self'],...(roles.some(r=>r.id==='natal')?[['work','natal']]:[])]:[['partner','self'],['profit','self'],['profit','partner']];
 const relations=pairs.map(([a,b])=>rel(a,b));
 if(methodCase==='civil-job-self')for(const r of relations)r.opposition=analyzeJobPalaceOpposition(byId(r.from),byId(r.to));
 const conditions=[];
 if(methodCase==='debt-collection'){
  const is=(a,b,kind)=>rel(a,b).kind===kind;
  const add=(id,label,met,meaning)=>conditions.push({id,label,met,meaning,sourceId:'SQ-DEBT',printedPage:204});
  add('DEBT-RECOVER','讨债方宫生债权方宫，同时克欠债方宫',is('collector','creditor','generates')&&is('collector','debtor','controls'),'原书将此列为可追回的组合；尚不能独立确定到账金额与日期。');
  add('DEBT-BLOCKED','讨债方宫生欠债方宫，同时克债权方宫',is('collector','debtor','generates')&&is('collector','creditor','controls'),'原书将此列为追讨不利的组合；不据此确认任何人的真实动机。');
  add('DEBT-BOTH-GENERATE','讨债方宫与欠债方宫都生债权方宫',is('collector','creditor','generates')&&is('debtor','creditor','generates'),'原书将此联系到本息回收；本报告仍须核对旺衰、其他条件及现实全额标准。');
  add('DEBT-BOTH-CONTROL','讨债方宫与欠债方宫都克债权方宫',is('collector','creditor','controls')&&is('debtor','creditor','controls'),'原书将此列为回收受阻的组合；不以单项关系直接给事件结论。');
 }
 const study={...base,status:'分类条件与应期分支可核对；未形成预测',scope:protocol.scope,protocol:structuredClone(protocol),roles,relations,conditions,
  timing:analyzeQimenTiming(chart,roles,caseInfo.deadline,methodCase),
  missing:reference.openItems,conflicts:reference.compatibility,boundary:reference.boundary};
 return {...study,roleContext:buildRoleContext(chart,study),reading:buildCaseReading(chart,study)};
}
