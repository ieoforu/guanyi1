// Customer-facing explanations of saved rules, never a second prediction engine.
import {jobMissingPlain} from './qimenJobMissingPlain.js';
import {debtMissingPlain} from './qimenDebtMissingPlain.js';
import {isPartialRecoveryOnly} from './qimenDebtLanguage.js';
import {debtPlainEvidence} from './qimenDebtPlainEvidence.js';
import {jobPlainReview} from './qimenJobPlainReview.js';
const evidenceText={
 'DEBT-RECOVER':['有回收的传统线索','当前条件中有支持追讨的线索，但还不足以确认对方会实际付款。'],
 'DEBT-BOTH-GENERATE':['回收与全额需要分开看','当前条件中有支持回收的线索；本金、利息是否都能到账，仍不能确认。'],
 'DEBT-BLOCKED':['存在追讨受阻的线索','这套传统方法中出现了追讨不顺的条件，不能据此确认对方的真实想法或偿还能力。'],
 'DEBT-BOTH-CONTROL':['存在追讨受阻的线索','相关条件提示需要谨慎看待追讨过程，但不能仅据这些符号断定钱一定收不回来。'],
 'DEBT-STRONG-CONTROL':['需要同时考虑回收的阻力','已核条件中也有不支持顺利追讨的线索，不能只挑有利的一项作结论。'],
 'DEBT-WEAK-GENERATE':['不能直接判断全额到账','这项传统条件对全额偿还有所限制；即使其他条件支持回收，也不能直接解释成全款到账。'],
 'PARTNER-GENERATES':['双方利益有支持线索','这套方法中有偏向有利于你方的条件，但尚不足以确认真实收益。'],
 'PARTNER-RELATION':['需要区分双方各自的利益','当前方法关注的是双方利益关系，不能把它直接解释成能签约、能完成交付或一定赚钱。'],
 'PROFIT-RELATION':['收益需要单独判断','收益方面另有一组传统条件；它不能代替对实际收入、成本与到账的核对。'],
};
export function buildPlainQimenAnswer({question,aspects,study,reasoning,basisOnly,deadline,assessment=null}){
 // The saved per-question branch also incorporates its success criterion.
 // Do not reclassify that target using only the wording of the question.
 const time=aspects.includes('时间'),result=aspects.includes('事项结果'),amount=(aspects.includes('数量或完整程度')&&!(study.methodCase==='debt-collection'&&isPartialRecoveryOnly(question)))||
  (study.methodCase==='debt-collection'&&!!reasoning?.debt?.amount);
 const scope=reasoning?.scopeIssues||[],observations=[];
 const add=(id,title,text)=>observations.push({evidenceIds:[id],title,text});
 let answer=basisOnly?'目前不能可靠给出具体时间。':time&&!result&&!amount?'目前不能可靠判断这件事何时发生。':study.methodCase==='civil-job-self'?'目前还不能可靠判断你能否拿到这份工作。':study.methodCase==='debt-collection'?'目前还不能可靠判断这笔钱能否收回。':study.methodCase==='joint-business'?'目前还不能可靠判断这次合伙能否给你带来实际收益。':'目前还不能可靠回答这个问题。';
 let explanation='这类问题的完整判断方法尚未建立，当前不能给出成败结论。';
 if(reasoning)explanation='已经核对了一部分传统判断条件，但关键条件怎样合起来判断还未完成验证，所以目前不能把局部线索当成最终结果。';
 if(time&&!result&&!amount)explanation='目前只能核对部分与时间有关的传统线索，还不能确定应当按天、月还是其他时间尺度判断。你填写的期限是核对结果的范围，不是算出的发生时间。';
 if(scope.length){
  answer='目前还不能可靠回答你问的这个具体环节。';
  explanation=study.methodCase==='civil-job-self'?'拿到工作的总体机会，与面试通过、收到正式通知、完成背调或实际入职，是不同的问题。当前还没有核定你所问环节的完整判断方法。':study.methodCase==='debt-collection'?'当前采用的是借款追讨的方法。货款、服务费、验收或付款审批的判断尚未核定，不能直接借用借款追讨的结果。':'双方合作是否有利，与签合同、完成交付、通过验收或收到款项，是不同的问题。当前还不能用利益关系代答这些环节。';
  if(study.methodCase==='debt-collection'&&/为什么|为何|怎么办|怎么|如何|怎样|策略|方法|该不该|要不要/.test(question))explanation='你问的是成因、处理方法或行动选择。当前只核对借款回收条件，尚不能从这些条件确定真实原因或生成具体方案；有利或受阻的条文不能代答该问题。';
  if(study.methodCase==='debt-collection'&&reasoning?.debtTargetIssue){
   const issue=reasoning.debtTargetIssue;
   answer=issue.source==='success-criterion'?'本题成功标准包含尚不能判断的分项或数量目标，目前不能按这个标准给出倾向。':issue.kind==='component'?'目前还不能单独判断本金或利息能否收回。':'目前还不能可靠判断这笔借款能追回的金额、比例或数量。';
   explanation=issue.kind==='component'?'本金、利息和全部本息是不同的核对目标。当前总体回收条文尚不能独立回答某一分项能否收回；请按原题保留这个分项目标，不用全额或一般回收的线索代答。':'当前没有核定具体金额、比例或数量的计算方法。支持回收或限制全额的传统条件不能换算成能拿回多少钱、几成或几笔；也不能据它们猜一个数值。';
  }
  if(study.methodCase==='debt-collection'&&reasoning?.debtTargetScope?.issues.length&&!reasoning.debtTargetIssue){
   const issues=reasoning.debtTargetScope.issues;
   answer=issues.some(i=>i.id==='DEBT-OWN-REPAYMENT')?'本题涉及本人还款，不能改用向别人追款的结论代答。':issues.some(i=>i.id==='DEBT-MULTIPLE-TARGETS')?'本题涉及多笔债务或并列对象，当前不能用一组追款条件代答。':'本题涉及其他债务处理方式，不能用实际回收结论代答。';
   explanation=[...new Set(issues.map(i=>i.plain))].join(' ');
  }
  if(study.methodCase==='joint-business'&&/多少钱|多少|金额|收益率|回报率|利润率|几成|百分/.test(question))explanation='当前只核对合伙关系和部分收益条件，还没有可靠的利润金额或收益比例算法。不能将一个有利符号换算成能赚多少钱。';
  else if(study.methodCase==='joint-business'&&/对方|合伙方|他方/.test(question)&&/收益|利润|赚(?:到)?钱|获利|盈利|赔本|亏损|回报/.test(question))explanation='当前收益条件核对的是你方，还不能独立判断合伙方实际能赚多少钱、能否盈利或是否亏损。不能把你方收益线索转给对方作答案。';
  else if(study.methodCase==='joint-business'&&/双方|两方|各方|各自|总利润|整体利润/.test(question)&&/收益|利润|赚(?:到)?钱|获利|盈利|赔本|亏损|回报/.test(question))explanation='目前核对的是你方的部分收益条件，尚不能分别判断双方实际利润，也不能代答整个项目的净利润。';
  if(study.methodCase==='joint-business'&&reasoning?.questionScope?.issues.length)explanation=reasoning.questionScope.issues.map(i=>i.plain).join(' ');
  if(study.methodCase==='civil-job-self'&&reasoning?.jobTargetScope?.issues.length){
   answer=reasoning.jobTargetScope.issues.some(i=>i.id==='JOB-OTHER-PERSON')?'当前选择的是本人求职，不能代答他人的求职结果。':'当前本人文职求职方法还不能回答你问的这类事项。';
   explanation=[...new Set(reasoning.jobTargetScope.issues.map(i=>i.plain))].join(' ');
  }
 }else if(!(time&&!result&&!amount)&&!basisOnly&&reasoning){
  if(study.methodCase==='civil-job-self'){
   const rel=study.relations.find(r=>r.from==='work'&&r.to==='self');
   if(rel?.kind==='generates')add('JOB-RELATION','有一项支持求职的线索','按当前采用的传统方法，这项关系属于支持条件。但还要结合其他个人条件，不能仅据它确认录用。');
   if(rel?.kind==='controlled-by')add('JOB-RELATION','对应一条需要主动争取的路径','原文把这类关系联系到通过努力争取工作；它不表示你已经获得工作，也没有证明现实中的努力是否足够。');
   if(rel?.kind==='controls')add('JOB-RELATION','有一项需要谨慎对待的线索','这项关系在传统方法中属于阻力，但不利判断还需要其他前提，不能仅据它认定你会落选。');
   const paths=reasoning.synthesis?.paths||[];
   const integration=reasoning.synthesis?.integration;
   if(integration?.status==='support-with-constraints'){answer='有支持拿到工作的线索，但也存在制约，目前不能可靠确认录用。';explanation='按当前方法，一条支持拿到工作的判断路径所需条件已经齐全；同时仍有制约没有解决，不能只根据有利条件下结论。';}
   else if(integration?.status==='support-path-complete'){answer='已核范围内，求职支持路径所需条件已齐；仍不足以可靠确认录用。';explanation='当前已登记的支持条件可以完整对应，但尚未完成所有相反条件与实际预测效果的验证，不能据此保证录用。';}
   else if(integration?.status==='paths-differ'){answer='不同角度得出的支持条件并不一致，目前还不能可靠判断能否拿到工作。';explanation='对同一求职者的不同观察方式没有得到相同的条件组合，不能只选其中有利的一种作为结论。';}
   const vigor=paths.find(p=>p.roleId==='self')?.routes.find(r=>r.id==='smooth')?.parts.find(p=>p.id==='vigor');
   if(vigor?.met===true)add('JOB-STEM-VIGOR','个人状态这一项有同向支持线索','按当前登记的规则，两层传统状态线索方向一致，这一项支持条件已对应。它不等于对你实际能力的评定，也不能单独确认录用。');
   if(vigor?.met===false)add('JOB-STEM-VIGOR','一项状态支持条件尚未满足','当前登记规则中的这一项状态条件未满足。它不能证明你的实际能力不足，也不能据此认定你会落选。');
   const savedVigor=reasoning.compounds?.find(c=>c.roleId==='self')?.stateBasis?.vigor;
   if(vigor?.met===null&&savedVigor?.synthesis?.identityAdopted){
    if(savedVigor.synthesis.relationship==='opposed')add('JOB-STEM-VIGOR',savedVigor.primary.status==='support'?'主要状态线索偏支持，辅助线索相反':'主要状态线索偏受限，辅助线索偏支持',
     '按所用方法，位置状态是主要依据，季节状态是辅助依据。这两项目前方向相反。原文没有要求两项必须一致；本版尚未验证怎样合成，不能将暂未给出结论解释为你会落选，也不能任选有利的一项。');
    else if(savedVigor.primary.status==='mixed')add('JOB-STEM-VIGOR','同一位置包含不同方向的状态线索','这一位置对应两支，分别落在不同状态组。目前没有核定应当怎样合起来看，不能只挑有利的一支，也不能简单平均后判成败。');
    else if(savedVigor.primary.status==='neutral')add('JOB-STEM-VIGOR','主要状态线索属于中间状态','这项主要依据既未归入支持组，也未归入受限组。它不是求职失败的信号；辅助线索如何影响这一状态，仍需核定。');
   }
   if(paths.some(p=>p.opposition?.geometric))add('SQ-PALACE-OPPOSITION','相反信息也需要保留','同时还有另一层位置关系需要核对。它不能被前面的有利线索抵消，也不能用来确认招聘方的态度或真实决定。');
   if(integration?.hasConstraints??paths.some(p=>p.cautions?.length))add('JOB-COMPOUND-CAUTIONS','还有需要一并核对的限制','这套方法中另有制约条件及其例外，不能只选有利信息作判断。具体组成可在专业依据中查看。');
  }else for(const e of reasoning.evidence||[]){const text=evidenceText[e.id];if(text)add(e.id,...text);}
 }
 if(reasoning?.debt&&!scope.length){
  const d=reasoning.debt,a=d.amount;
  if(amount&&a?.constraints.length){answer=a.support.length?'全额回收的支持与限制线索同时存在，目前不能可靠确认全部到账。':'全额收回存在传统限制线索，目前不能可靠确认全部到账。';explanation='当前对应的条件涉及偿还是否完整。它不能被“有回收机会”或“速度快”的其他线索替代，也不能据此认定欠款方真实资金情况。';}
  else if(amount&&a?.support.length){answer='有全额回收的传统支持线索，但目前不能可靠确认全部到账。';explanation='这组条件在原文中涉及本息回收；仍需综合其他制约和现实成功标准，不能把条件对应当成已经收到全部款项。';}
  else if(amount&&d.recovery.support.length){answer='有回收支持线索，但它不足以确认全额到账。';explanation='支持追回与确认全部本息到账是不同判断。缺少全额支持不能反过来证明一定只能收回部分。';}
  else if(amount){answer='目前还不能可靠判断这笔借款能否全额收回。';explanation=d.recovery.constraints.length?'已经发现追讨受阻的线索，但回收过程与偿还金额仍须分别判断；不能因此推出最终只能收回部分或全部无法收回。':'当前没有对应到可用于确认全额的完整条件；没有匹配到支持或限制，均不能反推实际到账金额。';}
  else if(d.recovery.status==='support-and-constraints'){answer='回收支持和追讨制约同时存在，目前不能可靠判断实际到账。';explanation='两类条件都要保留，当前还没有核定它们的最终采用顺序，不能只选择有利信息。';}
  else if(d.recovery.support.length){answer='有回收支持线索，但目前还不能可靠确认实际到账。';explanation='当前对应的是支持追讨的传统关系；其他制约、回收金额和发生时间仍需分别判断，不能据此保证收到款项。';}
  else if(d.recovery.constraints.length){answer='当前有追讨受阻的传统线索，仍不能据此断言钱一定收不回来。';explanation='这项制约需要与其他条件共同核对；不能从符号关系确认对方真实还款意愿、资金或最终到账结果。';}
 }
 if(reasoning?.partner&&!scope.length){
  const p=reasoning.partner,b=p.benefit,v=p.profit;
  const benefit={
   'support-complete':['双方关系这一项，有支持我方有利的条件。','已核方法要求的支持组成已对应，但还要核对收益和相反信息，不能直接确认最终获利。'],
   'support-incomplete':['双方关系有一项支持线索，但完整有利条件尚未齐全。','不能把一项关系当成完整结论；缺少已对应的条件，也不能反推合作必定失败。'],
   'partner-favoured':['双方关系这一项，传统方法的线索较偏向合伙方。','这不等于你方一定亏损，也没有确认对方实际能赚到钱。'],
   'self-constrained':['双方关系这一项，传统方法列出了对你方不利的线索。','对你方不利，不自动等于对方获利；也不能据此认定对方会违约或合作一定失败。'],
   'partner-constrained':['双方关系这一项，传统方法列出了对合伙方不利的线索。','对合伙方不利，不等于对你方有利，不能倒推你方一定赚钱。'],
   balanced:['双方关系这一项，传统方法按利益较平看待。','这不能确认现实中的分配一定公平，也不能代替核对合作约定和实际收益。']
  }[b?.status];
  const profit={support:['经营收益这一项有支持线索，目前还不能确认实际获利。','这项支持不等于最终净利润，其他制约、实际收入和成本仍需分别核对。'],constraint:['经营收益这一项存在制约线索，目前还不能可靠判断最终利润。','即使双方关系有利，也不能省略收益方面的阻力；这项线索同样不能单独证明最终亏损。'],unadopted:['目前没有足够的已核条件判断这次合伙能否实际获利。','本节没有给当前这项关系可直接采用的收益判词，不能从未匹配反推没有利润或必定亏损。']}[v?.status];
  if(b&&v){answer=benefit[0]+' '+profit[0];explanation='双方利害和经营收益分别核对，不能用其中一项代答另一项。'+benefit[1]+profit[1];}
  else if(b){[answer,explanation]=benefit;explanation+=' 本题只回答双方利益关系，不将它改写成实际利润。';}
  else if(v){[answer,explanation]=profit;}
  if(p.conditions.length||p.globalConditions.length)explanation+=' 已登记的相反信息及适用例外也会保留，尚未核定它们与支持条件的最终采用顺序。';
 }
 if(time&&!result&&!amount&&!scope.length&&reasoning?.timing?.roleVoid?.groups.some(g=>g.voidBranches.length)){
  add('SQ-ROLE-VOID-TIMING','时间线索还需要与具体对象对应',study.methodCase==='civil-job-self'?'已分别核对求职者和工作单位的时间标记。它们不能直接互相替代，还没有确定本题应采用哪一组，因此不能给出可靠日期。':study.methodCase==='debt-collection'?'债权方、欠债方和追讨环节的时间线索分别核对，仍须确定哪一组适用于实际到账；单独一个时间标记不足以给出日期。':'双方与经营收益的时间线索分别核对，还没有确定哪一组适用于本题，不能把不同环节合成同一个日期。');
 }
 if(time&&!result&&!amount&&!scope.length&&reasoning?.timing?.starDoorTiming)add('SQ-STAR-DOOR-TIMING','几类时间线索还不能混作一个日期','已把几类传统时间关系分别核对，但还没有依据确定本题应采用哪一组。前面条件通过，也不表示已经算出发生时间。');
 let missing=scope.length?['目前还缺少与你所问的具体目标对应的完整判断方法。']:!reasoning?['尚未建立或选择与本题对应的完整方法，不能从单个符号猜出结果。']:time&&!result&&!amount?['时间单位和具体取法尚未核定，不能选择一个看起来合适的日期。']:['有利与不利线索怎样共同影响结果、应当采用哪条判断路径，仍未核定。'];
 if(study.methodCase==='debt-collection'&&!scope.length&&result&&!time&&!basisOnly&&!assessment?.issued){const details=debtMissingPlain(assessment);if(details.length)missing=details;}
 if(study.methodCase==='civil-job-self'&&!scope.length&&result&&!time&&!amount&&!basisOnly&&!assessment?.issued)missing.push(...jobMissingPlain(reasoning?.compounds));
 if(study.methodCase==='civil-job-self'&&!scope.length&&result&&!time&&!amount&&!basisOnly&&!assessment?.issued&&reasoning?.synthesis?.paths.some(p=>p.routes.some(r=>r.conditionalReading)))missing.push('已对应一条需要主动争取的传统路径，但这不是无条件成功。原文没有可计算的“努力足够”标准，不能仅因你说已很努力就确认会被录用；其他支持和阻力仍需一并判断。');
 if(assessment?.issued){
  if(assessment.forecast.methodCase==='debt-collection'){
   const positive=assessment.forecast.outcome==='达成';answer=positive?'按当前已核规则，倾向能出现实际回收，但不判断能否全额到账；尚待验证。':'按当前已核规则，倾向难以追回这笔借款；这是待验证判断。';
   explanation=positive?'本条完整回收支持条件已经对应，且通过了本版已登记的其他制约与位置门槛。这里判断的是至少出现部分实际回收，金额、全额和时间没有一并判定。':'本条完整追讨受阻条件已经对应，且没有登记到需优先合成的相反支持或其他制约。这里以至少出现部分实际回收为成功标准；本条不据盘面认定对方资金、真实意愿或法律后果，也不是钱一定收不回的保证。';
   missing=['本条尚未经过结果未知的真实案例验证，不能将传统倾向当作实际到账或最终损失的事实。','回收金额、是否全额和发生时间须分别核对；本版未覆盖的条件与现实变化仍可能改变结果。'];
   if(assessment.forecast.target==='full-recovery'){
    answer=positive?'按当前已核规则，倾向能全额收回这笔借款；这是待验证判断。':'按当前已核规则，倾向难以全额收回这笔借款；不等于完全收不回来，尚待验证。';
    explanation=positive?'当前对应的是完整的全额回收支持条件，并通过本版已登记的其他制约与位置门槛。本题按你保存的全额标准核对，只收回一部分不能算本题达成。':'当前对应的是全额回收的限制条件，并通过本版已登记的其他制约与位置门槛。本题判断的是能否全部收回，不能据此断定一分钱也收不回，也不能计算具体能追回多少钱。';
    explanation+=' 这里不据盘面认定对方资金、真实意愿或法律后果，也没有预测到账日期。';
    missing=['本条尚未经过结果未知的真实案例验证，全额倾向不等于已确认的实际到账结果。','实际收回金额与发生日期仍须凭证核实；本版未覆盖的条件与现实变化可能改变判断。'];
    observations.splice(0,observations.length,...assessment.forecast.ruleClauses.map(e=>({evidenceIds:[e.id],title:positive?'为什么偏向全额回收':'为什么对全额回收保留判断',text:e.id==='DEBT-WEAK-GENERATE'?'已核的一条完整条件提示，即使出现还款，也可能还不齐。这只限制全额目标，不等于完全没有回收。':positive?'已核的全额支持组合已完整对应；仍需现实到账来验证，不能仅凭条件对应就认定钱已收齐。':'已核的全额限制组合已完整对应；它不计算损失数额，也不代替现实结果核查。'})));
   }
   if(assessment.forecast.interpretationNote)missing.push('本条还依赖一项传统强弱状态的解释选择；换用不同口径，判断依据可能变化。这项选择仍需独立核对，不能当作已经确认的回收结果。');
  }else{answer='按当前已核规则，倾向能取得这份工作；这是待验证判断。';explanation='这条求职判断要求的支持条件已完整对应，在本版已登记范围内没有发现需合并处理的制约。它没有给出发生日期，未实现的条件和现实变化仍可能改变结果。';missing=['尚未用结果未知的真实案例验证这条判断的准确性，不能把倾向当作录用保证。','本版尚未覆盖所有传统条件，实际取得工作及发生时间仍需凭证核对。'];}
 }
 else if(study.methodCase==='civil-job-self'&&!scope.length&&result&&!time&&!amount&&reasoning?.synthesis?.integration?.status==='support-path-complete'&&assessment?.gates.some(g=>g.id==='RELEVANT-LOCATION-PENDING')){answer='求职支持条件已经齐全，但还有位置条件尚未完成综合判断，目前不作事件倾向。';explanation='已登记的其他位置条件也必须保留，不能只根据支持条文给出结果。具体事实和待核范围可在专业依据中查看。';missing=['支持条文与已登记的其他位置条件怎样共同影响结果，仍需核定。'];}
 if(!assessment?.issued&&assessment?.gates.some(g=>g.id==='SUCCESS-TARGET-MISMATCH')){
  answer='本题与成功标准的目标不一致，暂不作结果判断。';
  explanation='全额收回和至少收回一部分是两个目标。当前原题与本题成功标准没有对应同一目标，或标准混合了两者；不能用一个目标的判断代答另一个。';
  missing=['请先核对本题原文和成功标准；已保存记录的更正需要另立关联记录，原记录保留。'];observations.length=0;
 }else if(!assessment?.issued&&assessment?.gates.some(g=>g.id==='SUCCESS-DEFINITION-NEGATED')){
  answer='成功标准含有否定或排除表达，目前还不能可靠识别本题目标。';explanation='请把达成条件写成实际发生什么结果，例如全部借款实际到账；当前不会将否定表达擅自转换成另一个目标。';missing=['本题目标需要先明确，再核对相应判断路径。'];observations.length=0;
 }
 if(assessment?.gates.some(g=>g.id==='PARTNER-SUCCESS-SCOPE-UNVERIFIED')){answer=reasoning?.partnerCriterionIssue?.kind==='focus-mismatch'?'原题与成功标准不是同一类合伙目标，暂不作结果判断。':'本题成功标准涉及尚未核定的合伙目标，当前不能据此给出结果。';explanation=reasoning?.partnerCriterionIssue?.plain||'本题成功标准与已核合伙判断范围尚未对应，不能用其他收益或利害条件代答。';missing=['先核对原题与本题成功标准对应的事件层次；原记录保留，更正另立关联记录。'];observations.length=0;}
 if(assessment?.gates.some(g=>g.id==='PARTNER-SUCCESS-SUBJECT-MISMATCH')){answer='本题与成功标准指向不同的人，暂不作结果判断。';explanation='原题与成功标准涉及不同的收益对象，不能在你方、合伙方或双方之间更换对象作答。请逐题核对各自的成功标准。'+(reasoning?.questionScope?.issues.map(i=>i.plain).join(' ')||'');missing=['先明确本题到底核对哪一方的实际结果；更正已保存记录时保留原档并另立关联记录。'];observations.length=0;}
 if(study.methodCase==='joint-business'&&!time&&!scope.length&&assessment?.gates.some(g=>g.id==='PARTNER-TIMING-PENDING')){
  explanation+=' 本题成功标准另有时间要求，现有利害或收益线索不能确认期限内达成。';
  missing.push('成功标准中的时间条件尚未核定，用户填写的期限不能代替应期判断。');
 }
 if(!assessment?.issued&&!scope.length&&assessment?.gates.some(g=>g.id==='TIME-BOUND-TARGET')&&!assessment.gates.some(g=>g.id==='SUCCESS-TARGET-MISMATCH'||g.id==='SUCCESS-DEFINITION-NEGATED')){
  explanation+=' 原题或本题成功标准含有时间要求，不能用不含时间限制的总体倾向代答；你填写的截止日期也不是计算出的发生时间。';
  missing.push('本题的时间条件尚未有完整判断依据，暂不登记期限内达成的预测。');
 }
 if(assessment?.gates.some(g=>g.id==='OPPOSITE-OUTCOME-GOAL')){answer='本题涉及相反的成功目标，当前不能直接套用原来的结果判断。';explanation='取得工作与未被录用、追回款项与没有实际回收，是不同的目标。当前不会把其中一个目标的倾向直接当作另一个目标的答案，也不会自动反转成败。';missing=['请先核对原题与成功标准的正反含义；更正已有档案时保留原始记录。'];observations.length=0;}
 if(assessment?.gates.some(g=>g.id==='JOB-TARGET-MISMATCH')){answer='原题与成功标准可能不是同一个岗位，暂不作结果判断。';explanation='取得当前所问工作，与取得其他工作机会，是不同结果。请逐题明确对应哪个岗位，不能借当前岗位的判断回答另一份工作。';missing=['先核对本题岗位与成功标准是否一致；原有记录保留，更正另立关联记录。'];observations.length=0;}
 const unestablished=study.methodCase==='debt-collection'&&assessment?.gates.some(g=>g.id==='DEBT-NOT-ESTABLISHED');
 if(unestablished){
  answer='尚未确认这是已经形成的借贷债务，暂不能给出追讨结果倾向。';
  explanation='原题或背景含有尚未出借、计划出借或未放款的内容。当前追讨条文以借贷债务已经形成为前提，不能用它判断出借后是否能收回，也不能据此决定该不该借钱。若背景同时涉及不同款项，各笔款项的阶段还须分别核实。';
  missing=['尚缺与本题这笔款项对应的已形成债务前提；不能把未来可能形成的欠款当作现有欠款。'];
  observations.length=0;
 }
 const knownResult=assessment?.gates.some(g=>g.id==='KNOWN-RESULT');
 if(knownResult){
  answer='本题资料可能已包含结果，不能把已知结果登记为事前预测。';
  explanation=unestablished?'背景同时包含已发生结果及尚未出借或计划出借的内容，尚未确认是否指同一笔款项。请分别保留各笔款项的阶段，不将其中一笔的结果转给另一笔。':(study.methodCase==='debt-collection'?'原题或背景提到了已发生的还款、回收或追讨结束。':'原题或背景提到了录用、取得工作、已签合同或明确的录用决定。')+'当前保留这些信息作为背景，不再用盘面线索重新确认这件已知的事，也不把它计为预测命中。若另问尚未发生的目标，须先明确其对象与成功标准。';
  missing=['已发生结果的凭证与知情时间仍须核实；其他尚未发生的目标不能沿用这个结果作答案。'];observations.length=0;
 }
 const inputTimeIssues=assessment?.inputTimeReview?.issues||[];
 if(inputTimeIssues.length&&!knownResult){
  answer='起局分钟内跨过交节，秒数尚未确定，当前暂不作结果判断。';
  const v=assessment.inputTimeReview;
  explanation=`本页暂按${v.nominalInput.replace('T',' ')}计算；${v.events.map(e=>e.name+'在'+e.at+'交节').join('；')}。真实问时若在交节另一侧，起局依据可能不同，不能从暂定盘挑一个结论。`;
  missing=['须先核实实际问测秒数；如果只能确定到这一分钟，应保留时间不确定，不把00秒当作已核实事实。'];observations.length=0;
 }
 const registrationIssues=assessment?.registrationReview?.issues||[];
 if(registrationIssues.length&&!knownResult){
  answer=registrationIssues.some(g=>g.id==='PROSPECTIVE-DEADLINE-ENDED')?'这个判断期限已经结束，不能再登记为新的前瞻预测。':registrationIssues.some(g=>g.id==='PROSPECTIVE-CHART-IN-FUTURE')?'起局时间尚未到，当前不能登记为已问测的前瞻预测。':'时间资料还不能核定，当前不登记新的前瞻预测。';
  explanation=registrationIssues.map(g=>g.reason).join(' ')+' 报告仍保留，不能把本次生成的内容补算成早先已经报出的预测。';
  missing=['若是研究历史事件，请使用回顾研读用途；若另问尚未发生的新事项，须明确真实问测时刻和对应的判断期限。','本地时钟与保存时间仍须独立核实；通过日期检查也不证明结果当时未知。'];observations.length=0;
 }
 const nextSteps=registrationIssues.length&&!knownResult?['核对真实问测时间、报告生成时间和原定截止日期，分别保留。','已有记录保留原样；用途或资料需更正时，另立关联记录并说明原因。']:knownResult?[study.methodCase==='debt-collection'?'核实资料中的还款结果是否属于本题同一笔款项，并记录相应凭证和日期。':'核实资料中的录用或决定是否属于本题同一岗位，并记录相应凭证和日期。','如需判断后续事项，请分别明确尚未发生的目标；已有档案保留，更正或后续问题另立关联记录。']:inputTimeIssues.length?['核实真实问测秒数；若只能确定到分钟，保留时间不确定，不补猜00秒。','旧记录保持原样；核实时间后另立关联更正记录，不从多张盘挑选有利结果。']:unestablished?['先核实本题这笔款项是否已经实际交付，并与其他款项分开记录。','分别说明问的是准备出借、贷款申请，还是已经形成的欠款追讨。']:study.methodCase==='civil-job-self'?['向招聘方确认目前进行到哪个阶段，并询问下一次明确反馈的时间。','把口头意向、正式书面通知和实际入职分别核实；本报告不能代替这些事实。']:study.methodCase==='debt-collection'?['把欠款金额、已还金额和待还金额分开记录，付款承诺与实际到账分开核对。','与对方确认具体付款安排，后续以到账记录核对结果。']:study.methodCase==='joint-business'?['先确认你问的是合作收益、签约、交付还是收款，并分别记录结果。','核对实际收入与成本，避免把签约或口头承诺当成已经获利。']:['把所问事件、判断期限和成功标准明确下来，再核对是否已有适用方法。'];
 if(study.methodCase==='debt-collection'&&!scope.length)for(let i=0;i<observations.length;i++){
  const detailed=debtPlainEvidence(observations[i],reasoning?.debt?.ruleDetails);
  if(detailed)observations[i]=detailed;
 }
 const jobReview=study.methodCase==='civil-job-self'&&!scope.length&&result&&!time&&!amount&&!basisOnly&&
  !inputTimeIssues.length&&!registrationIssues.length&&!assessment?.gates.some(g=>['KNOWN-RESULT','EVENT-SCOPE','JOB-TARGET-MISMATCH','OPPOSITE-OUTCOME-GOAL','TIME-BOUND-TARGET','RESULT-ONLY','EVENT-DEFINITION'].includes(g.id))?jobPlainReview(reasoning,assessment):null;
 return {version:'GY-QM-PLAIN-ANSWER-0.31',question,answer,explanation,observations,missing,nextSteps,
  ...(jobReview?{jobReview}:{}),
  ...(observations.some(o=>o.basis?.version==='GY-QM-DEBT-PLAIN-EVIDENCE-0.1')?{evidenceGuide:'债权方指应收回借款的一方，欠债方指应归还借款的一方，讨债方指参与追讨的人。这是方法中分别观察的角色，不表示现实中一定有三个人。'}:{}),
  timing:knownResult&&time?'本题可能已有结果，实际发生日期应按凭证记录，不由盘面补算。':time?`目前未给出具体发生日期；你设定的核对期限为${deadline}。`:assessment?.issued?`本条未预测发生日期；${deadline}是回访窗口，不是算出的应期。`:null,
  outcome:null,confidence:null,validation:'预测准确率尚未验证',
  actionBoundary:'以下建议用于核实事情进展，不是从符号推导出的现实事实。'};
}
