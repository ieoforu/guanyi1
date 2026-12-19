// A navigation index over the existing review, not additional source rules.
// Keep question context, source premises, reference failures, unentered layers
// and product coverage separate. None of them is an event discriminator.
export function buildZiweiArgumentGaps({event,steps=[],methodArguments=[]}={}){
 const groups=[],unique=values=>[...new Set(values.filter(v=>typeof v==='string'&&v.trim()))];
 const group=(id,title,rows,boundary)=>{if(rows.length)groups.push({id,title,rows,boundary});};
 const context=[];
 if(event?.blockers?.length)context.push({id:'event-context',title:event.label,issues:unique(event.blockers).map(text=>({kind:'context',text}))});
 for(const s of event?.stageContexts||event?.studyStageContexts||[])if(s.blockers?.length)context.push({id:'stage:'+s.id,stageId:s.id,title:s.label,issues:unique(s.blockers).map(text=>({kind:'stage-context',text}))});
 group('context','本次问题、阶段与日期',context,'这里列的是本事件或本阶段的文字与浏览条件，不用另一事件的期限补齐。');
 const prerequisites=[],references=[],notStarted=[],unresolved=[];
 for(const step of steps)for(const e of step.entries){
  const row={id:e.id,findingId:e.id,title:e.title,methodId:e.methodId,methodTitle:e.methodTitle,stepId:step.id,stepTitle:step.title};
  if(e.pending?.length)prerequisites.push({...row,issues:e.pending.map(p=>({kind:'source-prerequisite',id:p.id,text:p.text}))});
  const issues=[];
  for(const c of e.sourceChecks||[])for(const text of unique(c.issues||[]))issues.push({kind:'source-reference',text,referenceId:c.referenceId||null,via:c.via,title:c.title});
  if(e.missingRefs?.length)issues.push({kind:'missing-reference',text:'部分引用尚未完整对应到本条事实、出处或引用角色。',referenceIds:[...e.missingRefs]});
  if(e.unresolvedFacts)issues.push({kind:'unresolved-fact',text:'本条引用中仍有明确待核的事实状态，其他已知原位分别保留。'});
  if(e.referenceStatus==='unreferenced')issues.push({kind:'unreferenced',text:'本条没有独立事实引用，不能把标题或解释文字当作已核依据。'});
  if(issues.length)references.push({...row,issues});
  if(e.referenceStatus==='not-started')notStarted.push({...row,issues:[{kind:'not-started',text:'当前尚未进入本层；这一层次状态与其他引用、条文前提分别核对。'}]});
  if(e.status==='held'&&!e.pending?.length&&!issues.length&&e.referenceStatus!=='not-started')unresolved.push({...row,issues:[{kind:'reading-held',text:'本条条文或位置状态仍待核，请展开原条目的采用范围与逐项检查。'}]});
 }
 group('prerequisites','本条仍待核的适用前提',prerequisites,'只保留原条目明确登记的必要前提；其他已核位置、另一资料或同源重复都不代为解除。');
 group('references','资料引用与原位对应',references,'引用定位、内容标识与本条角色分别核对。引用不足不抹去其他已知位置，也不自动说明条文前提成立。');
 group('not-started','尚未进入的运限',notStarted,'尚未进入、资料不足和未见某种结构分别保留。');
 group('reading-status','尚未核齐的条目状态',unresolved,'此处不补猜具体缺项；原条目的说明、位置与逐项状态保持原样。');
 const coverage=[];
 for(const m of methodArguments){
  const issues=[];
  if(m.sourceCoverage==='shared-only')issues.push({kind:'shared-only',text:'本资料在本题尚未接入专属主题条件，通用观察或位置关系不作为本题事件规则。'});
  for(const s of m.steps||[])if(s.status==='not-covered')issues.push({kind:'not-covered',stepId:s.id,text:`“${s.title}”在本资料当前视图中未列独立条目。`});
  if(issues.length)coverage.push({id:m.id,methodId:m.id,title:m.title,issues});
 }
 group('coverage','各资料当前未接入的范围',coverage,'这是观易当前的接入范围，不断言原文没有这些内容，也不要求不同作者采用同一观察顺序。共同盘面和另一资料不补作本资料规则。');
 group('event-rule','具体结果仍缺区分依据',[{id:'event-discriminator',title:event?.label||'本项事件',issues:[{kind:'event-rule',text:event?.reason||'现有有限条目尚未提供能排除其他具体结果的完整事件区分规则，结果保留未决。'}]}],'即使所列位置、引用和有限前提都可核对，仍不据此选定事件结果或发生年月。');
 return {status:'listed',groups,outcomeStatus:'unresolved',boundary:'这份清单只按原因定位现有待核与接入范围，不按数量评分、不累加结论强度，也不新增作者规则。各项仍可回到原条目核对。'};
}
