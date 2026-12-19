import {buildZiweiMethodViews} from './ziweiMethodViews.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
import {buildZiweiEmptyAnchorEvidence} from './ziweiEmptyAnchorEvidence.js';
const unique=a=>[...new Set(a)];
const starSource={title:'紫微研习社 · 辅星基础象意',url:'https://docs.iztro.com/learn/minor-star'};
const majorSource={title:'紫微研习社 · 主星基础象意',url:'https://docs.iztro.com/learn/major-star'};
const fourSource={title:'紫微研习社 · 四化',url:'https://docs.iztro.com/learn/mutagen'};
export function synthesizeZiweiTopic(report,layers,candidateCount=1){
 const held=reason=>({status:'held',reason,findings:[],evidence:[]});
 if(!report?.topic||report.topic.id!==layers?.topic?.id||!Array.isArray(layers.scopes)||!layers.scopes.length||!report.anchorReading?.readingAngle)return held('主题资料与分层资料不对应或不足，暂不生成综合阅读。');
 const anchor=report.facts?.[0],quad=[anchor,...(report.surrounding||[])];
 if(quad.length!==4||new Set(quad.map(p=>p?.branchIndex)).size!==4||quad.some(p=>!p||!Array.isArray(p.majorStars)||!Array.isArray(p.supportStars)))return held('主题主宫或三方四正资料不足，暂不生成综合阅读。');
 const evidence=new Map(),findings=[];
 const roleScope=createZiweiRoleScope(),push=(...rows)=>{for(const f of rows)findings.push(roleScope.finish(f));};
 const add=(id,text,source,role,fact)=>{if(!evidence.has(id))evidence.set(id,{id,text,source,roles:[],fact});const e=evidence.get(id);if(role&&!e.roles.includes(role))e.roles.push(role);roleScope.record(id,role,source);return id;};
 const starFact=(p,s,relation,role)=>add(`natal:${p.branchIndex}:${s.name}`,`${s.name}${s.brightness?'〔'+s.brightness+'〕':''}${s.mutagen?'化'+s.mutagen:''}，原位${p.name}（${p.ganzhi}） · ${relation}`,s.type==='major'?majorSource:starSource,role,{scope:'natal',star:s.name,brightness:s.brightness||'',mutagen:s.mutagen||'',palace:p.name,ganzhi:p.ganzhi,branchIndex:p.branchIndex,relation});
 const first=report.structures?.find(p=>p.name===anchor.name),empty=!anchor.majorStars.length,opposite=quad[3];
 const anchorRefs=anchor.majorStars.map(s=>starFact(anchor,s,'本宫','主宫星系'));
 const emptyAnchor=empty?buildZiweiEmptyAnchorEvidence(report,anchor,opposite):null;
 if(empty){for(const e of emptyAnchor.evidence)for(const role of e.roles)add(e.id,e.text,e.source,role,e.fact);anchorRefs.push(...emptyAnchor.refs);if(!anchorRefs.length)for(const s of opposite.majorStars)anchorRefs.push(starFact(opposite,s,'对宫参照，星曜不移动','空宫参照资料待核时保留的已知主星'));}
 push({id:'anchor',title:'先确定主题主宫怎样读',status:empty?emptyAnchor.status:'ready',
  condition:{empty,combination:first?.combination?.id||null,anchor:{name:anchor.name,branchIndex:anchor.branchIndex,ganzhi:anchor.ganzhi},...(empty?{emptyReference:emptyAnchor.condition}:{})},
  text:empty?emptyAnchor.text:first?.combination?`${anchor.name}的${first.combination.name}位置成立，可从这一组合的基础象意理解：${first.combination.interpretation}`:report.anchorReading.readingAngle,
  refs:anchorRefs,checks:emptyAnchor?.checks||[],source:empty?emptyAnchor.source:first?.combination?.source||null,qualification:empty?'对宫参照不等于原位同宫，也不把同一星曜经多条路径出现当成增强。 '+(emptyAnchor.qualification||emptyAnchor.reason):anchor.majorStars.length>1&&!first?.combination?'本次未采用已登记的同宫组合说明，不能把各单星解释相加后当作完整结论。':'星系位置提供阅读起点，事件解释仍需完整条件。'});
 const supports=[],constraints=[];
 quad.forEach((p,i)=>{for(const s of [...p.majorStars,...p.supportStars]){
  const relation=['本宫','三合','三合','对宫'][i];
  if(s.type==='soft'||['禄存','天马'].includes(s.name))supports.push(starFact(p,s,relation,'辅助或资源'));
  if(s.type==='tough'||s.mutagen==='忌')constraints.push(starFact(p,s,relation,'制约或牵挂'));
 }});
 push({id:'balance',title:'辅助与制约放在同一范围里',status:'ready',refs:unique([...supports,...constraints]),
  text:supports.length&&constraints.length?'主题主宫的三方四正同时有辅助或资源信息，也有制约或牵挂。它们说明不同方面，不能按星曜数量相减。':supports.length?'本范围见辅助或资源信息；未见本次检查的煞曜或生年忌，不等于主题的其他条件都已满足。':constraints.length?'本范围见制约或牵挂信息；未见本次检查的辅助星，不等于主题缺少现实支持。':'本范围未见本组辅助及制约标记，仍须结合主星和其他宫位。',
  condition:{quartet:quad.map(p=>({name:p.name,branchIndex:p.branchIndex,ganzhi:p.ganzhi}))},
  qualification:'同一星曜可同时有辅助性质与化忌标记，以下保留两种身份、原位只列一次。这里只检查主宫及三方四正，不扩大为所有主题宫位的共同条件。'});
 const fourFact=r=>add(`four:${r.layerKey}:${r.star}`,`${r.layerName}${r.star}化${r.kind}：本命${r.palace}（${r.branch}）${r.layerPalace?'／'+r.layerName+r.layerPalace:''} · ${r.relevanceLabel}`,fourSource,'分层四化',{scope:r.layerKey,layerName:r.layerName,star:r.star,kind:r.kind,palace:r.palace,branchIndex:r.branchIndex,layerPalace:r.layerPalace||null,natalRelevant:r.natalRelevant,layerRelevant:r.layerRelevant});
 for(const s of layers.scopes||[]){
  const ready=s.status==='ready',focus=s.focus||[],effects=unique(focus.map(r=>r.effect).filter(Boolean));
  push({id:`layer:${s.key}`,title:`${s.name}这一层提供什么线索`,status:ready?'ready':s.status==='not-started'?'not-started':'held',refs:ready?focus.map(fourFact):[],
   condition:{scope:s.key,name:s.name,ganzhi:s.ganzhi||'',landing:s.landing||null,themePalaces:s.themePalaces||[]},
   text:ready?effects.length?`按所列四化的基础象意，可分别观察${effects.join('、')}。`:'本层四化未直接落入所列主题入口，不据此认定该主题没有变化。':s.reason,
   qualification:ready?focus.some(r=>r.natalRelevant&&r.layerRelevant)?'有同一四化同时对应本命及本层主题宫名，仍只保留一项原始依据。':'本命宫名与本层宫名分别说明，不能以一个时间层替代其他层。':'资料不足或尚未进入本层，不能作为“未见联系”的反向依据。'});
 }
 for(const r of layers.interactions||[])push({id:`interaction:${r.type}:${r.facts.map(f=>f.layerKey+':'+f.star+':'+f.kind).sort().join('|')}`,title:r.title,status:'ready',text:r.text,refs:r.facts.map(fourFact),qualification:'这组并存关系保留各层身份，不据此选定一个吉凶结果或发生月份。'});
 if(report.sourceReview){
  const review=report.sourceReview;
  for(const e of review.evidence){for(const role of e.roles)add(e.id,e.text,e.source,role,e.fact);}
  push(...review.findings.map(f=>f.linkAnchor?{...f,refs:unique([...anchorRefs,...f.refs]),referenceRoles:{...findings.find(t=>t.id==='anchor').referenceRoles,...f.referenceRoles},referenceSources:{...findings.find(t=>t.id==='anchor').referenceSources,...f.referenceSources}}:f));
  if(report.topic.id==='career'){
  const direct=review.findings.filter(f=>['source:career:lu','source:career:power','source:career:ke','source:career:ji'].includes(f.id)),complete=direct.length===4&&direct.every(f=>f.status==='ready');
  const links=direct.flatMap(f=>f.refs.map(id=>evidence.get(id))).filter(Boolean);
  const original=[...evidence.values()].filter(e=>e.fact?.scope==='natal'&&links.some(l=>l.fact.star===e.fact.star&&l.fact.toBranchIndex===e.fact.branchIndex));
  push({id:'source:career:integration',title:'把星系、飞化与年月放回各自条件',coverageKind:'product-organization',status:complete?'ready':'held',refs:unique([...anchorRefs,...direct.flatMap(f=>f.refs),...original.map(e=>e.id)]),
   referenceRoles:{...findings.find(f=>f.id==='anchor').referenceRoles,...Object.fromEntries(original.map(e=>[e.id,['原位与宫干承化对应']])),...Object.fromEntries(direct.flatMap(f=>Object.entries(f.referenceRoles||{})))},
   referenceSources:{...Object.fromEntries(original.map(e=>[e.id,e.source])),...findings.find(f=>f.id==='anchor').referenceSources,...Object.fromEntries(direct.flatMap(f=>Object.entries(f.referenceSources||{})))},
   text:`${anchor.name}${empty?'为空宫，先参照对宫星系':'的主星结构提供本主题起点'}；${links.map(e=>`${e.fact.star}化${e.fact.kind}从官禄联系${e.fact.to}`).join('；')||'宫干联系待核'}。这些联系与上方本命、阶段、流年、流月分别核对，不能以一条宫干联系代替时间层次。${complete?'':'源文或资料尚有待核，本段不形成完整合读。'}`,
   condition:{framework:'guanyi-source-separated',sourceConditions:direct.map(f=>({id:f.id,status:f.status,condition:f.condition||null})),linkedNatalEvidence:original.map(e=>e.id)},
   qualification:'这一衔接顺序是观易的阅读组织，不是新核定的作者组合规则。同一承化星的原位、软件四化和网页表宫干飞化是不同计算身份，不能相加成强弱或重复事件证据；单条传统象意不确定职业结果。 '+review.basis});
  }
 }
 const evidenceRows=[...evidence.values()];
 return {status:findings.some(f=>f.status!=='ready')?'partial':'ready',findings,evidence:evidenceRows,methods:buildZiweiMethodViews(findings,evidenceRows),flowMethodReview:report.flowMethodReview||null,transformationScopeReview:report.transformationScopeReview||null,
  candidateNote:candidateCount>1?'当前综合阅读只针对已选候选；其余候选须用上方敏感性及全年分段另外核对，不以多数一致替代输入确认。':'当前阅读针对已选出生资料与排盘口径。',
  boundary:'这是观易对已算事实与基础象意的组织，不等于某作者完整事件推断。具体事件、程度及应期缺少区分规则时保留未决。'};
}
