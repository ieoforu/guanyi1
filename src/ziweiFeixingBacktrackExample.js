import {validateFeixingReference} from './ziweiFeixingReference.js';
export const FEIXING_BACKTRACK_EXAMPLE_SOURCE=Object.freeze({title:'张世贤 · 壬年体用串连例',url:'https://www.transtar-csft-liang.url.tw/hot_195757.html',locator:'正文壬年示例第1—7步，尤其第4步回溯；不采用页面开头另一甲年文章的结构化摘要',identity:'仅复核此网页例题的指定条件和来源传递，不是梁若瑜完整回溯算法，也不采用例题的家道断语。'});
const specs=[['life','命宫','丁','巨门','夫妻'],['fortune','福德','己','文曲','夫妻'],['spouse','夫妻','乙','太阴','财帛'],['body','田宅','庚','天同','福德'],['move','迁移','癸','贪狼','子女'],['child','子女','甲','太阳','官禄']];
export function reviewFeixingBacktrackExample(graph,roles){
 const source=FEIXING_BACKTRACK_EXAMPLE_SOURCE,held=reason=>({status:'held',reason,source,conditions:[],steps:[]}),ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return held(ref.reason);
 if(roles?.status!=='ready'||!roles.body||!Array.isArray(roles.rows))return held('先选择完整体用宫位，再核课件例题。');
 const name=i=>ref.origins.get(i)?.name,body=name(roles.body.index),uses=roles.rows.map(r=>name(r.index));
 if(body!=='田宅'||uses.length!==3||new Set(uses).size!==3||!['命宫','福德','迁移'].every(n=>uses.includes(n)))return {status:'not-applicable',reason:'本例只对应田宅为体、命宫／福德／迁移为用；当前选宫不同，不移植本例。',source,conditions:[],steps:[]};
 const conditions=[],edges={},opposite=(a,b)=>{const ia=[...ref.origins].find(([,p])=>p.name===a)?.[0],ib=[...ref.origins].find(([,p])=>p.name===b)?.[0];return Number.isInteger(ia)&&Number.isInteger(ib)&&(ia+6)%12===ib;};
 for(const [id,from,stem,star,to] of specs){
  const edge=ref.edges.find(e=>e.kind==='忌'&&e.from===from);edges[id]=edge;
  const met=edge.stem===stem&&edge.star===star&&edge.to===to&&!edge.self;
  conditions.push({id,state:met?'met':'not-met',label:`${from}${stem}干${star}忌入${to}`,fact:edge});
 }
 const birth=ref.natal.rows.find(e=>e.kind==='忌');edges.birth=birth;
 conditions.push({id:'birth',state:ref.natal.status!=='ready'?'held':graph.yearStem==='壬'&&birth.star==='武曲'&&birth.to==='田宅'?'met':'not-met',label:'壬年生年武曲忌坐田宅',fact:birth||null});
 for(const [a,b] of [['财帛','福德'],['子女','田宅'],['夫妻','官禄']])conditions.push({id:'opposite:'+a,state:opposite(a,b)?'met':'not-met',label:`${a}与${b}处于对宫`,fact:null});
 const matched=conditions.every(c=>c.state==='met'),origins=[edges.fortune,edges.life,edges.body,edges.move,edges.birth].filter(Boolean);
 if(!matched)return {status:conditions.some(c=>c.state==='held')?'partial':'not-matched',source,conditions,steps:[],reason:'仅列已核与未齐条件；条件未全部满足，不套用此例的回溯步骤或结论。'};
 const ids=keys=>keys.map(k=>edges[k].id),all=ids(['fortune','life','body','move','birth']);
 const step=(id,title,text,refs,originKeys)=>({id,title,text,edges:refs.map(k=>edges[k]),originIds:ids(originKeys)});
 const steps=[
  step('meet','同宫承接','福德文曲忌与命宫巨门忌同到夫妻；按课件保留不同星曜的两条原始关系。',['fortune','life'],['fortune','life']),
  step('transport-a','由夫妻转到财帛','夫妻太阴忌只作此段运输关系，继续保留前述来源身份，不新增夫妻来源。',['spouse'],['fortune','life']),
  step('opposition-a','财帛与福德两侧发生联系','田宅天同忌到福德，与前述财帛落点相对；课件将两侧联系接入同一结构。',['body','spouse'],['fortune','life','body']),
  step('backtrack','回到上游夫妻承接点','本例夫妻原已承接命忌；课件第4步据此回溯到夫妻、对应官禄一侧。这里只复核该指定例的条件，不将其扩成任意结构皆可回溯的通则。',['life','fortune','spouse','body'],['fortune','life','body']),
  step('opposition-b','子女与田宅两侧的另一组来源','迁移贪狼忌到子女，田宅另坐生年武曲忌；这组宫干与生年来源分别保留。',['move','birth'],['move','birth']),
  step('transport-b','由子女转到官禄','子女太阳忌作为运输关系到官禄，不新增子女来源。',['child'],['move','birth']),
  step('join','夫妻／官禄两侧合看来源身份','课件最后合看回到夫妻的来源与到官禄的来源；同一原始关系只登记一次。这里不计算忌数、强弱或家道结果。',['life','fortune','body','move','birth','child'],['fortune','life','body','move','birth']),
 ];
 return {status:'matched',source,conditions,steps,origins,originIds:all,transportIds:ids(['spouse','child']),
  boundary:'本次仅表明已列条件与指定课件结构相合；源文未列出的例外、其他宫干路径、泛化回溯、年月应期及现实结果仍未由此核定。不得据此认定家道中落、财产损失或人员遭遇，也不以来源数量评分。'};
}
