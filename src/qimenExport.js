import {lifeLines} from './qimenLife.js';
import {GRID} from './qimen.js';
import {jobRoleLabel} from './qimenJobIntegration.js';
import {buildReadingComparison,COMPARISON_LABELS} from './qimenReadingComparison.js';
import {reviewRuleAssessments} from './qimenRuleAssessmentReview.js';
import {debtLocationLines} from './qimenDebtLocationScope.js';
import {roleContextLines} from './qimenRoleContext.js';
import {debtVigorLines} from './qimenDebtVigorBasis.js';
import {debtRuleDetailLines} from './qimenDebtRuleDetails.js';
import {timingMethodScopeLines} from './qimenTimingMethodScope.js';
import {inputTimeReviewLines} from './qimenInputTimeReview.js';
function ruleAssessmentLines(a){
 if(!a)return [];
 const f=a.forecast;return ['本题待验证规则倾向',a.version,...(f?[f.direction+'；尚未验证，未给出概率。',...(f.eventDefinition?['本条核对目标：'+f.eventDefinition]:[]),f.registeredAsPrediction?'按前瞻观察声明登记为待验证预测；真实事前时间仍须核实。':'研习或测试倾向，不计作真实前瞻预测。',...f.assumptions,...(f.interpretationNote?[f.interpretationNote]:[]),...f.sourceRefs.map(s=>`[${s.sourceId} ${s.id} 正文${s.printedPages.join('、')}页 / PDF${s.pdfPages.join('、')}页]`)]:a.gates.map(g=>g.reason)),a.boundary];
}
function instrumentTimingLines(t){
 if(!t)return [];
 return ['天盘六仪冲合的后续条件',t.version,t.prerequisite.reason,...t.objects.flatMap(o=>[o.fact,o.identityNote,...o.checks.filter(c=>c.met).map(c=>`${o.branch}与${c.relatedBranches.join('、')}${c.kind==='clash'?'相冲':'六合'}；${c.label}，条件候选${c.candidates.join('、')}；未用于本题。`),o.starDoor.reason]),t.adoption,t.boundary,`[${t.source.id} 正文${t.source.printedPages.join('、')}页 / PDF${t.source.pdfPages.join('、')}页]`];
}
function starDoorTimingLines(t){
 if(!t)return [];
 return ['星门本身五行比较与后续前提',t.version,t.summary,...t.objects.flatMap(o=>[`${o.xun} · ${o.instrument}${o.hosted?'（随禽寄干）':''} · ${o.palaceName}宫：前序${o.prerequisite.met===true?'已通过，仍未采用':o.prerequisite.met===false?'未通过':'待核'}`,...o.prerequisite.reasons,...o.comparisons.map(c=>`${c.label}：${c.text}；未选作应期。`)]),...t.unresolved,t.boundary,`[${t.source.id} 正文${t.source.printedPages.join('、')}页 / PDF${t.source.pdfPages.join('、')}页]`];
}
function partnerSynthesisLines(p){
 if(!p)return [];
 return ['合伙经营：双方利害与收益分别核对',p.version,...(p.benefit?['双方利益关系：'+p.benefit.relation.text,p.benefit.meaning]:[]),...(p.profit?['经营收益：'+p.profit.relation.text,p.profit.meaning]:[]),...p.conditions.flatMap(g=>[`${g.palaceName}宫：${g.names.join(' / ')}；${g.facts.join('；')}`,'关联'+g.roleIds.map(id=>({self:'我方',partner:'合伙方',profit:'经营收益观察点'}[id])).join('、')+'；同一位置事实不重复计数。',...g.rules.flatMap(r=>r.exceptions.map(e=>r.name+'的限定例外：'+e)),...g.sourceRefs.map(s=>`[${s.sourceId} 正文${s.printedPages.join('、')}页 / PDF${s.pdfPages.join('、')}页]`)]),...p.globalConditions.map(g=>g.name+'：'+g.facts.join('；')+'。'+g.note),...p.unresolved,p.boundary,`[${p.source.id} 正文${p.source.printedPages.join('、')}页 / PDF${p.source.pdfPages.join('、')}页]`];
}
function debtIntegrationLines(d){
 if(!d)return [];
 return ['借贷追讨：回收与全额分别核对',d.version,...debtRuleDetailLines(d.ruleDetails),...debtVigorLines(d.vigorBasis),...[['recovery','能否回收'],['amount','能否全额']].filter(([key])=>d[key]).flatMap(([key,label])=>[label,...[...d[key].support,...d[key].constraints].flatMap(e=>[`${e.id} ${e.title}：${e.facts.join('；')}`,e.meaning,`[${e.source.id} 正文${e.source.printedPage}页 / PDF${e.source.pdfPage}页]`]),...(d[key].status==='unmatched'?['未匹配本栏条目，不反推有利、不利或只能部分回收。']:[])]),...d.roleConstraints.flatMap(e=>[e.title,...e.facts,e.meaning]),...d.globalConditions.map(g=>g.name+'：'+g.note),...(d.adverseScope?.groups||[]).flatMap(g=>g.rules.map(r=>g.palace+'宫 '+r.name+'：'+(r.status==='exception-qualified'?'已对应明确例外，不单独计作普通制约':'仍保留核对')+'；'+r.exceptions.join('；'))),...d.unresolved,d.boundary,`[${d.source.id} 正文${d.source.printedPages.join('、')}页 / PDF${d.source.pdfPages.join('、')}页]`];
}
function roleVoidLines(v){
 if(!v)return [];
 return ['各对象旬空时间条件',v.version,v.summary,...v.groups.flatMap(g=>[`${g.roleLabels.join('、')}：${g.fact}`,g.note,...g.routes.map(r=>`${r.label}：${r.candidates.join('、')}；尚未用于本题。`),...(g.roleIds.length>1?['同宫共享同一位置事实，不作为多份独立依据。']:[])]),v.boundary,`[${v.source.id} 正文${v.source.printedPages.join('、')}页 / PDF${v.source.pdfPages.join('、')}页]`];
}
function jobIntegrationLines(i){
 if(!i)return [];
 return ['支持、制约与例外的综合核对',i.version,i.summary,...(i.locationCautions||[]).map(c=>'仍需综合的位置限制 · '+jobRoleLabel(c.roleId)+'：'+c.facts.join('；')),...(i.qualifiedCautions||[]).map(c=>'已按原文例外区分，不单独计作普通制约 · '+jobRoleLabel(c.roleId)+'：'+c.facts.join('；')),...i.conditions.flatMap(g=>[`${g.palaceName}宫：${g.names.join(' / ')}；${g.facts.join('；')}`,...g.rules.flatMap(r=>[r.name+'：'+r.meaning,...r.exceptions]),`关联观察点${g.roleIds.map(jobRoleLabel).join('、')}，同一位置事实不重复计数。`,...g.sourceRefs.map(ref=>`[${ref.sectionId} 正文${ref.printedPages.join('、')}页 / PDF${ref.pdfPages.join('、')}页]`)]),...i.globalConditions.map(g=>g.name+'：'+g.facts.join('；')+'。'+g.note),i.priorityStatus,i.boundary,...i.sourceRefs.map(ref=>`[${ref.sectionId} 正文${ref.printedPages.join('、')}页 / PDF${ref.pdfPages.join('、')}页]`)];
}
function jobSynthesisLines(s){
 if(!s)return [];
 return [s.title,s.version,s.summary,...jobIntegrationLines(s.integration),...s.paths.flatMap(p=>[p.label,...(p.sharedWith?[p.sharedNote]:p.routes.flatMap(r=>[`${r.label}：${r.met===true?'组成对应':r.met===false?'本路径条件未齐':'前提待核'}`,...r.parts.flatMap(x=>[`${x.label}：${x.met===true?'已对应':x.met===false?'未满足':'待核'}；${x.facts.join('；')}`,...(x.sourceRefs||[]).map(ref=>`[${ref.sectionId} 正文${ref.printedPages.join('、')}页 / PDF${ref.pdfPages.join('、')}页]`)]),r.note])),...(p.cautions?.length?['需同时保留：'+p.cautions.join('；')]:[])]),s.boundary,`[${s.source.id} 正文${s.source.printedPage}页 / PDF${s.source.pdfPage}页]`];
}
function compoundLines(c){
 if(c.sharedWith)return [c.label+'：'+(c.met===true?'组成对应':c.met===false?'本路径未齐':'前提待核'),c.sharedNote,...(c.sourceRefs||[]).map(s=>`[${s.sectionId} 正文${s.printedPages.join('、')}页 / PDF${s.pdfPages.join('、')}页]`),c.boundary];
 return [`${c.label}：${c.met===true?'组成对应':c.met===false?(['JOB-DAY-SUPPORT','JOB-NATAL-SUPPORT'].includes(c.id)?'本路径未齐':'关系未满足'):'前提待核'}`,
  ...(c.subjectProof?[c.subjectProof.boundary]:[]),
  ...c.parts.flatMap(p=>[`${p.label}：${p.met===true?'已对应':p.met===false?'未满足':'待核'}；${p.facts.join('；')}`,...(p.sourceRefs||[]).map(s=>`[${s.sectionId} 正文${s.printedPages.join('、')}页 / PDF${s.pdfPages.join('、')}页]`)]),
  ...c.matches.map(g=>`${g.names.join(' / ')} [${g.sourceRefs.map(s=>s.sectionId+' 正文'+s.printedPages.join('、')+'页').join('；')}]；依据${(g.facts||[]).join('、')}`),
  ...c.blocked.flatMap(b=>[`${b.names.join(' / ')}：${b.reasons.join('；')}`,...(b.sourceRefs||[]).map(s=>`[${s.sectionId} 正文${s.printedPages.join('、')}页 / PDF${s.pdfPages.join('、')}页]`)]),
  ...(c.cautions?.length?['同宫需要一并核对：',...c.cautions]:[]),
  ...(c.alternative?[`${c.alternative.label}：${c.alternative.status}。${c.alternative.reason}`]:[]),c.boundary];
}
function timingScaleLines(s){
 if(!s)return [];
 return ['应期单位方向依据：',s.version,s.summary,...s.objects.map(o=>`${o.fact}；${o.status}。原书方向分组${o.possibleUnits.join('、')}，未选为本题单位。${o.opposition.length?'与'+s.structures.filter(x=>o.opposition.includes(x.id)).map(x=>x.fact).join('、')+'方向并存。':''}`),...s.structures.map(x=>`全盘结构：${x.fact}；${x.label}。`),...s.palaceGroups.filter(p=>p.roles.length>1).map(p=>`${p.palaceName}同宫角色${p.roles.join('、')}；不作为多份独立依据。`),...s.missing,s.boundary,`[${s.source.id} 正文${s.source.printedPages.join('、')}页 / PDF${s.source.pdfPages.join('、')}页]`];
}
export function qimenMarkdown(r,record){
 const c=r.chart,profile=r.profileSnapshot||{id:r.profile,name:'历史规则版本'},sources=r.sourcesSnapshot||[];
 const lines=[`# 观易 · 奇门研校档案`,'',`记录：${record?.id||'—'}`,`生成时间：${r.createdAt}`,`报告：${r.reportVersion||'旧版未记录'}`,`规则：${profile.id} ${profile.name}`,`历法：${c.calendarVersion}`,'','## 问题确认',`求测人：${r.caseInfo.asker}`,`相关方：${r.caseInfo.subject||'未提供'}`,`当前事实：${r.caseInfo.situation||'未提供'}`,`期限：${r.caseInfo.deadline}`,`成功标准：${r.caseInfo.success}`,...(r.caseInfo.natalGz?[`本人出生年干支：${r.caseInfo.natalGz}（填写时的年命信息，不由起局年干替代）`]:[]),'','## 逐项回答'];
 const criterionLines=q=>q.successCriterion?[`本题成功标准：${q.successCriterion}（${q.criterionSource==='question'?'单独填写':'沿用共用标准'}）`]:[];
 if(r.inputTimeReview)lines.splice(lines.indexOf('## 逐项回答'),0,...inputTimeReviewLines(r.inputTimeReview),'');
 if(r.registrationReview?.applies){const v=r.registrationReview;lines.splice(lines.indexOf('## 逐项回答'),0,'## 本地前瞻时间核对',v.version,`原报告生成：${v.createdAt||'未保存'}；北京时间公历日：${v.generatedBeijingDay||'无法核定'}`,`起局：${v.chartInput||'未保存'}；原期限：${v.deadline||'未保存'}`,...(v.issues.length?v.issues.map(g=>g.reason):['本次通过本地时序门槛，仍不证明真实事前或结果未知。']),v.boundary,'');}
 if(r.life)lines.splice(lines.indexOf('## 逐项回答'),0,...lifeLines(r));
 const plain=r.life?[]:r.questions.filter(q=>q.plainAnswer);
 if(plain.length){const at=lines.indexOf('## 逐项回答');lines.splice(at,0,'## 白话解读',...plain.flatMap(q=>{const a=q.plainAnswer,review=a.jobReview;const reviewLines=review?[review.title,review.guide,...(review.decision?[review.decision.title,...review.decision.items.flatMap(i=>[i.title,i.explanation,...i.facts]),review.decision.boundary]:[]),...review.paths.flatMap(p=>[p.title,...(p.sharedWith?[p.note]:p.routes.flatMap(t=>[t.title+' · '+t.status,t.meaning,...t.items.flatMap(i=>['- '+i.label+' · '+i.status,i.explanation])]))]),review.boundary]:[];return ['',`### ${q.index}. ${q.question}`,...criterionLines(q),a.answer,a.explanation,...(a.evidenceGuide?[a.evidenceGuide]:[]),...a.observations.flatMap(o=>[o.title,o.text]),...reviewLines,'还不能确定的地方：',...a.missing,...(a.timing?[a.timing]:[]),'现在可以做什么：',...a.nextSteps.map(s=>'- '+s),a.actionBoundary,a.validation];}), '');}
 for(const q of r.questions){
  lines.push('',`${q.index}. ${q.question}`,...criterionLines(q),q.conclusion,q.answer,q.timing,q.missing||'');
  if(q.ruleAssessment)lines.push(...ruleAssessmentLines(q.ruleAssessment),...debtLocationLines(q.ruleAssessment.locationScope));
  if(q.reasoning){const a=q.reasoning;lines.push('本题依据：');for(const e of a.evidence)lines.push(`[${e.id}] ${e.title}：${e.facts.join('；')}。${e.meaning} [${e.source.id} 正文${e.source.printedPage}页 / PDF${e.source.pdfPage}页]`);if(a.timing)lines.push(a.timing.summary,...(a.timing.scopeWarning?[a.timing.scopeWarning]:[]),...timingScaleLines(a.timing.scale),...roleVoidLines(a.timing.roleVoid),...instrumentTimingLines(a.timing.instrumentTiming),...starDoorTimingLines(a.timing.starDoorTiming));for(const compound of a.compounds||[])lines.push('复合条件逐项核对：',...compoundLines(compound));if(a.debt)lines.push(...debtIntegrationLines(a.debt));if(a.partner)lines.push(...partnerSynthesisLines(a.partner));lines.push('未齐条件：',...a.missing.map(x=>'- '+x));}
 }
 for(const q of r.questions)if(q.reasoning?.synthesis)lines.push('',`### 第${q.index}题的求职路径核对`,...jobSynthesisLines(q.reasoning.synthesis));
 lines.push('','## 起局过程',...c.steps.map(s=>`[${s.id}] ${s.text}`),'','## 宫位');
 for(const n of GRID){const p=c.cells[n];lines.push(`${p.name}：${p.star||'中宫'}${p.companion?'·'+p.companion:''} ${p.door?p.door+'门':'无门'} ${p.spirit||'—'}；天${p.heaven||'—'}${p.heavenExtra?'（随禽'+p.heavenExtra+'）':''}；地${p.earth}。${p.flags.join('、')}`);for(const s of p.signals||[])lines.push(`  [${s.ruleId}] ${s.explanation}`);}
 lines.push('','## 全盘条件',...(c.globalSignals||[]).map(s=>`[${s.ruleId}] ${s.label}：${s.explanation}`),'','## 取用与边界',r.selection.note,r.relation,r.boundary);
 for(const [kind,label] of [['day','日干'],['hour','时干']]){const identity=r.selection[kind+'Identity'];if(identity)lines.push(`${label}真实天干${identity.real}；以${identity.position}定位；两者身份分别保留。`);}
 if(r.research)lines.push('','## 事项与环节',r.research.protocol.scope,...r.research.protocol.checks.map(x=>'- '+x),r.research.explanation);
 if(r.modernStudy){
  const m=r.modernStudy;lines.push('','## 分类取用研读',m.version,m.status,m.scope);
  if(m.protocol)lines.push(m.protocol.label,m.protocol.selection);
  for(const p of m.roles)lines.push(`${p.label}：${p.symbol} → ${p.palaceName}宫（${p.element}）；${p.basis}`);
  lines.push(...roleContextLines(m.roleContext));
  for(const x of m.relations)lines.push(x.text);
  for(const x of m.conditions)lines.push(`[${x.id}] ${x.met?'条件满足':'条件未满足'}：${x.label}；教材第${x.printedPage}页。${x.met?x.meaning:'不应用此条释义。'}`);
  if(m.timing){lines.push(m.timing.explanation,...m.timing.positions.map(x=>`${x.role}：${x.palaceName}宫，${x.region}`),...m.timing.movement);}
  if(m.timing?.version){
   const t=m.timing;lines.push('','### 应期条件分支快照',t.version,t.conditionalSummary,...timingMethodScopeLines(t.methodScope),...t.order.map(x=>'- '+x),...timingScaleLines(t.scale),...roleVoidLines(t.roleVoid),...instrumentTimingLines(t.instrumentTiming),...starDoorTimingLines(t.starDoorTiming));
   for(const c of t.checks)lines.push(`[${c.id}] ${c.met?'触发':'未触发'}：${c.name}；${c.fact}${c.met?'；若采用此法候选支'+c.candidates.join('、'):''} [${c.sourceId} 正文${c.printedPages.join('、')}页]`);
   for(const g of t.gates)lines.push(`${g.id} ${g.status}：${g.reason}`);
   for(const d of t.deferred)lines.push(`${d.name}：${d.reason}`);lines.push(t.boundary);
  }
  if(m.reading){lines.push('','### 分类条件核对',m.reading.version);for(const c of m.reading.checks)lines.push(`[${c.id}] ${c.met===null?'前提未齐':c.met?'条件触发':'未触发'}：${c.label}；${c.facts.join('；')} [${c.source.id} 正文${c.source.printedPage}页]`);lines.push(m.reading.boundary);}
  if(m.states){
   const s=m.states;lines.push('','### 逐宫状态快照',`${s.version} · ${s.monthGz}月，月支${s.monthBranch}属${s.monthElement}`,s.basis);
   for(const i of s.identities||[]){lines.push(`${i.roleLabel}：${i.palaceName}宫，真实干与定位仪分别核对。${i.note} [${i.sourceIds.join('/')}]`);for(const [label,v] of [['真实干',i.real],['定位仪',i.position]])lines.push(`${label}${v.stem}：五行月令${v.monthState}，月支十二状态${v.monthLife}；落宫${v.branchStates.map(x=>x.branch+'：'+x.state).join('、')}`);}
   for(const p of s.palaces){
    lines.push('',`${p.name}宫（${p.element}）五行季态${p.elementMonthState}`);
    for(const star of [p.star,p.companion].filter(Boolean))lines.push(`${star.name}：九星月令${star.monthState}，九星落宫${star.palaceState}${star.elementMonthState?'，星五行季态'+star.elementMonthState:''} [${star.sourceId}]`);
    lines.push(`${p.door.name}：五行季态${p.door.elementMonthState}，本节季态${p.door.publishedSeasonState||'未列齐'}；${p.door.relation.text}；本位月${p.door.nativeMonths.join('、')}，本月${p.door.nativeMonthMatched?'匹配':'未匹配'}。${p.door.note} [${p.door.sourceId}]`);
    for(const stem of p.stems)lines.push(`${stem.stem}（${stem.hosted?'随禽寄干':'天盘主干'}）：月支${stem.monthBranch}为${stem.monthLife}；落宫${stem.branchStates.map(x=>x.branch+'：'+x.state).join('、')} [${stem.sourceIds.join('/')}]`);
   }
   lines.push(s.boundary);
  }
  if(m.adverse){
   const a=m.adverse;lines.push('','### 常用凶格与例外快照',a.version,a.boundary);
   for(const g of a.global)lines.push(`${g.name}：${g.facts.join('；')}。${g.note} [SQ-ADVERSE 正文${g.source.printedPages.join('、')}页]`);
   for(const p of a.palaces)for(const g of p.groups)lines.push(`${p.name}宫 ${g.names.join(' / ')}：${g.facts.join('；')}。${g.exceptions.join('；')} ${g.note} [SQ-ADVERSE 正文${[...new Set(g.sourceRefs.flatMap(s=>s.printedPages))].join('、')}页]`);
   lines.push(...a.unresolved,a.coverage);
  }
  if(m.reading?.compounds)for(const c of m.reading.compounds)lines.push('','### 复合条件逐项核对',...compoundLines(c));
  if(m.reading?.synthesis)lines.push('','### 求职路径核对',...jobSynthesisLines(m.reading.synthesis));
  if(m.reading?.debt)lines.push('','### 借贷追讨分类汇总',...debtIntegrationLines(m.reading.debt));
  if(m.reading?.partner)lines.push('','### 合伙经营分类汇总',...partnerSynthesisLines(m.reading.partner));
  if(m.patterns){
   const s=m.patterns;lines.push('','### 十干组合与完整格局快照',s.version,s.basis);
   for(const g of s.global)lines.push(`${g.name}：${g.facts.join('、')}。${g.note} [${g.source.sectionId} 正文${g.source.printedPages.join('、')}页]`);
   for(const p of s.palaces){
    lines.push('',`${p.name}宫：${p.door}门、${p.spirit}${p.pressure?'；门迫':''}`);
    for(const h of p.stemConditions)lines.push(`${h.text}：${h.instrumentPunishment?'临本仪刑支宫'+(h.isChiefInstrument?'（本旬旬首仪）':'')+'；':''}${h.modernQiTomb?'主本三奇墓宫；':''}${h.qiPalaceControl?'受宫所克；':''}${h.qiEarthControls.map(e=>'遇'+e.text+'所克；').join('')}`);
    for(const x of p.pairs)lines.push(`${x.heaven.text} + ${x.earth.text}：${x.name}（${x.labelKind}）${x.aliases.length?'；又名'+x.aliases.join('、'):''}。${x.note} ${x.assessment}。${x.exceptions.join('；')} [${x.sourceRefs.map(r=>`${r.sectionId} 正文${r.printedPages.join('、')}页 / PDF${r.pdfPages.join('、')}页`).join('；')}]`);
    for(const g of p.groups)lines.push(`${g.names.join(' / ')}：${g.assessment}。依据${g.factText.join('、')}。${g.names.length>1?'同一组位置依据合并格名。':''}${g.pairIds.length?'与干叠共用依据，不重复累加。':''}${g.notes.join(' ')} ${g.exceptions.join('；')} [${g.sourceRefs.map(r=>`${r.sectionId} 正文${r.printedPages.join('、')}页`).join('；')}]`);
    for(const d of p.nineDun)lines.push(`${d.name}：${d.met?'条件齐备':'条件未齐'}。${d.variants.map((v,i)=>`取法${i+1}需${v.required.join('、')}；${v.missing.length?'尚缺'+v.missing.join('、'):'已齐'}`).join(' / ')}`);
    lines.push(...p.limitations);
   }
   lines.push(s.coverage,s.boundary);
  }
  lines.push('','### 创建报告时保存的现代教材选页');
  for(const s of m.reference.sources)lines.push(`${s.id} ${s.author}《${s.title}》；${s.publisher}，${s.edition}；ISBN ${s.isbn}`,`原文件SHA-256 ${s.sha256}`,s.note,s.catalog||s.copyUrl);
  for(const s of m.reference.sections)lines.push(`${s.id} ${s.title}：正文${s.printedPages.join('、')}页 / PDF ${s.pdfPages.join('、')}页。${s.decision}`);
  for(const c of m.reference.compatibility)lines.push(`${c.id} ${c.title}：${c.finding}${c.decision}`);
  lines.push(m.reference.boundary);
 }
 if(record?.feedback?.questionResults)lines.push('','## 逐题实际结果','以下为记录人提供的结果与凭证说明，不自动认定为预测命中或独立核查完成。',...record.feedback.questionResults.answers.flatMap(a=>['',`${a.index}. ${a.question}`,...criterionLines(r.questions[a.index-1]),`实际结果：${a.outcome}`,`核实日期：${a.observedOn||'未记录'}`,`发生日期：${a.occurredOn||'未记录'}`,`时间结果：${a.timing}`,`凭证或说明：${a.evidence||'未记录'}`]));
 if(record?.report){const review=reviewRuleAssessments(record);if(review.answers.length)lines.push('','## 当前原报告倾向与逐题结果核对',review.version,...review.answers.flatMap(a=>['',`${a.index}. ${a.question}`,...criterionLines(r.questions[a.index-1]),`待验证判断${a.prediction}；实际记录${a.actual}：${COMPARISON_LABELS[a.comparison]}`,`发生日期：${a.occurredOn||'未记录'}；原报告未预测应期`,...a.gates,`凭证说明：${a.evidence||'未记录'}`]),review.boundary);}
 if(record?.readings?.length)lines.push('','## 追加独立解读','原报告保留；以下自报撰写时间、本地导入时间与结果知情声明不构成外部可信时间或独立盲法证明。',JSON.stringify(record.readings,null,2));
 if(record?.readings?.length){const review=buildReadingComparison(record);lines.push('','## 当前逐题核对视图','本节由当前保存的解读与回访计算，未改写原报告或追加历史。请同时核验档案封存；本节不证明独立验证已完成。',review.version,...review.readings.flatMap(r=>['',`${r.reader} · ${r.id}`,...r.gates.map(g=>g.message),...r.answers.flatMap(a=>['',`${a.index}. ${a.question}`,`独立判断${a.prediction}；实际记录${a.actual}：${COMPARISON_LABELS[a.resultComparison]}`,`现实信息基线${a.baseline}：${COMPARISON_LABELS[a.baselineComparison]}`,`时间核对：${COMPARISON_LABELS[a.timingComparison]}${a.window?'；所报窗口'+a.window.from+'至'+a.window.to:''}${a.occurredOn?'；实际发生'+a.occurredOn:''}`,`核实日期：${a.observedOn||'未记录'}；非空逐题回访${a.feedbackRevisions}次`,...a.gates.map(g=>g.message),`凭证说明：${a.evidence||'未记录'}`,`行动改变：${a.actionChange.status}。${a.actionChange.note}`])]),review.boundary);}
 lines.push('','## 本地一致性封存',record?.seal?`SHA-256 ${record.seal.reportDigest}；封存时间 ${record.seal.sealedAt}${record.seal.legacy?'；旧版导入封存，不追认此前完整性':''}`:'旧版未封存，不追认历史完整性。','摘要用于本地一致性检查，不是第三方时间戳或不可篡改证明。','','## 追加回访历史',JSON.stringify(record?.events||[],null,2),'','## 当前反馈',JSON.stringify(record?.feedback||{},null,2),'','## 报告创建时的来源快照');
 lines.push(...sources.flatMap(s=>[`${s.id} ${s.title}`,s.url,s.use,'']));if(!sources.length)lines.push('此旧版报告未保存来源快照，不以当前版本的规则追溯替代。');
 lines.push('','## 报告创建时的书影核验');
 if(r.witnessSourcesSnapshot?.length){
  for(const s of r.witnessSourcesSnapshot)lines.push(`${s.id} ${s.title}`,s.filePage,`原PDF SHA-256 ${s.sha256}`,s.edition,'');
  const pages=new Map();
  for(const owner of [...(r.rulesSnapshot||[]),...(r.conflictsSnapshot||[])])for(const w of owner.witnesses||[]){if(!pages.has(w.id))pages.set(w.id,{w,owners:[]});pages.get(w.id).owners.push(owner.id);}
  for(const {w,owners} of pages.values()){const source=r.witnessSourcesSnapshot.find(s=>s.id===w.sourceId);lines.push(`[${w.id}] ${w.section}；${w.sourceId} PDF第${w.page}页；核对${w.checkedAt}`,`关联规则或异文：${owners.join('、')}`,w.transcripts.join('；'),w.note,`预览SHA-256 ${w.previewSha256}`,source?source.pdfUrl+'#page='+w.page:'历史快照缺少原PDF链接');}
  for(const conflict of r.conflictsSnapshot||[])lines.push('',`${conflict.id} ${conflict.name}`,conflict.observed,conflict.decision);
 }else lines.push('此历史报告未保存书影核验快照，不补入当前版本核验结果。');
 return lines.join('\n');
}
