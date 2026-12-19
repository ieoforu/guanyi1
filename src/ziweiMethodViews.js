import {ziweiSourceIdentity,ziweiSourceRequirements,ziweiSourceCitationIssues,ziweiSourceSafeUrl} from './ziweiSourceIdentity.js';
import {isZiweiProductOrganization} from './ziweiReadingAttribution.js';
const specs=[
 {id:'wang-reference',prefix:'source:wang:',title:'指定王氏文献 · 本命与分层位置核对',identity:'按条目分别核对本题引用的王氏相关资料。作者署名不代替文件、版本及适用范围核定；实际采用的资料见下方清单，完整中州体系仍未核定。',coverage:'空宫完整星系参照、十七组对星的原位关系及两侧邻宫的相夹位置。',missing:'本视图尚未形成所引资料的完整综合取舍、年度/月度事件及例外规则。'},
 {id:'zhang-reference',prefixes:['source:self:','source:career:','source:romance:','source:move:','source:study:','source:home:','source:family:','source:money:','source:business:','source:feixing:timing:','source:feixing:relation:'],title:'张世贤课件 · 飞星条件核对',identity:'张世贤网页的梁氏飞星教学条件，另按网页十干表计算；不能等同梁若瑜出版体系全文。',coverage:'已接入的事业四化、关系双起点、迁移禄忌、父母宫禄科学习关联、田宅禄科与置产选宫及有限禄转忌条件。',missing:'本视图尚未核齐完整追忌、体用取舍及年度/月度事件判法。'},
];
export function identifyZiweiMethod(id){return specs.find(s=>(s.prefixes||[s.prefix]).some(p=>id.startsWith(p)))?.id||'shared';}

// This inventory describes citations actually used by this view. Grouping
// labels at one URL never establishes a print edition or adds event support.
export function buildZiweiMethodSourceInventory(findings=[],evidence=[]){
 const entries=new Map(),citationRows=new Map(),citations=[],missing=[],byId=new Map();for(const e of evidence.filter(e=>e?.id)){if(!byId.has(e.id))byId.set(e.id,[]);byId.get(e.id).push(e);}
 for(const f of findings){
  const use={findingId:f.id,title:f.title||'阅读标题待核',status:f.status,...(isZiweiProductOrganization(f)?{productOrganization:true}:{})};
  if(f.source)citations.push({source:f.source,...use,via:'finding',referenceId:null});
  for(const id of f.refs||[]){const es=byId.get(id)||[],source=Object.hasOwn(f.referenceSources||{},id)?f.referenceSources[id]:es[0]?.source;if(es.length===1&&source)citations.push({source,...use,via:'evidence',referenceId:id});else{missing.push({findingId:f.id,title:use.title,referenceId:id,reason:es.length>1?'同一依据标识重复，不能任选其中一份来源。':f.referenceBindingIssues?.find(c=>c.referenceId===id)?.reason||'所引用的依据或来源缺失。'});if(es.length>1)for(const e of es)if(e.source)citations.push({source:e.source,...use,via:'evidence',referenceId:id,ambiguous:true});}}
  if(!f.source&&!(f.refs||[]).length)missing.push({findingId:f.id,title:use.title,referenceId:null,reason:'本条尚无可列出的出处。'});
 }
 const requirements=ziweiSourceRequirements(citations.map(c=>c.source));
 for(const [i,c] of citations.entries()){
  const s=c.source,{id}=ziweiSourceIdentity(s),issues=ziweiSourceCitationIssues(s,requirements),safeUrl=ziweiSourceSafeUrl(s);
  const key=id.url?JSON.stringify([id.url,id.sha256||null,id.version||null]):'missing-url:'+i;
  if(!entries.has(key))entries.set(key,{id:key,url:id.url||null,safeUrl,sha256:id.sha256||null,version:id.version||null,titles:[],citations:[],findingIds:[],roles:[],issues:[],identityStatus:'link-only'});
  const e=entries.get(key),title=typeof s.title==='string'&&s.title.trim()?s.title.trim():'来源标题待核',locator=typeof s.locator==='string'?s.locator:'',pages=Array.isArray(s.pages)?s.pages.filter(p=>Number.isInteger(p)&&p>0):[],identity=typeof s.identity==='string'?s.identity:'';
  if(!e.titles.includes(title))e.titles.push(title);if(!e.findingIds.includes(c.findingId))e.findingIds.push(c.findingId);if(!e.roles.includes(c.via))e.roles.push(c.via);
  const cite={title,locator,pages,identity},signature=JSON.stringify(cite);
  if(!citationRows.has(key))citationRows.set(key,new Map());
  const index=citationRows.get(key);let row=index.get(signature);
  if(!row){row={citation:{...cite,uses:[]},useKeys:new Set()};index.set(signature,row);e.citations.push(row.citation);}
  const use={findingId:c.findingId,title:c.title,status:c.status,via:c.via,referenceId:c.referenceId,ambiguous:!!c.ambiguous,...(c.productOrganization?{productOrganization:true}:{})};
  const useKey=JSON.stringify(use);if(!row.useKeys.has(useKey)){row.useKeys.add(useKey);row.citation.uses.push(use);}
  e.issues=[...new Set([...e.issues,...issues])];
  e.identityStatus=e.issues.length?'held':e.sha256||e.version?'declared':'link-only';
 }
 const sources=[...entries.values()].map(e=>({...e,title:e.titles[0],identityNote:e.identityStatus==='held'?'部分出处或内容标识仍待核，不据此认定版本一致。':e.identityStatus==='declared'?'按已登记的链接及内容标识分别列出；出版版次仍须另核。':'仅按同一链接归列，不由链接或标题确认内容版本。'}));
 return {sources,missing,status:missing.length||sources.some(s=>s.identityStatus==='held')?'held':sources.length?'listed':'empty',note:'以下只列本视图实际引用的条目出处与依据出处。同链接下不同已登记 SHA-256 或版本分别保留；章节标签共用链接不等于多份独立资料，也不增加事件可信度。'};
}
export function buildZiweiMethodViews(findings,evidence){
 return specs.map(s=>{
  const items=findings.filter(f=>identifyZiweiMethod(f.id)===s.id),refs=new Set(items.flatMap(f=>f.refs)),known=items.filter(f=>f.status==='ready'),held=items.filter(f=>!['ready','not-started'].includes(f.status)),notStarted=items.filter(f=>f.status==='not-started');
  const organization=items.filter(isZiweiProductOrganization),sourceItems=items.filter(f=>!isZiweiProductOrganization(f));
  const onlyCommon=items.length>0&&sourceItems.every(f=>f.coverageKind==='method-common');
  const commonNote=onlyCommon?(sourceItems.length?'本主题仅接入通用位置关系，专属组合取舍与事件规则待核。':'本主题只保留观易衔接整理，尚无本资料独立条目或专属规则。'):'';
  const inventory=buildZiweiMethodSourceInventory(items,evidence);
  return {id:s.id,title:s.title,identity:s.identity,sources:inventory.sources,sourceIdentityStatus:inventory.status,sourceInventoryNote:inventory.note,missingSources:inventory.missing,onlyCommon,coverage:items.length?(onlyCommon?(sourceItems.length?'仅通用位置关系：':'仅观易衔接整理：'):'')+items.map(f=>(isZiweiProductOrganization(f)?'观易衔接：':'')+f.title).join('、'):'该主题尚未接入本资料的专属主题条件。',status:!items.length?'not-covered':held.length||inventory.status==='held'?'partial':onlyCommon?'shared-only':'limited-ready',findingIds:items.map(f=>f.id),evidenceIds:evidence.filter(e=>refs.has(e.id)).map(e=>e.id),
   summary:(!items.length?'当前不生成本资料的主题判断；可另查宫干飞化的计算事实。':known.length?`${commonNote}本视图可核对：${known.map(f=>(isZiweiProductOrganization(f)?'观易衔接：':'')+f.title).join('、')}。${held.length?'另有待核内容，以下分别保留。':''}${notStarted.length?'尚未进入的运限另列，不作为资料缺失。':''}`:'当前所需条件尚不齐备，不生成本资料的主题判断。')+(inventory.status==='held'?' 本次部分引用或内容标识仍待核，见实际资料清单。':''),
   sourceFindingIds:sourceItems.map(f=>f.id),organizationFindingIds:organization.map(f=>f.id),
   limitations:[s.missing,...(organization.length?['观易衔接整理不计作本资料的作者规则；其引用事实仍逐项核对。']:[]),'上方软件计算的年月层次不自动视为本资料作者的年月规则。','两份资料可共用当前候选的宫位星曜事实；来源相同或结论相似，不增加事件概率。'],
   boundary:'这里展示有限条件的可复查结果，不宣称该作者完整体系已实现，也不把两份资料合成吉凶、事件或应期结论。'};
 });
}
