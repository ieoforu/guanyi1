import {assessPartnerCompound} from './qimenCompound.js';
import {assessJobCompound} from './qimenJobCompound.js';
import {buildJobSynthesis} from './qimenJobSynthesis.js';
import {buildDebtIntegration,debtQuestionScope} from './qimenDebtIntegration.js';
import {buildPartnerSynthesis,partnerQuestionScope} from './qimenPartnerSynthesis.js';
import {analysePartnerQuestion,analysePartnerCriterion} from './qimenPartnerQuestion.js';
import {analyseJobTargetScope} from './qimenJobTargetScope.js';
import {analyseDebtTargetScope} from './qimenDebtTargetScope.js';
import {isPartialRecoveryOnly,debtAmountCheckTexts,debtUnsupportedTarget,unestablishedDebtPattern} from './qimenDebtLanguage.js';
const source=(id,page)=>({id,sourceId:'SQ-2011',printedPage:page,pdfPage:page+18});

export function buildCaseReading(chart,study){
 const items=[],checks=[],unresolved=[],compounds=[];
 const role=id=>study.roles.find(x=>x.id===id),relation=(a,b)=>study.relations.find(x=>x.from===a&&x.to===b);
 const add=(id,polarity,topics,title,meaning,facts,ref)=>items.push({id,polarity,topics,title,meaning,facts,source:ref});
 if(study.methodCase==='debt-collection'){
  for(const c of study.conditions.filter(x=>x.met)){
   const facts=['DEBT-BOTH-GENERATE','DEBT-BOTH-CONTROL'].includes(c.id)?[relation('collector','creditor').text,relation('debtor','creditor').text]:[relation('collector','creditor').text,relation('collector','debtor').text];
   add(c.id,['DEBT-RECOVER','DEBT-BOTH-GENERATE'].includes(c.id)?'support':'constraint',['result',...(['DEBT-BOTH-GENERATE','DEBT-BOTH-CONTROL'].includes(c.id)?['amount']:[])],c.label,c.meaning,facts,source('SQ-DEBT',204));
  }
  const debtor=role('debtor'),p=study.states.palaces.find(p=>p.number===debtor.palace),star=[p.star,p.companion].find(x=>x?.name===debtor.symbol);
  if(!star)throw new Error('天乙星身份与状态不能对应，停止本项解释。');
  const strong=['旺','相'].includes(star.monthState),weak=['休','囚'].includes(star.monthState);
  for(const c of [
   {id:'DEBT-STRONG-CONTROL',met:strong&&relation('collector','debtor').kind==='controlled-by',label:'天乙九星月令旺相，且其宫克讨债方宫',topics:['result'],meaning:'原书将这一组合列为追讨受阻。这里不据盘面认定对方的真实动机或实际资金。'},
   {id:'DEBT-WEAK-GENERATE',met:weak&&relation('collector','debtor').kind==='generated-by',label:'天乙九星月令休囚，且其宫生讨债方宫',topics:['amount'],meaning:'原书在这一组合下对全额偿还作出限制；不能把“有回收组合”直接扩大为全部本息到账。'}
  ]){
   const facts=[`${debtor.symbol}九星月令${star.monthState}`,relation('collector','debtor').text];checks.push({id:c.id,label:c.label,met:c.met,facts,source:source('SQ-DEBT',204)});
   if(c.met)add(c.id,'constraint',c.topics,c.label,c.meaning,facts,source('SQ-DEBT',204));
  }
  if(star.monthState==='废')unresolved.push('天乙当前九星月令为废；本条明确列休囚，不把废静默归入这条限制式。');
  const capital=Object.values(chart.cells).find(c=>c.number!==5&&(c.heaven==='戊'||c.heavenExtra==='戊'));
  const inner=chart.dun==='阳'?[1,8,3,4]:[9,2,7,6];
  if(capital?.door==='开'&&inner.includes(capital.number))add('DEBT-FAST','speed',['time'],'甲子戊会开门，落内盘','这是本节的局部快象；不与全盘伏吟等信息计票，也不换算成天数。',[`${capital.name}宫：天盘${capital.heaven==='戊'?'戊':'寄干戊'}、开门、内盘`],source('SQ-DEBT',204));
  unresolved.push('完整凶格及相反条件的适用前提与优先级尚未核齐，到账、全额与日期仍须分别判断。');
 }
 if(study.methodCase==='civil-job-self'){
  const table={generates:['support','开门宫生本人宫','原书将此作为支持求职的关系之一，但还要求本人或年命旺相并得吉门、吉格、吉神；不能只据宫位相生判录用。'],
   'controlled-by':['support','本人宫克开门宫','原书将此联系到经努力求得工作的路径；不把它直接等同于本次面试通过或已取得书面通知。'],
   controls:['constraint','开门宫克本人宫','原书的不利判断另有自身不得天时地利等前提；本项只保留相克关系，不单凭它断定落选。']};
  const ids=['self',...(role('natal')?['natal']:[])];
  const sharedNatal=role('natal')&&['realStem','positionStem','palace'].every(key=>role('self')[key]===role('natal')[key]);
  for(const id of ids){const r=relation('work',id);if(table[r.kind]&&!(id==='natal'&&sharedNatal)){const [polarity,title,meaning]=table[r.kind];add(id==='self'?'JOB-RELATION':'JOB-NATAL-RELATION',polarity,['result'],(id==='natal'?'年命路径：':'')+title,meaning,[r.text],source('SQ-JOB',190));}const compound=assessJobCompound(chart,study,id);compounds.push(compound);checks.push(compound);}
  if(sharedNatal){const c=compounds.find(c=>c.id==='JOB-NATAL-SUPPORT');c.sharedWith='JOB-DAY-SUPPORT';c.sharedNote='年命与日干同干同宫，六项位置条件共用；细节见日干路径，不作为第二份独立支持。';}
  unresolved.push('十二状态分组及落宫、月令同向的有限采用已登记；跨组、相反方向、真实甲和寄干的合成仍待核，单项对应也不能直接确认自身现实条件或录用结果。',role('natal')?'日干与年命观察同一求职者；两条路径差异不按数量计票，也不任选有利的一条当成结果。':'本次未提供出生年干支，年命路径未启用；不能因日干路径未齐而判定求职失败。','本人文职求职总则不能直接替代面试、书面通知、背调和实际入职各环节的独立判断。');
 }
 if(study.methodCase==='joint-business'){
  const r=relation('partner','self');
  const rows={
   'generated-by':['distribution','我方宫生合伙方宫','本节将此解释为利益关系较偏向合伙方；不据此确认其动机、签约或履约。'],
   controls:['constraint','合伙方宫克我方宫','本节将此列为对我方不利的关系；不能据一项关系直接判签约不成。'],
   'controlled-by':['distribution','我方宫克合伙方宫','本节将此列为对合伙方不利的关系；不改写成我方必然获利。'],
   'same-element':['distribution','双方宫位五行比和','本节以比和论双方关系较平；实际分配是否公平仍须核对协议。'],
   'same-palace':['distribution','双方取用同宫','两方身份保留，宫位五行比和；不将同宫当作同一个人，也不直接推出合作已达成。']
  };
  if(rows[r.kind]){const [polarity,title,meaning]=rows[r.kind];add('PARTNER-RELATION',polarity,['benefit'],title,meaning,[r.text],source('SQ-PARTNER',203));}
  if(r.kind==='generates'){
   const compound=assessPartnerCompound(study);compounds.push(compound);checks.push(compound);
   add('PARTNER-GENERATES',compound.met===true?'support':'context',['benefit'],'合伙方宫生我方宫',compound.met===true?'本局在已登记范围内同时对应时干主体吉格和相生关系，符合本节有利条件的组成；其他制约与具体事项环节仍须综合，不是已验证的利益结果。':'原书的有利条件还要求时干乘奇门吉格；单独的相生关系不是完整判式。',compound.facts,source('SQ-PARTNER',203));
  }
  const profit=relation('profit','self');
  if(['generates','controls'].includes(profit.kind))add('PROFIT-RELATION',profit.kind==='generates'?'support':'constraint',['benefit'],'生门宫与我方宫的关系',profit.kind==='generates'?'本节将生门宫生我方宫列为收益支持关系；不据此给出净利润、回款金额或保证。':'本节将生门宫克我方宫列为收益制约关系；不把它自动解释为合同不能签署。',[profit.text],source('SQ-PARTNER',203));
  unresolved.push('双方利害、生门收益与签约、履约、验收、到账是不同结论；各环节不能相互替代。',compounds.some(c=>c.met===true)?'本条已登记吉格组成对应；它与同宫制约、门星旺衰的综合优先级仍待核齐。':'时干所乘吉格、寄干身份与完整相反格局的综合采用条件仍待核齐。');
 }
 if(study.adverse)for(const r of study.roles){
  if(compounds.some(c=>c.roleId===r.id&&c.sharedWith))continue;
  const p=study.adverse.palaces.find(p=>p.number===r.palace);
  const groups=p.groups.filter(g=>!r.positionStem||g.heaven.stem===r.positionStem);
  if(groups.length)add(`ROLE-ADVERSE-${r.id}`,'context',['result','benefit'],`${r.label}相关宫位的传统制约格`,
   '这些是该取用宫位的传统格局条件，须与教材支持条件及例外同时检查；不按格名数量计票，也不由此确认事件失败。',
   groups.flatMap(g=>[`${p.name}宫：${g.names.join(' / ')}，${g.facts.join('；')}`,...g.exceptions]),source('SQ-ADVERSE',groups[0].sourceRefs[0].printedPages[0]));
 }
 return {version:'GY-QM-CASE-READING-0.12',items,checks,unresolved,compounds,
  ...(study.methodCase==='joint-business'?{partner:buildPartnerSynthesis(study,compounds)}:{}),
  ...(study.methodCase==='debt-collection'?{debt:buildDebtIntegration(study,items,checks)}:{}),
  ...(study.methodCase==='civil-job-self'?{synthesis:buildJobSynthesis(study,compounds)}:{}),
  boundary:'本栏把已核教材条件与本局事实对应，不计吉凶票数，不确认人物真实动机，也不将局部条件当作已验证的事件预测。'};
}

export function explainQimenQuestion(question,aspects,study,basisOnly=false,successCriterion='',knownSituation=''){
 if(!study.reading)return null;
 const isTime=aspects.includes('时间'),isAmount=(aspects.includes('数量或完整程度')&&!(study.methodCase==='debt-collection'&&isPartialRecoveryOnly(question)))||(study.methodCase==='debt-collection'&&aspects.includes('事项结果')&&/全额|全部|全款|本息/.test(successCriterion)),isResult=aspects.includes('事项结果');
 const topics=new Set([...(isTime?['time']:[]),...(isAmount?['amount','result']:[]),...(isResult?['result','benefit']:[])]);
 const scope=[],questionScope=study.methodCase==='joint-business'?analysePartnerQuestion(question):null;
 const partnerCriterionIssue=study.methodCase==='joint-business'?analysePartnerCriterion(question,successCriterion):null;
 const jobTargetScope=study.methodCase==='civil-job-self'?analyseJobTargetScope(question,successCriterion):null;
 const debtTargetScope=study.methodCase==='debt-collection'?analyseDebtTargetScope(question,successCriterion):null;
 let debtTargetIssue=null;
 if(study.methodCase==='debt-collection'){
  if(unestablishedDebtPattern.test(knownSituation+' '+question))scope.push('原题或背景涉及尚未出借、计划出借或未放款；本题尚未确认属于已经形成的借贷债务，不把追讨条文作为本题回收依据。');
  const check=debtAmountCheckTexts(question,successCriterion),qKind=debtUnsupportedTarget(check.question),sKind=debtUnsupportedTarget(check.success);
  if(qKind||sKind){
   debtTargetIssue={source:qKind?'question':'success-criterion',kind:qKind||sKind};
   scope.push(debtTargetIssue.kind==='component'?'本题或成功标准单独涉及本金、利息；总体借贷回收及全额条文不能替代分项偿还的独立判断。':'本题或成功标准涉及金额、比例或数量；当前没有可核定的数额计算方法，不能用是否全额回收代答。');
  }
 }
 if(study.methodCase==='debt-collection'&&/货款|服务费|工程款|采购款|尾款|付款审批|验收/.test(question))scope.push('本题出现货款、服务或履约环节用语，须核对是否属于已选“借贷债务的追讨”；本版不据这些词自动换取另一套用神。');
 if(study.methodCase==='debt-collection'&&/为什么|为何|怎么办|怎么|如何|怎样|策略|方法|该不该|要不要/.test(question))scope.push('本题询问成因、行动策略或选择；已核回收条文不是该类问题的独立完整判式，不能将回收有利或受阻作为原因或方案代答。');
 if(questionScope)scope.push(...questionScope.issues.map(i=>i.detail));
 if(partnerCriterionIssue)scope.push(...partnerCriterionIssue.details.map(d=>'本题成功标准：'+d));
 if(jobTargetScope)scope.push(...jobTargetScope.issues.map(i=>(i.source==='success-criterion'?'本题成功标准：':'')+i.detail));
 if(debtTargetScope)scope.push(...debtTargetScope.issues.map(i=>(i.source==='success-criterion'?'本题成功标准：':'')+i.detail));
 if(study.methodCase==='civil-job-self'&&/面试|书面|通知|背调|入职/.test(question))scope.push('文职求职总则提供部分求职条件；本题的面试、书面通知、背调或入职环节仍须分别核定。');
 const partner=study.reading.partner&&!scope.length&&(isResult||isAmount)?partnerQuestionScope(study.reading.partner,question):null;
 const evidence=scope.length&&['debt-collection','joint-business','civil-job-self'].includes(study.methodCase)?[]:study.reading.items.filter(x=>x.topics.some(t=>topics.has(t))).filter(e=>!partner||partner.focus==='both'||(partner.focus==='profit'?e.id==='PROFIT-RELATION'||['ROLE-ADVERSE-self','ROLE-ADVERSE-profit'].includes(e.id):!['PROFIT-RELATION','ROLE-ADVERSE-profit'].includes(e.id)));
 const timing=isTime&&study.timing?.version?{summary:study.timing.conditionalSummary,gates:structuredClone(study.timing.gates),...(!scope.length&&study.timing.methodScope?{methodScope:structuredClone(study.timing.methodScope)}:{}),...(!scope.length&&study.timing.scale?{scale:structuredClone(study.timing.scale)}:{}),...(!scope.length&&study.timing.roleVoid?{roleVoid:structuredClone(study.timing.roleVoid)}:{}),...(!scope.length&&study.timing.instrumentTiming?{instrumentTiming:structuredClone(study.timing.instrumentTiming)}:{}),...(!scope.length&&study.timing.starDoorTiming?{starDoorTiming:structuredClone(study.timing.starDoorTiming)}:{}),selectedMethod:null,computedDate:null}:null;
 if(timing&&scope.length){timing.scopeWarning=scope.join('；');timing.gates.push({id:'TIMING-QUESTION-SCOPE',status:'本题环节待核',reason:timing.scopeWarning+' 未将分类角色的快慢方向当作本题已适用的单位依据。'});}
 const missing=[...scope,...study.reading.unresolved,...(isTime?study.timing.gates.map(x=>x.reason):[])];
 const summary=basisOnly?'目前不能给出已核定的具体时间。下列应期分支只说明本局触发哪些条件，尚未作为本题应期采用。':isTime&&!isAmount&&!isResult?'目前不能核定这件事的具体日期。下列取支条件尚未与本题的应期单位、取法及事项前提合成，不能直接配成该事项的日期。':scope.length?'先核对本题对象、目标与所问环节是否适用；不将其他事项的已核条件拼成当前问题的答案。':evidence.length?'本局能对应到下列教材条件；完整适用前提与相反信息尚未核齐，当前不作事件结果判定。':'本题尚无足够的已核分类条件可以组成结论；未匹配到条目不表示有利或不利。';
 const compounds=study.reading.compounds.filter(c=>['JOB-DAY-SUPPORT','JOB-NATAL-SUPPORT'].includes(c.id)?isResult&&!scope.length:topics.has('benefit')&&!scope.length&&partner?.focus!=='profit');
 return {version:'GY-QM-QUESTION-READING-0.24',scopeIssues:[...scope],...(debtTargetScope?{debtTargetScope}:{}),...(jobTargetScope?{jobTargetScope}:{}),...(debtTargetIssue?{debtTargetIssue}:{}),...(questionScope?{questionScope}:{}),...(partnerCriterionIssue?{partnerCriterionIssue}:{}),summary,evidence:structuredClone(evidence),compounds:structuredClone(compounds),
  ...(partner?{partner}:{}),
  ...(study.reading.debt&&!scope.length&&(isResult||isAmount)?{debt:debtQuestionScope(study.reading.debt,{amount:isAmount})}:{}),
  ...(study.reading.synthesis&&isResult&&!scope.length?{synthesis:structuredClone(study.reading.synthesis)}:{}),
  missing:[...new Set(missing)],timing,prediction:false};
}

