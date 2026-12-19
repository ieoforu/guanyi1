import {WANG_TIMING_SOURCE} from './ziweiWangTiming.js';
const mod=n=>(n%12+12)%12;
const source={title:'紫微研习社 · 星曜组合与宫位',url:'https://docs.iztro.com/learn/pattern'};
const starSource={title:'紫微研习社 · 主星象意',url:'https://docs.iztro.com/learn/major-star'};
const minorSource={title:'紫微研习社 · 十四辅星',url:'https://docs.iztro.com/learn/minor-star',locator:'左辅、右弼、文昌、文曲各节；只作为基础象意参考，不称该页已给出观易全部位置识别条件。'};
export const ZIWEI_STRUCTURE_TERMS_SOURCE={...WANG_TIMING_SOURCE,pages:[107,108],identity:'指定文件第107—108页的位置术语：同度、拱照、会照与相夹。这里仅解释实际原位关系，不将观易四正范围识别改成作者完整格局判法。'};
// Remaining native dual-star systems. The short readings are Guanyi's basic
// symbolic organization; no fate, personality diagnosis or event is inferred.
const additionalDuals=[
 ['zi-fu','紫微','天府','统筹与守成并看，目标须与资源相称。'],
 ['zi-sha','紫微','七杀','主导伴随决断，留意方向与听取反馈。'],
 ['zi-po','紫微','破军','统筹与更新相连，兼顾重整及延续。'],
 ['zi-tan','紫微','贪狼','主导带动探索，兼顾兴趣与专注。'],
 ['ji-yin','天机','太阴','思考围绕细处展开，兼顾照应与行动。'],
 ['sun-liang','太阳','天梁','表达与守护并行，兼顾关照与自主。'],
 ['wu-xiang','武曲','天相','执行需要协调，兼顾落实与他人分工。'],
 ['wu-po','武曲','破军','行动推动重整，兼顾突破与调整成本。'],
 ['wu-tan','武曲','贪狼','执行衔接探索，兼顾尝试与持续投入。'],
 ['tong-yin','天同','太阴','安适连着细腻感受，留意表达需要。'],
 ['tong-liang','天同','天梁','温和与照护相连，兼顾关照与界线。'],
 ['tong-ju','天同','巨门','温和中有辨析，留意把内在需要说清。'],
 ['lian-sha','廉贞','七杀','原则与决断并行，兼顾坚持与沟通。'],
 ['lian-po','廉贞','破军','界线伴随更新，兼顾改变与约束。'],
 ['lian-fu','廉贞','天府','原则与储备相连，留意安排的弹性。'],
 ['lian-xiang','廉贞','天相','规则需要协调，兼顾立场与表达方式。'],
].map(([id,a,b,interpretation])=>({id,name:a+b+'同宫',stars:[a,b],relation:'same',interpretation,source:{...starSource,locator:'十四主星 → '+a+b+'组合；这里只参考基础象意，表述由观易组织，不采用命宫概率、人物评价或事件断语。'}}));
// Recognition conditions are deliberately separate from editorial interpretation.
// These do not encode claims of wealth, rank, marriage or any real-world event.
export const ZIWEI_STRUCTURE_RULES=[
 {id:'sun-moon',name:'日月同宫',stars:['太阳','太阴'],relation:'same',source,
  interpretation:'把外在表达与内在感受一起看：承担责任、处理细节、表达期待与照顾自身感受，是需要同时核对的不同方面。具体如何理解，仍取决于当前宫位主题和其他条件。'},
 {id:'ji-ju',name:'机巨同宫',stars:['天机','巨门'],relation:'same',source,
  interpretation:'思考、应变与沟通辨析出现在同一个宫位。可以从方案讨论、反复推敲与表达分歧的方式理解这一组合；思虑多与沟通多也可能增加往返成本。'},
 {id:'ji-liang',name:'机梁同宫',stars:['天机','天梁'],relation:'same',source,
  interpretation:'应变思考与照护、原则并在一宫。阅读时把解决问题、协调需要与坚持标准一起考虑，也要看是否因承担过多而增加负担。'},
 {id:'sun-ju',name:'巨日同宫',stars:['太阳','巨门'],relation:'same',source,
  interpretation:'外向表达和辨析沟通放在一起。可观察说明、沟通与承担责任如何配合；有说服力与容易发生争论是需要区分的两种表现。'},
 {id:'zi-xiang',name:'紫微天相同宫',stars:['紫微','天相'],relation:'same',source:starSource,
  interpretation:'统筹主导与协调支持同时出现。先看如何组织分工、对接规则与照顾关系，再核对责任和实际权限是否相称。'},
 {id:'wu-fu',name:'武曲天府同宫',stars:['武曲','天府'],relation:'same',source:starSource,
  interpretation:'执行、资源管理与储备的象意集中在一宫。适合从实际投入、流程和长期安排切入；这种符号组合本身不能推出收入金额或资产规模。'},
 {id:'wu-sha',name:'武曲七杀同宫',stars:['武曲','七杀'],relation:'same',source:starSource,
  interpretation:'落实执行与决断开拓同时出现。要把推进目标和承担变化成本一起看，核对实际资源是否能支持行动。'},
 {id:'lian-tan',name:'廉贞贪狼同宫',stars:['廉贞','贪狼'],relation:'same',source:starSource,
  interpretation:'原则界线与探索交往并存。可观察兴趣、关系和规则怎样相互影响；不据此给感情忠诚或品格下定论。'},
 ...additionalDuals,
 {id:'ji-yue-tong-liang',name:'机月同梁四正联系（宽范围识别）',stars:['天机','太阴','天同','天梁'],relation:'surround',source,
  interpretation:'这四颗星在所选宫位的三方四正出现，可从思考、细致、安适与照护的配合来阅读。本项将四星原位按所选宫位归入四正范围，属于观易的阅读组织，不直接套用古代职业或富贵断语。'},
 {id:'wenchang-wenqu',name:'昌曲四正联系',stars:['文昌','文曲'],relation:'surround',source:minorSource,
  interpretation:'文字条理与表达感受在相关宫位中形成联系。可核对学习、表达与成果呈现的实际条件；不等于考试或申请一定成功。'},
 {id:'zuoyou-flank',name:'辅弼夹宫',stars:['左辅','右弼'],relation:'flank',source:minorSource,
  interpretation:'两侧邻宫分别出现辅弼，作为结构上的协助联系展示。辅助能否落实，仍要看实际分工、同宫星曜与其他宫位。'},
];
function entries(p){return [...p.majorStars,...p.supportStars].map(s=>({...s,palace:p.name,branch:p.branch,branchIndex:p.branchIndex}));}
export function inspectZiweiStructures(chart,branchIndex){
 const valid=chart?.palaces?.length===12&&new Set(chart.palaces.map(p=>p.branchIndex)).size===12&&chart.palaces.every(p=>Number.isInteger(p.branchIndex)&&p.branchIndex>=0&&p.branchIndex<12&&Array.isArray(p.majorStars)&&Array.isArray(p.supportStars));
 const anchor=chart?.palaces?.find(p=>p.branchIndex===branchIndex);
 if(!valid||!anchor)return {status:'held',reason:'宫位或星曜资料不完整，不能把缺少条件当成条件不成立。',rules:[],matches:[]};
 const all=chart.palaces.flatMap(entries),major=all.filter(s=>s.type==='major');
 if(major.length!==14||new Set(major.map(s=>s.name)).size!==14)return {status:'held',reason:'十四主星存在缺失或重复，先复查盘面。',rules:[],matches:[]};
 const supportNames=['左辅','右弼','文昌','文曲','天魁','天钺','禄存','天马','擎羊','陀罗','火星','铃星','地空','地劫'];
 if(supportNames.some(name=>all.filter(s=>s.name===name).length!==1))return {status:'held',reason:'辅星资料存在缺失或重复，暂不判断有关组合是否成立。',rules:[],matches:[]};
 const rules=ZIWEI_STRUCTURE_RULES.map(rule=>{
  const offsets=rule.relation==='same'?[0]:rule.relation==='flank'?[-1,1]:[0,4,8,6];
  const scope=offsets.map(o=>chart.palaces.find(p=>p.branchIndex===mod(branchIndex+o)));
  const members=scope.flatMap(entries),found=rule.stars.map(name=>members.find(s=>s.name===name));
  const memberRelations=found.filter(Boolean).map(s=>{const offset=mod(s.branchIndex-branchIndex);return {star:s.name,palace:s.palace,branch:s.branch,branchIndex:s.branchIndex,offset,label:offset===0?'本宫原位':offset===6?'对宫拱照':offset===4||offset===8?'三合会照':offset===1?'地支后一邻宫':offset===11?'地支前一邻宫':'本范围之外'};});
  const byPalace=new Map();for(const s of memberRelations){if(!byPalace.has(s.branchIndex))byPalace.set(s.branchIndex,{palace:s.palace,branch:s.branch,branchIndex:s.branchIndex,stars:[]});byPalace.get(s.branchIndex).stars.push(s.star);}
  const coLocated=[...byPalace.values()].filter(p=>p.stars.length>1);
  const definitionNote=(rule.id==='ji-yue-tong-liang'?'公开资料以命宫四正说明这一宽范围；观易逐主题展示四星联系，其他宫位入口不改称原文的命宫格局。':'')+(rule.relation==='surround'?'本项按观易的四正范围识别联系；本宫、对宫与三合分别列出。这里的总称不把所有成员都改称为王氏术语中的三合会照，也不把不同原位合成同度。':rule.relation==='flank'?'相夹须分居两侧邻宫；同侧两星、三合和对宫不改算相夹。':'同度只说明这些星曜原本同在一宫；不从同宫名称直接推出完整格局或事件。');
  const conditions=rule.stars.map((name,i)=>({label:`${name}${rule.relation==='same'?'同宫':rule.relation==='flank'?'在相邻宫':'在三方四正'}`,status:found[i]?'met':'not-met',fact:found[i]?`${found[i].palace} · ${found[i].branch} · ${memberRelations.find(s=>s.star===name).label}`:'本范围未见'}));
  if(rule.relation==='flank')conditions.push({label:'分别位于两侧，不在同一侧',status:found.every(Boolean)&&found[0].branchIndex!==found[1].branchIndex?'met':'not-met',fact:'仅检查前后相邻两宫，三合与对宫不算夹宫'});
  const matched=conditions.every(c=>c.status==='met');
  const constraints=members.filter(s=>s.type==='tough'||s.mutagen==='忌').map(s=>({name:s.name,palace:s.palace,branch:s.branch,mutagen:s.mutagen||'',type:s.type}));
  return {...rule,status:matched?'matched':'not-matched',conditions,memberRelations,coLocated,definitionNote,terminologySource:ZIWEI_STRUCTURE_TERMS_SOURCE,evidence:found.filter(Boolean),constraints:matched?constraints:[],anchor:anchor.name,branch:anchor.branch,
   scopeLabel:rule.relation==='same'?'所选宫同宫':rule.relation==='flank'?'前后邻宫':'所选宫三方四正',nature:'位置条件识别；解释为基础象意编排'};
 });
 return {status:'ready',rules,matches:rules.filter(r=>r.status==='matched'),anchor:anchor.name,branch:anchor.branch};
}

export function reviewZiweiTopicStructures(chart,palaceNames){
 const held=reason=>({status:'held',reason,groups:[],palaces:[]});
 if(!Array.isArray(chart?.palaces)||!Array.isArray(palaceNames)||!palaceNames.length||new Set(palaceNames).size!==palaceNames.length)return held('主题宫位资料不完整或重复，暂缓组合汇总。');
 const anchors=palaceNames.map(name=>chart.palaces.filter(p=>p.name===name));
 if(anchors.some(ps=>ps.length!==1))return held('主题宫位缺失或重名，不能任选一宫汇总。');
 const groups=new Map(),palaces=[];
 for(const [p] of anchors){
  const review=inspectZiweiStructures(chart,p.branchIndex);
  palaces.push({name:p.name,branch:p.branch,branchIndex:p.branchIndex,status:review.status,reason:review.reason||''});
  for(const match of review.matches){
   // One set of original stars can be referenced from multiple theme palaces.
   // Keep those reading paths, rather than counting them as new structures.
   const key=JSON.stringify([match.id,match.evidence.map(s=>[s.name,s.branchIndex]).sort((a,b)=>a[0].localeCompare(b[0],'zh-CN'))]);
   if(!groups.has(key))groups.set(key,{key,id:match.id,name:match.name,relation:match.relation,interpretation:match.interpretation,source:match.source,nature:match.nature,definitionNote:match.definitionNote,terminologySource:match.terminologySource,evidence:match.evidence,references:[],constraints:[]});
   const group=groups.get(key),reference={palace:p.name,branch:p.branch,branchIndex:p.branchIndex,scopeLabel:match.scopeLabel,conditions:match.conditions,memberRelations:match.memberRelations,coLocated:match.coLocated};
   group.references.push(reference);
   for(const constraint of match.constraints){
    let existing=group.constraints.find(s=>s.name===constraint.name&&s.branch===constraint.branch);
    if(!existing){existing={...constraint,seenFrom:[]};group.constraints.push(existing);}
    existing.seenFrom.push({palace:p.name,branch:p.branch});
   }
  }
 }
 return {status:palaces.every(p=>p.status==='ready')?'ready':palaces.every(p=>p.status==='held')?'held':'partial',reason:palaces.some(p=>p.status==='held')?'部分组合检查资料不足，不能把缺资料当作条件未成立。':'',groups:[...groups.values()],palaces,
  boundary:'仅汇总当前登记的有限位置定义；同一原位星曜的多条阅读路径合并保留。辅助或制约信息不相减，成立的几何关系不等于完整格局、现实事件或应期。'};
}
