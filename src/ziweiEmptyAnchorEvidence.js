const canonicalRows=rows=>JSON.stringify(rows.map(s=>[s.group,s.name,s.sourceBranchIndex,s.brightness||'',s.mutagen||'']).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
const samePalace=(a,b)=>a&&a.name===b.name&&a.branch===b.branch&&a.branchIndex===b.branchIndex&&a.ganzhi===b.ganzhi;
function nativeRows(p){
 if(['majorStars','supportStars','adjectiveStars'].some(k=>!Array.isArray(p[k])))return null;
 return [['main',p.majorStars],['support',p.supportStars],['other',p.adjectiveStars]].flatMap(([group,ss])=>ss.map(s=>({group,name:s.name,sourceBranchIndex:p.branchIndex,brightness:s.brightness||'',mutagen:s.mutagen||''})));
}
// The current native frame and its existing source facts must support the
// reading. Never trust a cached empty-palace explanation from another frame.
export function buildZiweiEmptyAnchorEvidence(report,anchor,opposite){
 const r=report.structures?.find(p=>p.name===anchor.name)?.emptyReading,evidence=[],checks=[],missing=[];
 const held=reason=>({status:'held',reason,refs:[],evidence,checks,text:`${anchor.name}无十四主星，参照对宫${opposite.name}的已知原位；${reason}`,condition:{status:'held',requirements:[{id:'empty-anchor-scope',status:'held',text:reason}]},source:r?.source||null});
 if(!r||!samePalace(r.target,anchor)||!samePalace(r.reference,opposite)||!Array.isArray(r.own)||!Array.isArray(r.borrowed))return held(r?.reason||'当前空宫细读与主宫、对宫或完整参照资料不对应，暂缓合读。');
 const own=nativeRows(anchor),borrowed=nativeRows(opposite);
 if(!own||!borrowed||canonicalRows(own)!==canonicalRows(r.own)||canonicalRows(borrowed)!==canonicalRows(r.borrowed)||r.own.some(s=>!samePalace(s.origin,anchor)||s.nativeId!==`wang:star:${anchor.branchIndex}:${s.name}`)||r.borrowed.some(s=>!samePalace(s.origin,opposite)||s.nativeId!==`wang:star:${opposite.branchIndex}:${s.name}`))return held('空宫细读中的星曜、庙旺或生年四化与当前两宫原位不对应，先重新核对。');
 const refs=[],sources=report.sourceReview?.evidence||[];
 for(const [role,rows]of [['空宫主宫的本有条件',r.own],['空宫主宫的对宫完整星系参照',r.borrowed]])for(const s of rows){
  const hits=sources.filter(e=>e.id===s.nativeId),validFact=e=>{const f=e?.fact;return f?.scope==='natal-source-review'&&f.name===s.name&&f.branchIndex===s.sourceBranchIndex&&f.palace===s.sourcePalace&&f.ganzhi===s.origin.ganzhi&&(f.brightness||'')===(s.brightness||'')&&(f.mutagen||'')===(s.mutagen||'')&&e.source?.url===r.source?.url&&(e.source?.sha256||'')===(r.source?.sha256||'')&&typeof e.source?.title==='string';};
  // Multiple chapters may cite one unchanged physical fact. Coalesce only
  // compatible facts from the same file/version; conflicting duplicates hold.
  const valid=hits.length>0&&hits.every(validFact),rank=e=>JSON.stringify(e.source.pages)==='[116,117,118]'?'0':e.source.pages?.includes(116)?'1':'2',ordered=valid?[...hits].sort((a,b)=>(rank(a)+JSON.stringify(a.source)).localeCompare(rank(b)+JSON.stringify(b.source))):[],e=ordered[0];
  if(!valid){missing.push(s.nativeId);checks.push({id:'missing:'+s.nativeId,text:`${s.name}原位${s.sourcePalace}的引用资料仍待核。`});continue;}
  evidence.push({...e,roles:[role]});refs.push(e.id);checks.push({id:e.id,text:`${role}：${s.name}原在${s.sourcePalace}（${s.sourceBranch}）${s.mutagen?'，生年化'+s.mutagen:''}；星曜不移动。`});
 }
 const combinations=[];
 for(const c of r.combinations||[]){
  if(!samePalace(c.origin,opposite)||!Array.isArray(c.stars)||typeof c.source?.url!=='string'){missing.push('combination:'+c.id);continue;}
  const members=r.borrowed.filter(s=>s.group==='main'&&c.stars.includes(s.name));
  if(members.length!==c.stars.length||members.some(s=>!refs.includes(s.nativeId))){missing.push('combination:'+c.id);continue;}
  const id=`empty-combination:${anchor.branchIndex}:${opposite.branchIndex}:${c.id}`,text=`${c.name}原在${opposite.name}（${opposite.ganzhi}），作为${anchor.name}的对宫参照，不改称本宫原位同宫。`;
  evidence.push({id,text,source:c.source,roles:['空宫主宫采用的对宫星系基础说明'],fact:{scope:'natal-reference-combination',status:'ready',target:{name:anchor.name,branchIndex:anchor.branchIndex,ganzhi:anchor.ganzhi},origin:c.origin,combinationId:c.id,stars:[...c.stars],memberIds:members.map(s=>s.nativeId),relationship:'opposite-reference'}});refs.push(id);combinations.push(c);
 }
 const requirements=missing.map(id=>({id:'empty-anchor:'+id,status:'held',text:'完整空宫阅读的原位或星系引用不足：'+id}));
 if(r.status!=='ready')requirements.push({id:'empty-anchor-reading',status:'held',text:r.reason||'空宫参照的组合条件尚待核。'});
 const ownText=r.own.length?'本宫已有'+r.own.map(s=>s.name).join('、')+'继续保留。':'本清单未列本宫其他星曜。';
 const combinationNote=combinations.length?`下列${combinations.map(c=>c.name).join('、')}原在${opposite.name}，作为${anchor.name}的参照阅读；不改称${anchor.name}原位同宫。`:(r.combinations||[]).length?'对宫组合的原位或引用尚待核，先保留已核星曜。':r.combinationNote;
 return {status:requirements.length?'held':'ready',refs:[...new Set(refs)],evidence,checks,source:r.source,qualification:r.boundary+' 主宫衔接及组合基础象意由观易组织，不称为指定作者完整事件判法。',
  condition:{status:requirements.length?'held':'ready',readingStatus:r.status,target:r.target,reference:r.reference,own:r.own.map(s=>({name:s.name,group:s.group,origin:s.origin,nativeId:s.nativeId})),borrowed:r.borrowed.map(s=>({name:s.name,group:s.group,origin:s.origin,nativeId:s.nativeId})),combinations:combinations.map(c=>({id:c.id,origin:c.origin,stars:c.stars})),missingFacts:[...new Set(missing)],requirements},
  text:`${anchor.name}无十四主星，参照对宫${opposite.name}（${opposite.ganzhi}）的${opposite.majorStars.map(s=>s.name).join('、')}；${ownText}${combinationNote}${combinations.map(c=>'参照星系'+c.name+'的基础象意：'+c.interpretation).join('')}${requirements.length?'部分原位或说明条件仍待核，已知事实单独保留。':''}`};
}
