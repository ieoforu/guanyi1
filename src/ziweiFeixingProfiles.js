const essentialsSource={title:'张世贤 · 独门心法10：论命要领',url:'https://www.transtar-csft-liang.url.tw/hot_119161.html',locator:'正文格局示例第三项事业成就、第五项读书学历；不采用页头其他文章摘要'};
export const FEIXING_ROLE_PROFILES=Object.freeze([
 Object.freeze({id:'career-achievement',label:'事业成就',body:'兄弟',uses:Object.freeze(['命宫','福德','迁移']),optional:Object.freeze([]),bridges:Object.freeze(['疾厄','夫妻','兄弟','父母','交友','官禄','财帛','子女','田宅']),source:essentialsSource,
  description:'本课件的事业成就以兄弟为体，命宫、福德、迁移为用。搭桥宫另按论禄列出，不自动成为主用宫；与官禄单宫的工作阅读分别保留。'}),
 Object.freeze({id:'study',label:'读书学历',body:'父母',uses:Object.freeze(['命宫','福德','迁移']),optional:Object.freeze([]),bridges:Object.freeze(['疾厄','交友','官禄','田宅']),source:essentialsSource,
  description:'本课件的读书学历以父母为体，命宫、福德、迁移为用；疾厄、交友、官禄、田宅只列论禄搭桥角色，不由此认定考试或录取结果。'}),
 Object.freeze({id:'family',label:'家道示例',body:'田宅',uses:Object.freeze(['命宫','福德','迁移']),optional:Object.freeze([]),
  source:{title:'张世贤 · 壬年转忌示例',url:'https://www.transtar-csft-liang.url.tw/hot_195757.html',locator:'壬年家道图例的体用选宫'},
  description:'家道示例以田宅为体，命宫、福德、迁移为用。这里复核选宫及路径，不套用原例的结果。'}),
 Object.freeze({id:'family-background',label:'家道背景',body:'田宅',uses:Object.freeze(['命宫','福德','迁移']),optional:Object.freeze([]),bridges:Object.freeze(['疾厄','夫妻','兄弟','父母']),
  source:Object.freeze({...essentialsSource,title:'张世贤 · 论命要领：家道选宫',locator:'正文格局示例第一项：家道的体用及四个论禄搭桥宫；第二项后天努力财产的额外宫位不并入本配置',identity:'张世贤网页的梁氏飞星教学，转载2019-07-18；不是梁若瑜出版著作的逐页校勘，也不是壬年示例的专用回溯条件。'}),
  description:'本课件的家道背景以田宅为体，命宫、福德、迁移为用；疾厄、夫妻、兄弟、父母只列论禄搭桥。它与置产的兄弟、财帛选宫及壬年例题分别保留，不从路径判断亲属品行、亲子关系或照护事件。'}),
 Object.freeze({id:'earned-wealth',label:'后天财产',body:'田宅',uses:Object.freeze(['命宫','福德','迁移']),optional:Object.freeze([]),bridges:Object.freeze(['疾厄','夫妻','兄弟','父母','财帛','官禄','交友']),
  source:Object.freeze({...essentialsSource,title:'张世贤 · 论命要领：后天财产选宫',locator:'正文格局示例第二项，承接第一项家道体用与论禄搭桥，另加财帛、事业、交友；事业对应本盘官禄。性格观察入口另据正文第七项命、疾厄、福德',identity:'张世贤网页的梁氏飞星教学，转载2019-07-18；仅核正文选宫与论禄范围，原文另要求研究性格条件，具体取舍规则待核。'}),
  description:'本课件的后天努力财产以田宅为体，命宫、福德、迁移为用；承接家道的疾厄、夫妻、兄弟、父母搭桥，论禄另加财帛、官禄、交友。子女未列入本项搭桥。原文另要求研究性格条件，其具体取舍规则待核；本项不确定实际收入、资产、盈亏或回款。'}),
 Object.freeze({id:'property',label:'置产与资金',body:'田宅',uses:Object.freeze(['兄弟','财帛']),optional:Object.freeze(['命宫','疾厄','福德','迁移','父母']),
  source:{title:'网页所载梁若瑜署名《道藏飞秘》序文',url:'https://www.transtar-csft-liang.url.tw/product_cg215560.html',locator:'第三节〈多宫位串联释象〉置产段；文末署名梁若瑜、戊子初夏'},
  description:'置产阅读以田宅为主体，并看兄弟、财帛；另列原文提到的可参酌宫位。资金可能涉及自有积累、家庭支持等，位置联系不能代替实际资金资料。'}),
]);
export function resolveFeixingRoleProfile(graph,id){
 const profile=FEIXING_ROLE_PROFILES.find(p=>p.id===id);
 const held=reason=>({status:'held',reason,profile,bodyIndex:null,useIndices:[],optionalPalaces:[],bridgePalaces:[]});
 if(!profile)return held('未找到该选宫配置。');
 if(graph?.status!=='ready')return held(graph?.reason||'请先生成完整飞化关系。');
 const ps=graph.edges.filter(e=>e.kind==='忌');
 const required=[...new Set([profile.body,...profile.uses,...profile.optional,...(profile.bridges||[])])];
 if(required.some(n=>ps.filter(p=>p.from===n).length!==1))return held('来源配置涉及的宫位缺失或重复，暂不补猜选宫。');
 const index=n=>ps.find(p=>p.from===n).fromBranchIndex;
 return {status:'ready',profile,bodyIndex:index(profile.body),useIndices:profile.uses.map(index),optionalPalaces:profile.optional.map(name=>({name,index:index(name)})),bridgePalaces:(profile.bridges||[]).map(name=>({name,index:index(name)}))};
}
export function matchFeixingRoleProfile(graph,bodyIndex,useIndices,preferredId){
 if(!Array.isArray(useIndices)||new Set(useIndices).size!==useIndices.length)return null;
 for(const profile of FEIXING_ROLE_PROFILES){
  if(preferredId&&profile.id!==preferredId)continue;
  const p=resolveFeixingRoleProfile(graph,profile.id);if(p.status!=='ready'||p.bodyIndex!==bodyIndex)continue;
  if(!p.useIndices.every(i=>useIndices.includes(i)))continue;
  const added=useIndices.filter(i=>!p.useIndices.includes(i));
  if(added.every(i=>p.optionalPalaces.some(p=>p.index===i)))return {...p,added:added.map(i=>p.optionalPalaces.find(p=>p.index===i).name)};
 }
 return null;
}
