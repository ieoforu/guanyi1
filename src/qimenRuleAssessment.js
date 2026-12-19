import {hasOppositeOutcomeGoal} from './qimenGoalDirection.js';
import {hasTemporalScope} from './qimenTemporalScope.js';
import {hasKnownJobResult} from './qimenKnownJobResult.js';
import {analyseJobTargetScope} from './qimenJobTargetScope.js';
import {jobLocationScope} from './qimenJobLocationScope.js';
import {analyseDebtTargetScope} from './qimenDebtTargetScope.js';
import {debtLocationScope} from './qimenDebtLocationScope.js';
import {debtSubjectPattern,debtRecoveryPattern,unestablishedDebtPattern,knownDebtRecoveryPattern,debtAmountCheckTexts,hasMinimumPartialRecovery,debtUnsupportedQuantityPattern} from './qimenDebtLanguage.js';
// A finite, explicitly unvalidated rule prediction, separate from actual
// outcomes. Never infer a negative forecast from an incomplete conjunction.
import {assessPartnerScope} from './qimenPartnerAssessment.js';
const stage=/面试|书面|通知|背调|入职|签约|合同|offer|薪资|工资|年薪|月薪|涨薪|晋升|调动|转正|续约|武职|代问/i;
const timed={test:hasTemporalScope};
export function hasExplicitJobAcquisitionQuestion(question){
 const existing=/工作|岗位|职位|求职|应聘/.test(question)&&/得到|取得|获得|拿到|求得|录用|成功|能成|顺利/.test(question);
 // A named employer accepting the asker is an explicit acquisition target;
 // keep probability, other people's outcomes and background-only clauses out.
 const clauses=question.split(/[，,；;。\n]/).map(s=>s.trim());
 const selfHire=clauses.some(s=>/^(?:这家|该|这间)?(?:公司|单位|企业)(?:会不会|会否|能否|是否会|是否|会|能)录用我[吗么？?]*$/.test(s));
 return existing||selfHire;
}
export function assessQimenRule(args){
 const result=assessCore(args);
 if(['civil-job-self','debt-collection'].includes(args.study.methodCase)&&(hasTemporalScope(args.question)||hasTemporalScope(args.caseInfo.success||'')))result.gates.push({id:'TIME-BOUND-TARGET',reason:'原题或本题成功标准含时间要求；总体结果倾向不能代答这个时间目标，且用户截止日期不是算出的应期。'});
 if(hasOppositeOutcomeGoal(args.question,args.study.methodCase,{question:true})||hasOppositeOutcomeGoal(args.caseInfo.success,args.study.methodCase)){
  result.gates.push({id:'OPPOSITE-OUTCOME-GOAL',reason:'原题或成功标准涉及不取得、不录用或不回收等相反目标，不能把正向目标的判断直接换作它的答案，也不自动反转结论。'});result.issued=false;result.forecast=null;
 }
 return result;
}
function assessCore({question,aspects,study,reasoning,caseInfo,basisOnly=false}){
 if(study.methodCase==='joint-business')return assessPartnerScope({question,aspects,reasoning,caseInfo,basisOnly});
 if(study.methodCase==='debt-collection')return assessDebtRule({question,aspects,study,reasoning,caseInfo,basisOnly});
 if(study.methodCase!=='civil-job-self')return {version:'GY-QM-RULE-ASSESSMENT-0.6',issued:false,forecast:null,gates:[{id:'METHOD-NOT-REGISTERED',reason:'本事项尚未登记可发出的事件倾向路径，不拼接其他分类断法。'}],boundary:'未建立或未选定的事项不套入求职、借贷或合伙的其他判式；当前不生成事件倾向或日期。'};
 const gates=[];
 const jobTargetScope=reasoning?.jobTargetScope||analyseJobTargetScope(question,caseInfo.success||'');
 gates.push(...jobTargetScope.issues.map(i=>({id:i.id,reason:i.detail})));
 if(/(?:工作|岗位|职位).{0,6}(?:以外|之外)|(?:其他|另一|别的).{0,4}(?:工作|岗位|职位)/.test(caseInfo.success||''))gates.push({id:'JOB-TARGET-MISMATCH',reason:'成功标准指向所问岗位之外的机会，不能用当前岗位的判断代答另一份工作。'});
 if(basisOnly||!aspects.includes('事项结果')||aspects.some(x=>['时间','数量或完整程度'].includes(x))||timed.test(question)||timed.test(caseInfo.success||''))gates.push({id:'RESULT-ONLY',reason:'本条只判断取得所问工作的总体结果，不预测何时发生、期限内达成、金额或完整程度。'});
 if(reasoning?.scopeIssues?.length||stage.test(question)||stage.test(caseInfo.success||''))gates.push({id:'EVENT-SCOPE',reason:'本题的求职对象、目标或所问环节超出当前本人文职求职方法的范围；须先核定适用方法，不能套用总体求职判断。'});
 if(!hasExplicitJobAcquisitionQuestion(question)||!/工作|岗位|职位/.test(caseInfo.success||'')||!/得到|取得|获得|拿到|求得|录用/.test(caseInfo.success||''))gates.push({id:'EVENT-DEFINITION',reason:'问题和成功标准须明确对应取得所问文职工作，不能将相近话题或模糊成功标准自动改写为录用结果。'});
 if([caseInfo.situation||'',question].some(hasKnownJobResult))gates.push({id:'KNOWN-RESULT',reason:'原题或背景可能已包含本题结果，不将已知结果包装为事前预测。'});
 const s=reasoning?.synthesis,i=s?.integration,active=(s?.paths||[]).filter(p=>!p.sharedWith);
 if(!i||i.status!=='support-path-complete'||!active.length||active.some(p=>p.routes.find(r=>r.id==='smooth')?.met!==true))gates.push({id:'SUPPORT-INCOMPLETE',reason:'完整支持路径尚未齐，或不同观察路径不一致，不能仅选一项有利关系给出倾向。'});
 if(i&&(i.hasConstraints??(i.conditions.length||i.locationCautions.length||i.globalConditions.length)))gates.push({id:'CONSTRAINTS-PRESENT',reason:'仍有已登记制约或例外需要合成，不用支持条件直接覆盖。'});
 const locationScope=jobLocationScope(study);
 if(locationScope.hasPending)gates.push({id:'RELEVANT-LOCATION-PENDING',reason:'相关角色的旬空或门迫信息仍须合成，或缺少该项核对；不将完整支持条文直接升级成事件倾向。这是本项目发出试验倾向的限定，不将其反推为失败。'});
 const issued=gates.length===0;
 return {version:'GY-QM-RULE-ASSESSMENT-0.8',issued,gates,locationScope,
  forecast:issued?{kind:'traditional-rule-prediction',methodCase:'civil-job-self',outcome:'达成',direction:'倾向能取得所问的这份文职工作',validation:'尚未验证',confidence:null,
   registeredAsPrediction:caseInfo.purpose==='前瞻观察',purpose:caseInfo.purpose||'未标注用途',
   ruleId:'SQ-JOB-SMOOTH-ASSESSMENT',sourceRefs:[{id:'SQ-JOB',sourceId:'SQ-2011',printedPages:[190],pdfPages:[208]},{id:'SQ-STATE-PRIORITY',sourceId:'SQ-2011',printedPages:[146],pdfPages:[164]},{id:'KW-LIFE-GROUPS',sourceId:'KW-2004',printedPages:[48,49],pdfPages:[82,83]},{id:'SQ-ROLE-VOID-TIMING',sourceId:'SQ-2011',printedPages:[147,148,192],pdfPages:[165,166,210]},{id:'SQ-PATTERN-LIMITS',sourceId:'SQ-2011',printedPages:[130],pdfPages:[148]}],
   supportPaths:active.map(p=>({roleId:p.roleId,parts:structuredClone(p.routes.find(r=>r.id==='smooth').parts)})),
   assumptions:['固定采用本版已登记体系、身份与旺相形式化门槛，并通过相关角色旬空、门迫的项目限定；这些不是作者逐字给出的完整预测算式，未实现或未核定条件可能改变判断。','未发现本栏已登记制约不表示所有制约都不存在。','只给总体结果倾向，未给出发生日期；用户截止日期只作为回访窗口。'],
   timing:{status:'未判断',from:null,to:null},actualOutcome:null}:null,
  boundary:'本栏在已实现规则内给出可核对、待验证的传统判断，不能作为高准确率或现实事件已发生的证明。未通过条件不自动改判失败，测试和研习记录不计为真实前瞻验证。'};
}

function assessDebtRule({question,aspects,study,reasoning,caseInfo,basisOnly}){
 const gates=[],success=caseInfo.success||'',subject=debtSubjectPattern,recovery=debtRecoveryPattern;
 const debtTargetScope=reasoning?.debtTargetScope||analyseDebtTargetScope(question,success);
 gates.push(...debtTargetScope.issues.map(i=>({id:i.id,reason:i.detail})));
 const full=/全额|全部|全款|本息/;
 const partial=/(?:至少|任意|任何).{0,8}(?:部分|回收|到账)|(?:有|出现).{0,8}实际(?:回收|到账)|(?:有一部分|有部分).{0,8}(?:回收|收回|到账)/;
 const qFull=full.test(question),sFull=full.test(success),qPartial=hasMinimumPartialRecovery(question),sPartial=partial.test(success),fullTarget=sFull;
 const amountCheck=debtAmountCheckTexts(question,success);
 if(basisOnly||!aspects.includes('事项结果')||aspects.includes('时间')||aspects.includes('数量或完整程度')&&!qPartial&&!qFull||timed.test(question)||timed.test(success)||debtUnsupportedQuantityPattern.test(amountCheck.question+' '+amountCheck.success))gates.push({id:'RESULT-ONLY',reason:'本条只判断已形成借贷债务的实际回收或全额回收，不计算具体金额、单独本金或利息、比例、时间或期限内到账。'});
 if(qFull&&sPartial||qPartial&&sFull||sFull&&sPartial)gates.push({id:'SUCCESS-TARGET-MISMATCH',reason:'原题与成功标准的部分、全额目标不一致，或标准同时混有两个目标。请在逐题成功标准中分别界定，不替用户改写成功含义。'});
 if(/不要求|不用|无需|不必|不需要|不算|不计|不包括|不包含|并非|不是|未收回|未追回|没有收回|没有追回|不收回|不追回/.test(success))gates.push({id:'SUCCESS-DEFINITION-NEGATED',reason:'成功标准含否定或排除表达，本版尚不能可靠将其转换为实际回收目标，请改为明确的正向达成条件。'});
 if(reasoning?.scopeIssues?.length||/货款|工程款|服务费|采购款|尾款|审批|验收|承诺|意愿|愿意|能力|诉讼|起诉|法院|官司|和解|调解|担保|借到|贷款审批|为什么|为何|怎么办|怎么|如何|怎样|策略|方法|该不该|要不要/.test(question+' '+success))gates.push({id:'EVENT-SCOPE',reason:'问题或成功标准涉及其他业务、金额比例或分项、主观意愿、能力、法律、成因或行动策略，不能以借贷追讨总体回收条文代答。'});
 if(/收不回|追不回|讨不回|不归还|不偿还|无法收回|无法追回|追回不了/.test(question))gates.push({id:'EVENT-DIRECTION',reason:'本条按成功标准核对实际回收；原问为相反方向，尚未将其自动转换为另一命题的预测。'});
 if(!subject.test(question)||!recovery.test(question)||!subject.test(success)||!recovery.test(success)||(!sPartial&&!sFull))gates.push({id:'EVENT-DEFINITION',reason:'问题须明确是这笔借贷债务的实际追讨；成功标准须明确至少出现部分实际回收或全部借款实际收回，不将含糊的“收回”自动当作全额到账。'});
 if(unestablishedDebtPattern.test((caseInfo.situation||'')+' '+question))gates.push({id:'DEBT-NOT-ESTABLISHED',reason:'原题或背景表明借贷债务可能尚未形成，不能把追讨已存在债务的条文移作放贷决策。'});
 if([caseInfo.situation||'',question].some(text=>knownDebtRecoveryPattern.test(text)))gates.push({id:'KNOWN-RESULT',reason:'问题或背景可能已经含有回收结果，须另核尚未发生的明确目标，不能将已发生回收登记为事前预测。'});
 const d=reasoning?.debt;
 const branch=fullTarget?d?.amount:d?.recovery;
 const positive=(branch?.support||[]).filter(e=>(fullTarget?['DEBT-BOTH-GENERATE']:['DEBT-RECOVER','DEBT-BOTH-GENERATE']).includes(e.id));
 const negative=(branch?.constraints||[]).filter(e=>(fullTarget?['DEBT-BOTH-CONTROL','DEBT-WEAK-GENERATE']:['DEBT-BLOCKED','DEBT-BOTH-CONTROL','DEBT-STRONG-CONTROL']).includes(e.id));
 if(!d||(!positive.length&&!negative.length))gates.push({id:'DEBT-PATH-INCOMPLETE',reason:fullTarget?'未对应已登记的完整全额支持或全额限制组合，不将一般回收条文直接当作全额判断。':'未对应已登记的完整回收或追讨受阻组合，不能从单个关系或全额限制反推实际回收结果。'});
 if(positive.length&&(negative.length||fullTarget&&d?.recovery.constraints.length))gates.push({id:'OPPOSING-CONDITIONS',reason:'所问目标的支持与相反制约并存，采用优先级尚未核定，不计票、不任选其中一条给出倾向。'});
 if(d&&((d.adverseScope?.hasUnresolved??d.roleConstraints.length)||d.globalConditions.length))gates.push({id:'CONSTRAINTS-PRESENT',reason:'相关角色干叠制约或全盘条件仍须合成，当前不以局部回收条文覆盖，也不把多个制约相加后直接判失败。'});
 const voids=study.timing?.roleVoid?.groups,locations=study.patterns?.palaces;
 const roleLocations=study.roles.map(r=>locations?.find(p=>p.number===r.palace));
 if(!voids||!locations||voids.some(g=>g.voidBranches.length)||roleLocations.some(p=>!p||p.pressure||p.stemConditions.some(h=>h.instrumentPunishment||h.modernQiTomb||h.qiPalaceControl||h.qiEarthControls.length)))gates.push({id:'RELEVANT-LOCATION-PENDING',reason:'相关角色旬空、门迫或已登记干位忌项仍须合成，或缺少该项核对；不跳过这些条件给出回收倾向。'});
 const issued=gates.length===0,clauses=positive.length?positive:negative,positiveDirection=positive.length>0;
 const vigorDependent=clauses.some(c=>['DEBT-STRONG-CONTROL','DEBT-WEAK-GENERATE'].includes(c.id));
 return {version:'GY-QM-RULE-ASSESSMENT-0.7',issued,gates,locationScope:debtLocationScope(study),forecast:issued?{kind:'traditional-rule-prediction',methodCase:'debt-collection',outcome:positiveDirection?'达成':'不达成',
  target:fullTarget?'full-recovery':'any-recovery',direction:fullTarget?(positiveDirection?'倾向能全额收回这笔借款':'倾向难以全额收回这笔借款；不等于完全收不回来'):(positiveDirection?'倾向能出现实际回收，不判断能否全额到账':'倾向难以追回这笔借款，不据此认定对方动机或资金'),eventDefinition:fullTarget?'已形成借贷债务的追讨中，按本题保存的全额标准实际收回全部借款；仅部分收回不算本题达成，不预测具体数额或日期':'已形成借贷债务的追讨中，至少出现部分实际回收；不含金额、比例或日期',
  validation:'尚未验证',confidence:null,registeredAsPrediction:caseInfo.purpose==='前瞻观察',purpose:caseInfo.purpose||'未标注用途',ruleId:fullTarget?'SQ-DEBT-FULL-ASSESSMENT':'SQ-DEBT-RESULT-ASSESSMENT',
  sourceRefs:[{id:fullTarget?'SQ-DEBT-FULL-ASSESSMENT':'SQ-DEBT-RESULT-ASSESSMENT',sourceId:'SQ-2011',printedPages:[129,130,147,148,204],pdfPages:[147,148,165,166,222]},{id:'SQ-DEBT',sourceId:'SQ-2011',printedPages:[204],pdfPages:[222]},{id:'SQ-PATTERN-LIMITS',sourceId:'SQ-2011',printedPages:[129,130],pdfPages:[147,148]},{id:'SQ-TIMING',sourceId:'SQ-2011',printedPages:[147,148],pdfPages:[165,166]}],ruleClauses:structuredClone(clauses),
  assumptions:['已形成借贷债务是输入前提，不由盘面认定；输入和实际债务情况须另行核实。','只采用已核借贷追讨组合，并通过本项目对其他制约、旬空和干位条件的试验输出门槛；这些不是作者逐字给出的完整预测算式。','同宫角色保留各自身份，共用位置事实不构成多份独立支持；没有已登记制约不表示所有制约均不存在。',fullTarget?'只对全额是否达成给出倾向；全额限制不等于完全收不回，也不能计算具体能收回多少钱。':'只判断是否至少出现部分实际回收，不推断全额；全额限制不能代替基本回收失败。','不推断具体金额、发生日期、真实偿还能力、主观意愿或法律后果。'],
  basisDependencies:vigorDependent&&d?.vigorBasis?[structuredClone(d.vigorBasis)]:[],
  ...(vigorDependent?{interpretationNote:'本条依赖天乙强弱的解释选择：本版结合通则采用九星专用月令状态；追款专条没有逐字重列采用表。换用其他状态口径可能使本条依据不成立，尚需独立核验。'}:{}),
  timing:{status:'未判断',from:null,to:null},actualOutcome:null}:null,
  boundary:'本栏是有限规则的待验证试验倾向，不是实际到账事实或高准确率证明。未通过条件不自动改判失败，金额限制不代替回收成败，测试和研习记录不计为真实前瞻验证。'};
}
