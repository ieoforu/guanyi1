import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {analyzeFeixingRoles} from './ziweiFeixingRoles.js';
import {ZIWEI_BRANCHES} from './ziweiBase.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
export const FEIXING_TALENT_SOURCE=Object.freeze({title:'张世贤 · 论命要领：根器才华选宫',url:'https://www.transtar-csft-liang.url.tw/hot_119161.html',locator:'正文格局示例第七项：福德、迁移、子女为体，命宫、疾厄为用；与正文第七节的性格入口区分',identity:'张世贤网页的梁氏飞星教学，转载2019-07-18；只核这项选宫，未核为梁若瑜出版著作的完整才华判法。'});
export const FEIXING_TALENT_BODIES=Object.freeze(['福德','迁移','子女']);
export const FEIXING_TALENT_USES=Object.freeze(['命宫','疾厄']);
export const ZIWEI_TALENT_BOUNDARY='这里只核课件的三体两用原位，以及分别展开的直接路径。逐体查看属于观易的查阅组织，不等于已实现原文三体的联合取舍；不合并来源数量，不对智力、天赋、人格或能力定级，也不据此决定学习、职业及事件结果。';
export function reviewFeixingTalent(graph){
 const held=reason=>({status:'held',reason,source:FEIXING_TALENT_SOURCE,palaces:[],bodies:[],boundary:ZIWEI_TALENT_BOUNDARY}),ref=validateFeixingReference(graph);
 if(ref.status!=='ready')return held(ref.reason);
 const names=[...FEIXING_TALENT_BODIES,...FEIXING_TALENT_USES],palaces=names.map(name=>{const [index,p]=[...ref.origins].find(([,p])=>p.name===name);return {name,branchIndex:index,branch:ZIWEI_BRANCHES[index],stem:p.stem,ganzhi:p.stem+ZIWEI_BRANCHES[index],role:FEIXING_TALENT_BODIES.includes(name)?'体宫':'用宫'};});
 const safe={...graph,natal:ref.natal.rows},useIndices=palaces.filter(p=>p.role==='用宫').map(p=>p.branchIndex);
 const bodies=palaces.filter(p=>p.role==='体宫').map(p=>({...p,review:analyzeFeixingRoles(safe,p.branchIndex,useIndices)}));
 if(bodies.some(b=>b.review.status!=='ready'))return held('三体两用的直接位置资料不完整，暂不补猜路径。');
 return {status:'ready',source:FEIXING_TALENT_SOURCE,pathSource:FEIXING_SOURCES[1],basis:graph.basis,palaces,bodies,natalStatus:ref.natal.status,boundary:ZIWEI_TALENT_BOUNDARY};
}
export function buildZiweiTalentSynthesis(candidate){
 const graph=buildFeixingGraph(candidate),r=reviewFeixingTalent(graph),evidence=new Map(),findings=[],roles=createZiweiRoleScope(),source=FEIXING_TALENT_SOURCE;
 const push=f=>findings.push(roles.finish({...f,qualification:(f.qualification||'')+' '+ZIWEI_TALENT_BOUNDARY}));
 const add=(id,text,fact,role,src=source)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source:src,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role);return id;};
 const scopeId=add('feixing:talent:reading-scope','课件列福德、迁移、子女三个体宫；命宫、疾厄为用。',{scope:'feixing-talent-reading-scope',bodies:[...FEIXING_TALENT_BODIES],uses:[...FEIXING_TALENT_USES],organization:'guanyi-separate-body-review'},'本项课件的有限选宫范围');
 push({id:'source:self:talent:scope',title:'根器才华条文的三个体宫',status:'ready',coverageKind:'topic-specific',source,refs:[scopeId],text:'福德、迁移、子女分别保留体宫身份，命宫、疾厄保留用宫身份。此条与性格观察的命、疾厄、福德入口分开，也不把课件标题转成现实能力评价。'});
 const palaceRef=(p,role)=>add('feixing:talent:palace:'+p.name,`${p.role}${p.name}（${p.ganzhi}）`,{scope:'natal-role-palace-reference',name:p.name,branchIndex:p.branchIndex,ganzhi:p.ganzhi},role);
 const palaceRefs=r.palaces.map(p=>palaceRef(p,'三体两用的'+p.role+'原位'));
 push({id:'source:self:talent:roles',title:'三体两用在当前本命的位置',status:r.status,coverageKind:'topic-specific',source,refs:palaceRefs,text:r.status==='ready'?r.palaces.map(p=>p.role+p.name+'在'+p.ganzhi).join('；')+'。':r.reason,condition:r.status==='ready'?{bodies:r.palaces.filter(p=>p.role==='体宫'),uses:r.palaces.filter(p=>p.role==='用宫')}:null});
 for(const b of r.bodies){
  const review=b.review,refs=[palaceRef(b,b.name+'视图中的体宫'),...r.palaces.filter(p=>p.role==='用宫').map(p=>palaceRef(p,b.name+'视图中的用宫'))],edges=[...new Map([review.bodyTrace,...review.rows.map(x=>x.path)].flatMap(t=>t.steps.map(s=>[s.edge.id,s.edge]))).values()];
  for(const e of edges)refs.push(add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`,{scope:'natal-palace-reference',...e},b.name+'视图中实际检查的直接宫干边',FEIXING_SOURCES[0]));
  const pack=t=>({edgeIds:t.steps.map(s=>s.edge.id),stop:t.stop});
  const condition={body:b.name,bodyIndex:b.branchIndex,uses:[...FEIXING_TALENT_USES],bodyPath:pack(review.bodyTrace),rows:review.rows.map(x=>({name:x.name,index:x.index,path:pack(x.path),intoIds:x.into.map(e=>e.id),oppositeIds:x.opposite.map(e=>e.id),sharedEdgeIds:x.sharedEdges.map(e=>e.id),meetings:x.meetings.map(m=>[m.use.id,m.body.id]),opposed:x.opposed.map(m=>[m.use.id,m.body.id])}))};
  push({id:'source:self:talent:body:'+b.name,title:b.name+'为体的直接位置核对',status:'ready',coverageKind:'method-common',source:FEIXING_SOURCES[1],refs,text:`仅在${b.name}体宫视图中分别核对命宫、疾厄的直接路径。${review.rows.filter(x=>x.hasContact).map(x=>x.name).join('、')||'两座用宫均未'}${review.rows.some(x=>x.hasContact)?'可见已列直接位置联系。':'见已列直接位置联系；不据此排除完整串连。'}`,condition,
   checks:[{id:'body',text:`体宫${b.name}：${review.bodyTrace.steps.map(s=>s.edge.from+'→'+s.edge.to).join('；')}。${review.bodyTrace.reason}`},...review.rows.map(x=>({id:x.name,text:`用宫${x.name}：${x.path.steps.map(s=>s.edge.from+'→'+s.edge.to).join('；')}。${x.path.reason} 入体落点：${x.into.map(e=>e.to).join('、')||'未见'}；入体对宫：${x.opposite.map(e=>e.to).join('、')||'未见'}；共用边：${x.sharedEdges.map(e=>e.from+'→'+e.to).join('、')||'未见'}。`}))],qualification:'直接路径算法与本项选宫分别标明；其余两个体宫经过路径时仅保留原位，不改称新增用宫或独立才华结论。'});
 }
 const pendingRefs=r.palaces.map(p=>palaceRef(p,'尚未完成联合取舍的已知原位'));
 push({id:'source:self:talent:integration',title:'三体怎样合读仍待核',status:'held',coverageKind:'topic-specific',source,refs:pendingRefs,text:'选宫与直接路径已有明确位置；三体之间如何联合取舍、四化与星性条件及其例外尚未核齐，不从这些位置生成天赋、人格或能力结论。',condition:{organization:'guanyi-separate-body-review',jointRuleStatus:'held'}});
 return {findings,evidence:[...evidence.values()],basis:graph.basis||graph.reason};
}
