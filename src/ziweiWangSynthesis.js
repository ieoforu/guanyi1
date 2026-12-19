import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {reviewWangFlanking,WANG_FLANKING_SOURCE} from './ziweiWangFlanking.js';
import {reviewWangBorrowing,WANG_BORROWING_SOURCE} from './ziweiWangBorrowing.js';
import {reviewWangPairs,WANG_PAIR_SOURCE} from './ziweiWangPairs.js';
import {reviewWangReferencedPairs,WANG_REFERENCED_PAIR_SOURCE,wangReferencedPairMemberText} from './ziweiWangReferencedPairs.js';
export function buildZiweiWangSynthesis(candidate,branchIndex){
 const chart=candidate?.chart,borrowing=reviewWangBorrowing(chart,branchIndex),pairs=reviewWangPairs(chart,branchIndex),evidence=new Map(),findings=[];
 const roleScope=createZiweiRoleScope(),push=f=>findings.push(roleScope.finish({coverageKind:'method-common',...f}));
 const ref=(s,role,source)=>{
  const branch=s.sourceBranchIndex??s.branchIndex,p=chart.palaces.find(p=>p.branchIndex===branch),star=[...(p.majorStars||[]),...(p.supportStars||[]),...(p.adjectiveStars||[])].find(x=>x.name===s.name),id=`wang:star:${branch}:${s.name}`;
  if(!evidence.has(id))evidence.set(id,{id,text:`${s.name}${star?.brightness?'〔'+star.brightness+'〕':''}${star?.mutagen?'化'+star.mutagen:''}，原位${p.name}（${p.ganzhi}）`,source,roles:[],fact:{scope:'natal-source-review',name:s.name,branchIndex:branch,palace:p.name,ganzhi:p.ganzhi,brightness:star?.brightness||'',mutagen:star?.mutagen||''}});
  const row=evidence.get(id);if(!row.roles.includes(role))row.roles.push(role);roleScope.record(id,role);return id;
 };
 const base={id:'source:wang:borrowing',title:'三方四正中的空宫逐宫参照',source:WANG_BORROWING_SOURCE};
 if(borrowing.status==='held')push({...base,status:'held',text:borrowing.reason,refs:[],qualification:'星曜清单不足，不以部分资料补出完整对宫参照。'});
 else{
  const empty=borrowing.rows.filter(r=>r.empty),held=borrowing.rows.some(r=>r.status==='held');
  const refs=borrowing.evidence.map(s=>{let id;for(const r of s.routes)id=ref(s,`${r.targetPalace}的${r.kind==='own'?'本宫原位':'对宫参照'}`,WANG_BORROWING_SOURCE);return id;});
  push({...base,status:held?'held':'ready',refs:[...new Set(refs)],text:empty.length?`本主题四正范围内，${empty.map(r=>r.target.name).join('、')}无十四主星，逐宫核对其对宫完整已排星系；参照星仍保留原位。${held?'有对宫主星资料不齐，相关参照待核。':''}`:'本主题四正范围内四宫均有十四主星，不启动空宫对宫参照；各宫本有星曜分别保留。',
   condition:{anchor:branchIndex,sourceUrl:WANG_BORROWING_SOURCE.url,pages:WANG_BORROWING_SOURCE.pages,rows:borrowing.rows.map(r=>({relation:r.relation,target:r.target,empty:r.empty,status:r.status,reference:r.reference,borrowed:r.borrowed.map(s=>({name:s.name,branchIndex:s.sourceBranchIndex,group:s.group}))}))},
   checks:borrowing.rows.map(r=>({id:String(r.target.branchIndex),text:`${r.relation}${r.target.name}（${r.target.ganzhi}）：${r.empty?`${r.status==='held'?'对宫主星待核':'参照'+r.reference.name+'（'+r.reference.ganzhi+'）'}；本有${r.own.map(s=>s.name).join('、')||'未列星曜'}；对宫参照${r.borrowed.map(s=>s.name).join('、')||'未列入'}`:'有主星，保留本有星曜，不借入对宫'}`})),qualification:borrowing.boundary});
 }
 const pairBase={id:'source:wang:pairs',title:'对星按原位关系核对',source:WANG_PAIR_SOURCE};
 if(pairs.status==='held')push({...pairBase,status:'held',text:pairs.reason,refs:[],qualification:'位置资料不足，不作成对或不成对的判断。'});
 else{
  const held=pairs.rows.filter(r=>r.status==='held');
  push({...pairBase,status:held.length?'held':'ready',refs:[...new Set(pairs.matches.flatMap(r=>r.members.map(s=>ref(s,r.stars.join('、')+' · '+r.label,WANG_PAIR_SOURCE))))],
   text:pairs.matches.length?`当前符合已核位置关系：${pairs.matches.map(r=>r.stars.join('、')+'（'+r.label+'）').join('；')}。${held.length?'另有星曜位置待核。':''}`:held.length?'部分星曜缺失或重复，不能判断所有对星关系。':'已核的十七组对星未在本主题主宫及四正范围形成已核的位置关系，不由此否定主题或其他组合。',
   condition:{anchor:branchIndex,sourceUrl:WANG_PAIR_SOURCE.url,pages:WANG_PAIR_SOURCE.pages,nameBasis:pairs.nameBasis,anchorTrineBasis:pairs.anchorTrineBasis,rows:pairs.rows.map(r=>({id:r.id,status:r.status,relation:r.relation,members:r.members.map(s=>({name:s.name,branchIndex:s.branchIndex,offset:s.offset,palace:s.palace}))}))},
   checks:pairs.rows.map(r=>({id:r.id,text:`${r.stars.join('、')}：${r.members.map(s=>s.name+'在'+s.palace+'（'+s.branch+'）').join('；')}。${r.label||r.reason}${r.id==='天福-天寿'?' '+pairs.nameBasis.note:''}${r.relationBasis?' '+r.relationBasis.note:''}`})),qualification:pairs.boundary+' '+pairs.nameBasis.note});
 }
 const referenced=reviewWangReferencedPairs(chart,branchIndex),referenceBase={id:'source:wang:referenced-pairs',title:'借星后，复查对星进入范围的路径',source:WANG_REFERENCED_PAIR_SOURCE};
 if(referenced.status==='held')push({...referenceBase,status:'held',text:referenced.reason,refs:[],qualification:referenced.boundary});
 else{
  const refs=[];
  for(const pair of referenced.rows)for(const s of pair.members.filter(s=>s.routes.length)){
   refs.push(ref(s,pair.stars.join('、')+'的参照阅读原位',WANG_REFERENCED_PAIR_SOURCE));
   for(const route of s.routes){
    // A unique native star has at most one own and one opposite-reference route
    // into this quartet. Keep the route identity stable when its landing changes.
    const id=`wang:pair-route:${s.name}:${route.kind}`,role=pair.stars.join('、')+' · '+(route.kind==='own'?'本有进入':'空宫参照进入');
    if(!evidence.has(id))evidence.set(id,{id,text:wangReferencedPairMemberText({...s,routes:[route]}),source:WANG_REFERENCED_PAIR_SOURCE,roles:[],fact:{scope:'natal-reference-pair-route',status:'ready',star:s.name,origin:{name:s.sourcePalace,branch:s.sourceBranch,branchIndex:s.sourceBranchIndex},kind:route.kind,relation:route.relation,target:{...route.target}}});
    const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);refs.push(id);
   }
  }
  const via=referenced.present.filter(r=>r.requiresReference);
  push({...referenceBase,status:referenced.complete?'ready':'held',refs:[...new Set(refs)],text:referenced.present.length?`逐宫完整参照后，两星进入同一阅读四正的有${referenced.present.map(r=>r.stars.join('、')).join('；')}。${via.length?'其中'+via.map(r=>r.stars.join('、')).join('；')+'需要空宫参照路径。':'本项已见的两星均有本有原位进入。'}${referenced.complete?'':'部分成员或参照条件待核，已知路径继续保留。'}`:referenced.complete?'完整参照后，本次未见名录中的两星同时进入阅读四正；不把未见扩大为主题没有支持。':'成员或参照条件尚不齐备，不把资料不足当作未见对星。',
   condition:{anchor:branchIndex,borrowingComplete:referenced.borrowingComplete,examplePairIds:[...referenced.examplePairIds],rows:referenced.rows.map(r=>({id:r.id,status:r.status,nativePresent:r.nativePresent,requiresReference:r.requiresReference,nativeRelation:r.nativeRelation,exampleListed:r.exampleListed,missingStars:r.missingStars,duplicateStars:r.duplicateStars,members:r.members}))},
   checks:referenced.rows.map(r=>({id:r.id,text:`${r.stars.join('、')}${r.exampleListed?'〔第124页例题列及〕':''}：${r.members.map(wangReferencedPairMemberText).join('；')||'成员位置待核'}。${r.reason}${r.nativeLabel?' 原位关系为'+r.nativeLabel+'。':''}`})),qualification:referenced.boundary});
 }
 const flank=reviewWangFlanking(chart,branchIndex),flankBase={id:'source:wang:flanking',title:'两侧邻宫的相夹位置另核',source:WANG_FLANKING_SOURCE,qualification:flank.boundary};
 if(flank.status==='held')push({...flankBase,status:'held',text:flank.reason,refs:[]});
 else{
  const refs=[];
  for(const side of flank.sides){
   const p=chart.palaces.find(p=>p.branchIndex===side.branchIndex),id=`wang:palace:${p.branchIndex}`,role='相夹观察的'+side.label;
   if(!evidence.has(id))evidence.set(id,{id,text:`${p.name}（${p.ganzhi}）`,source:WANG_FLANKING_SOURCE,roles:[],fact:{scope:'natal-source-palace',name:p.name,index:p.index,branchIndex:p.branchIndex,ganzhi:p.ganzhi}});
   const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role);refs.push(id);
   for(const s of side.stars)refs.push(ref(s,role+'的本命原位星曜',WANG_FLANKING_SOURCE));
  }
  push({...flankBase,status:flank.status==='ready'?'ready':'held',refs:[...new Set(refs)],text:`以${flank.anchor.name}（${flank.anchor.branch}）为本宫，单独查看前后两座邻宫。${flank.matches.length?'名录中符合相夹位置的有'+flank.matches.map(r=>r.stars.join('、')).join('；')+'。':flank.status==='ready'?'本次对星名录未见两星分居两侧；名录之外的星曜关系不在此结论范围。':'部分清单或原位待核，不能作全部未见相夹的结论。'}`,
   condition:{anchor:branchIndex,scope:'natal',sides:flank.sides,rows:flank.rows},checks:flank.rows.map(r=>({id:r.id,text:r.stars.join('、')+'：'+r.members.map(s=>s.name+'在'+s.palace+'（'+s.branch+'）').join('；')+'。'+r.reason}))});
 }
 return {findings,evidence:[...evidence.values()]};
}
