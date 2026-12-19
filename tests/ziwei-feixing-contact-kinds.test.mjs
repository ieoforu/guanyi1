import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {resolveFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
import {reviewFeixingContactKinds,feixingContactMatchChecks,FEIXING_OPPOSITE_SOURCE} from '../src/ziweiFeixingContactKinds.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const graph=()=>buildFeixingGraph(c());
const index=(g,name)=>g.edges.find(e=>e.from===name).fromBranchIndex;
const roles=(g,body='田宅',uses=['兄弟','财帛'])=>analyzeFeixingRoles(g,index(g,body),uses.map(n=>index(g,n)));
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
const kind=(r,id)=>r.kinds.find(k=>k.id===id);

test('原课件壬年结构的异曜同宫与冲体条件可逐项核对，来源身份不变为评分',()=>{
 const a=c({date:Lunar.fromYmd(1972,7,2).getSolar().toYmd(),time:'01:30'}),g=buildFeixingGraph(a),p=resolveFeixingRoleProfile(g,'family'),rr=analyzeFeixingRoles(g,p.bodyIndex,p.useIndices),before=JSON.stringify([g,rr]),r=reviewFeixingContactKinds(g,rr);
 assert.equal(r.status,'ready');const same=kind(r,'same-palace'),spouse=same.matches.find(m=>m.condition.branchIndex===index(g,'夫妻'));assert.equal(same.state,'met');assert.ok(spouse.condition.entryIds.includes(g.edges.find(e=>e.from==='命宫'&&e.kind==='忌').id));assert.ok(spouse.condition.entryIds.includes(g.edges.find(e=>e.from==='福德'&&e.kind==='忌').id));assert.ok(spouse.edges.some(e=>e.star==='巨门'));assert.ok(spouse.edges.some(e=>e.star==='文曲'));
 assert.equal(kind(r,'opposite-sides').state,'met');assert.ok(kind(r,'use-opposes-body').matches.some(m=>m.condition.useIndex===index(g,'迁移')));assert.equal(kind(r,'body-self-exit').state,'not-seen');assert.equal(r.score,undefined);assert.equal(r.strength,undefined);assert.equal(JSON.stringify([g,rr]),before);
});

test('共用后段不重新包装成新增同宫相迫，每份证明保留独立入边及原始来源',()=>{
 const g=graph(),rr=roles(g,'田宅',['命宫','福德','迁移','兄弟','财帛']),r=reviewFeixingContactKinds(g,rr),byId=new Map(r.origins.map(o=>[o.id,o]));
 assert.ok(r.kinds.every(k=>['met','not-seen'].includes(k.state)));for(const m of kind(r,'same-palace').matches){assert.ok(m.condition.entryIds.length>=2);assert.ok(m.originIds.length>=2);for(const [a,b] of m.condition.pairs){
  const aa=byId.get(a).steps,bb=byId.get(b).steps;assert.ok(aa.some((s,i)=>s.edge.toBranchIndex===m.condition.branchIndex&&bb.some((t,j)=>t.edge.toBranchIndex===m.condition.branchIndex&&s.edge.id!==t.edge.id&&!aa.slice(0,i+1).some(x=>bb.slice(0,j+1).some(y=>x.edge.id===y.edge.id)))));
 }}
 for(const k of r.kinds)for(const m of k.matches){assert.equal(m.originIds.length,new Set(m.originIds).size);assert.equal(m.edges.length,new Set(m.edges.map(e=>e.id)).size);assert.ok(m.originIds.every(id=>!byId.get(id).edge.self));}
});

test('单独起始边直入对宫不把出发宫虚构成坐忌，已有坐忌及生年待核分别说明',()=>{
 let g=graph(),body=g.edges.find(e=>e.from==='福德'&&e.kind==='忌');g=moveStar(g,body.star,'财帛');
 const toAvoid=['命宫','官禄'].map(n=>g.edges.find(e=>e.from===n&&e.kind==='忌').star);toAvoid.push(g.natal.find(e=>e.kind==='忌').star);for(const star of new Set(toAvoid))if(g.edges.find(e=>e.star===star).to==='福德')g=moveStar(g,star,'迁移');
 let r=reviewFeixingContactKinds(g,roles(g,'福德',['官禄'])),x=r.initialOpposites.find(x=>x.edge.from==='福德');assert.ok(x);assert.equal(x.state,'not-supported-alone');assert.equal(x.seats.length,0);assert.match(x.text,/不把出发宫自动当作/);
 const missing={...g,natal:[]};r=reviewFeixingContactKinds(missing,roles(missing,'福德',['官禄']));assert.equal(r.initialOpposites.find(x=>x.edge.from==='福德').state,'held');
 const birthStar=g.natal.find(e=>e.kind==='忌').star;if(birthStar!==body.star){const seated=moveStar(g,birthStar,'福德'),s=reviewFeixingContactKinds(seated,roles(seated,'福德',['官禄'])).initialOpposites.find(x=>x.edge.from==='福德');assert.equal(s.state,'seated');assert.ok(s.seats.some(e=>e.from==='生年'));}
});

test('冲体与体宫自化出口可同时列出，自化不新增独立来源',()=>{
 let g=graph();const bodyStar=g.edges.find(e=>e.from==='田宅'&&e.kind==='忌').star,useStar=g.edges.find(e=>e.from==='福德'&&e.kind==='忌').star;assert.notEqual(bodyStar,useStar);g=moveStar(g,bodyStar,'田宅');g=moveStar(g,useStar,'子女');
 const r=reviewFeixingContactKinds(g,roles(g,'田宅',['福德'])),a=kind(r,'use-opposes-body'),b=kind(r,'body-self-exit');assert.equal(a.state,'met');assert.equal(b.state,'met');for(const m of b.matches){assert.ok(m.edges.some(e=>e.self&&e.from==='田宅'));assert.ok(!m.originIds.includes(m.condition.selfExitId));assert.deepEqual(m.originIds,[g.edges.find(e=>e.from==='福德'&&e.kind==='忌').id]);}
 const childStar=g.edges.find(e=>e.from==='子女'&&e.kind==='忌').star;assert.notEqual(childStar,bodyStar);assert.notEqual(childStar,useStar);const stop=moveStar(g,childStar,'子女'),end=reviewFeixingContactKinds(stop,roles(stop,'田宅',['福德']));assert.equal(kind(end,'use-opposes-body').matches.length,1);assert.ok(kind(end,'use-opposes-body').matches.every(m=>!stop.edges.find(e=>e.id===m.condition.entryId).self));
});

test('四2c的同一来源先到子女再转田宅可列对宫到达，不能标成两路新增独立来源',()=>{
 // Consistent full-table diagram for this passage, not a claimed person.
 let g=graph();const stars=Object.fromEntries(['田宅','福德','子女','命宫','夫妻'].map(n=>[n,g.edges.find(e=>e.from===n&&e.kind==='忌').star]));assert.equal(new Set(Object.values(stars)).size,5);
 g=moveStar(g,stars.田宅,'田宅');g=moveStar(g,stars.福德,'子女');g=moveStar(g,stars.子女,'田宅');g=moveStar(g,stars.命宫,'夫妻');g=moveStar(g,stars.夫妻,'夫妻');g=moveStar(g,g.natal.find(e=>e.kind==='忌').star,'夫妻');
 const r=reviewFeixingContactKinds(g,roles(g,'田宅',['福德'])),k=kind(r,'opposite-sides'),match=k.matches.find(m=>[m.condition.left,m.condition.right].includes(index(g,'田宅')));assert.equal(k.state,'met');assert.ok(match);assert.equal(match.originIds.length,1);assert.deepEqual(match.condition.sharedOriginIds,match.originIds);assert.deepEqual(match.condition.independentPairs,[]);assert.match(match.text,/不构成两路新增独立来源/);
});

test('生年不齐且已核未见相迫时保持待核，不把相同缺资料当作未成立',()=>{
 let g=graph();for(const n of ['田宅','福德'])g=moveStar(g,g.edges.find(e=>e.from===n&&e.kind==='忌').star,n);g={...g,natal:[]};const r=reviewFeixingContactKinds(g,roles(g,'田宅',['福德']));assert.equal(r.status,'partial');assert.equal(kind(r,'same-palace').state,'held');assert.equal(kind(r,'opposite-sides').state,'held');assert.equal(kind(r,'use-opposes-body').state,'not-seen');assert.equal(kind(r,'body-self-exit').state,'not-seen');
});

test('当前完整图重算体用，不采用旧联系标志，损坏图或重复选宫暂停',()=>{
 const g=graph(),rr=roles(g),a=reviewFeixingContactKinds(g,rr);rr.body.name='旧体';rr.rows.forEach(r=>{r.name='旧用';r.hasContact=false;r.path.steps=[];});const b=reviewFeixingContactKinds(g,rr);assert.deepEqual(b.kinds,a.kinds);assert.ok(!JSON.stringify(b).includes('旧体'));assert.ok(!JSON.stringify(b).includes('旧用'));
 for(const change of [g=>g.edges.pop(),g=>g.edges[0].star='假星',g=>g.edges[0].toBranchIndex=99]){const x=graph(),r=roles(x);change(x);assert.equal(reviewFeixingContactKinds(x,r).status,'held');}
 const invalid=roles(g);invalid.rows[0].index=invalid.body.index;assert.equal(reviewFeixingContactKinds(g,invalid).status,'held');assert.equal(reviewFeixingContactKinds(null,null).status,'held');
});

test('置产独立视图与候选比较接入四项条件，原位引用和本条角色可追溯',async()=>{
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date),r=synthesizeZiweiTopic(buildTopicReading(a,'home',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'home',h,fixtureLayerQuery(h)));
 for(const key of ['same-palace','opposite-sides','use-opposes-body','body-self-exit']){const f=r.findings.find(f=>f.id==='source:home:ji-contact:'+key);assert.equal(f.status,'ready');assert.ok(f.refs.every(id=>f.referenceRoles[id]?.length));assert.ok(evidenceForZiweiFinding(r,f).every(e=>e?.fact));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id));assert.match(f.qualification,/不是完整追忌/);}
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),comparison=await compareZiweiSynthesis(p,'home',date,0,{yieldControl:()=>Promise.resolve()});const rows=comparison.rows.filter(r=>r.id.startsWith('source:home:ji-contact:'));assert.equal(rows.length,5);assert.ok(rows.every(r=>r.methodId==='zhang-reference'));assert.ok(rows.some(r=>r.status==='different'));
});

test('两个候选同为未见条件仍比较实际查过的路径，不以相同结果文字当作依据一致',()=>{
 const date='2026-11-29',records=['1990-06-10','1990-06-11'].map(birth=>{const a=c({date:birth}),h=professionalPeriods(a,date);return {id:birth,result:synthesizeZiweiTopic(buildTopicReading(a,'home',h,{date,timeIndex:0}),analyzeZiweiLayers(a,'home',h,fixtureLayerQuery(h)))};}),id='source:home:ji-contact:body-self-exit',ff=records.map(r=>r.result.findings.find(f=>f.id===id));
 assert.ok(ff.every(f=>f.condition.state==='not-seen'));assert.equal(ff[0].condition.bodyIndex,ff[1].condition.bodyIndex);assert.deepEqual(ff[0].condition.useIndices,ff[1].condition.useIndices);assert.ok(ff.every(f=>f.refs.length&&f.condition.coverage.paths.length));assert.equal(ff[0].text,ff[1].text);assert.equal(compareSynthesizedReadings(records).find(r=>r.id===id).status,'different');
});


test('补充模式：到达非体宫的同宫自化出口，保留入边与出处而不新增出口来源',()=>{
 let g=graph();for(const n of ['田宅','福德','夫妻'])g=moveStar(g,g.edges.find(e=>e.from===n&&e.kind==='忌').star,'夫妻');
 const rr=roles(g,'田宅',['福德']),before=JSON.stringify([g,rr]),r=reviewFeixingContactKinds(g,rr),k=kind(r,'arrival-self-exit'),exit=g.edges.find(e=>e.from==='夫妻'&&e.kind==='忌'),m=k.matches.find(m=>m.condition.selfExitId===exit.id);
 assert.equal(k.state,'met');assert.ok(m);assert.notEqual(m.condition.branchIndex,rr.body.index);assert.ok(m.originIds.includes(g.edges.find(e=>e.from==='田宅'&&e.kind==='忌').id));assert.ok(m.originIds.includes(g.edges.find(e=>e.from==='福德'&&e.kind==='忌').id));assert.ok(!m.originIds.includes(exit.id));assert.ok(m.edges.some(e=>e.id===exit.id&&e.self));assert.ok(m.condition.entryIds.every(id=>id!==exit.id));assert.ok(k.source.url.endsWith('hot_234680.html'));assert.match(k.source.locator,/2017-05-29/);assert.equal(JSON.stringify([g,rr]),before);
});

test('单独自化没有先行到达记录，不当成承接模式；生年未知保持待核',()=>{
 let g=graph();for(const n of ['田宅','福德','命宫'])g=moveStar(g,g.edges.find(e=>e.from===n&&e.kind==='忌').star,n);
 const birth=g.natal.find(e=>e.kind==='忌');g=moveStar(g,birth.star,'命宫');
 const r=reviewFeixingContactKinds(g,roles(g,'田宅',['福德'])),k=kind(r,'arrival-self-exit');assert.equal(k.state,'not-seen');assert.equal(k.matches.length,0);assert.ok(k.coverage.paths.length>=2);assert.match(r.boundary,/单有自化而无到达记录/);
 const missing={...g,natal:[]},x=reviewFeixingContactKinds(missing,roles(missing,'田宅',['福德']));assert.equal(x.status,'partial');assert.equal(kind(x,'arrival-self-exit').state,'held');
});

test('生年忌与到达宫自化忌不同星也能列入边，生年与出口身份分开',()=>{
 let g=graph();const birth=g.natal.find(e=>e.kind==='忌'),target=['田宅','夫妻','兄弟','财帛'].find(n=>g.edges.find(e=>e.from===n&&e.kind==='忌').star!==birth.star),self=g.edges.find(e=>e.from===target&&e.kind==='忌');
 g=moveStar(g,self.star,target);g=moveStar(g,birth.star,target);
 const use=['福德','迁移','命宫'].find(n=>n!==target),r=reviewFeixingContactKinds(g,roles(g,target,[use])),k=kind(r,'arrival-self-exit'),m=k.matches.find(m=>m.condition.selfExitId===self.id);
 assert.equal(k.state,'met');assert.ok(m.originIds.includes(birth.id));assert.ok(!m.originIds.includes(self.id));assert.notEqual(birth.star,self.star);assert.ok(m.condition.paths.some(p=>p.originId===birth.id&&p.entryId===birth.id&&p.edgeIds.at(-1)===self.id));
});

test('多个来源共用同一自化出口只列一个出口组，路径止于出口且不重复来源身份',()=>{
 let g=graph();for(const n of ['田宅','福德','夫妻'])g=moveStar(g,g.edges.find(e=>e.from===n&&e.kind==='忌').star,'夫妻');
 const r=reviewFeixingContactKinds(g,roles(g,'田宅',['福德','迁移'])),k=kind(r,'arrival-self-exit'),ids=k.matches.map(m=>m.condition.selfExitId);assert.equal(ids.length,new Set(ids).size);
 for(const m of k.matches){assert.equal(m.originIds.length,new Set(m.originIds).size);for(const p of m.condition.paths){assert.equal(p.edgeIds.at(-1),m.condition.selfExitId);assert.equal(p.edgeIds.filter(id=>id===m.condition.selfExitId).length,1);assert.ok(p.edgeIds.length>=2);assert.ok(m.edges.every(e=>e.kind==='忌'));}}
 assert.equal(k.score,undefined);assert.equal(k.strength,undefined);
});

test('未纳入体用联系的用宫出口不自动进入新模式，检查范围仍保留实际路径',()=>{
 let g=graph();const body='田宅',use='福德',bodyIndex=index(g,body),target=g.edges.find(e=>e.kind==='忌'&&e.from!==use&&e.from!=='命宫'&&e.fromBranchIndex!==bodyIndex&&e.fromBranchIndex!==(bodyIndex+6)%12&&e.star!==g.edges.find(e=>e.from===use&&e.kind==='忌').star).from;
 const targetStar=g.edges.find(e=>e.from===target&&e.kind==='忌').star,useStar=g.edges.find(e=>e.from===use&&e.kind==='忌').star,bodyStar=g.edges.find(e=>e.from===body&&e.kind==='忌').star;assert.notEqual(bodyStar,useStar);assert.notEqual(bodyStar,targetStar);
 g=moveStar(g,bodyStar,body);g=moveStar(g,useStar,target);g=moveStar(g,targetStar,target);
 const rr=roles(g,body,[use]),r=reviewFeixingContactKinds(g,rr),k=kind(r,'arrival-self-exit');assert.equal(rr.rows[0].hasContact,false);const useId=g.edges.find(e=>e.from===use&&e.kind==='忌').id;assert.ok(k.coverage.paths.some(p=>p.originId===useId));assert.ok(k.matches.every(m=>!m.originIds.includes(useId)));
});

test('事业学业置产的新模式各用补充原文，原位引用角色及候选依据独立保留',async()=>{
 const date='2026-11-29',a=c(),h=professionalPeriods(a,date),packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});
 for(const topic of ['career','study','home']){const r=synthesizeZiweiTopic(buildTopicReading(a,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h))),id=`source:${topic}:ji-contact:arrival-self-exit`,f=r.findings.find(f=>f.id===id);assert.equal(f.status,'ready');assert.ok(f.source.url.endsWith('hot_234680.html'));assert.ok(f.refs.length);assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.fact&&e.roles.length));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(id));assert.ok(f.refs.every(ref=>f.referenceRoles[ref]?.length));const cmp=await compareZiweiSynthesis(packet,topic,date,0,{yieldControl:()=>Promise.resolve()}),row=cmp.rows.find(r=>r.id===id);assert.equal(row.methodId,'zhang-reference');assert.equal(row.status,'different');}
});

test('对宫逐来源清单只列真实非自化入边，先后到达同一来源不拆成两份',()=>{
 const a=c({date:'1972-08-10',time:'01:30'}),g=buildFeixingGraph(a),p=resolveFeixingRoleProfile(g,'family'),rr=analyzeFeixingRoles(g,p.bodyIndex,p.useIndices),before=JSON.stringify([g,rr]),r=reviewFeixingContactKinds(g,rr),k=kind(r,'opposite-sides');assert.ok(k.matches.length);assert.equal(k.source,FEIXING_OPPOSITE_SOURCE);
 let sameOrigin=false;
 for(const m of k.matches){const cc=m.condition;assert.equal((cc.sides[0].index+6)%12,cc.sides[1].index);assert.equal(cc.originArrivals.length,new Set(cc.originArrivals.map(x=>x.originId)).size);assert.deepEqual([...cc.originArrivals.map(x=>x.originId)].sort(),[...m.originIds].sort());
  for(const row of cc.originArrivals){const original=r.origins.find(o=>o.id===row.originId);assert.ok(original&&!original.edge.self);if(row.left.length&&row.right.length)sameOrigin=true;for(const [i,key] of ['left','right'].entries())for(const arrival of row[key]){const path=arrival.prefix.map(id=>m.edges.find(e=>e.id===id));assert.equal(path[0].id,row.originId);assert.equal(path.at(-1).id,arrival.entryId);assert.equal(path.at(-1).self,false);assert.equal(path.at(-1).toBranchIndex,cc.sides[i].index);assert.deepEqual(path.map(e=>e.id),original.steps.slice(0,path.length).map(s=>s.edge.id));}}
 }assert.ok(sameOrigin);assert.equal(JSON.stringify([g,rr]),before);
});

test('两侧尚未共路的来源配对与实际共用路段可各自展开，不制造跨侧直接边',()=>{
 const g=buildFeixingGraph(c({date:'1972-08-10',time:'01:30'})),p=resolveFeixingRoleProfile(g,'family'),r=reviewFeixingContactKinds(g,analyzeFeixingRoles(g,p.bodyIndex,p.useIndices)),matches=kind(r,'opposite-sides').matches;assert.ok(matches.some(m=>m.condition.independentPairs.length));assert.ok(matches.some(m=>m.condition.sharedEdgeIds.length));
 for(const m of matches){const cc=m.condition,left=cc.originArrivals.flatMap(x=>x.left.flatMap(a=>a.prefix)),right=cc.originArrivals.flatMap(x=>x.right.flatMap(a=>a.prefix));assert.deepEqual(cc.sharedEdgeIds,[...new Set(left.filter(id=>right.includes(id)))].sort());for(const [a,b] of cc.independentPairs){assert.notEqual(a,b);const aa=cc.originArrivals.find(r=>r.originId===a),bb=cc.originArrivals.find(r=>r.originId===b);assert.ok(aa.left.some(x=>bb.right.some(y=>!x.prefix.some(id=>y.prefix.includes(id))))||bb.left.some(x=>aa.right.some(y=>!x.prefix.some(id=>y.prefix.includes(id)))));}
 const checks=feixingContactMatchChecks(m,r.origins);assert.ok(checks.some(c=>c.id.includes(':origin:')));assert.equal(new Set(checks.map(c=>c.id)).size,checks.length);assert.ok(m.edges.every(e=>g.edges.some(x=>x.id===e.id)||g.natal.some(x=>x.id===e.id)));}
});

test('缺生年仍保留已知对宫两侧来源，待核身份不由清单补造',()=>{
 const full=buildFeixingGraph(c({date:'1972-08-10',time:'01:30'})),g={...full,natal:[]},p=resolveFeixingRoleProfile(g,'family'),r=reviewFeixingContactKinds(g,analyzeFeixingRoles(g,p.bodyIndex,p.useIndices)),k=kind(r,'opposite-sides');assert.equal(r.status,'partial');assert.equal(k.coverage.natalStatus,'held');assert.ok(k.matches.length);assert.ok(k.matches.every(m=>m.condition.originArrivals.every(row=>!row.originId.startsWith('natal:'))));assert.ok(!r.origins.some(o=>o.edge.from==='生年'));assert.ok(k.matches.every(m=>feixingContactMatchChecks(m,r.origins).length>1));
});

test('三主题综合逐项检查保留两侧实际路径，候选比较能识别相同摘要下的不同侧别',()=>{
 const date='2026-11-29',a=c({time:'18:30'}),h=professionalPeriods(a,date);
 for(const topic of ['career','study','home']){const r=synthesizeZiweiTopic(buildTopicReading(a,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h))),id=`source:${topic}:ji-contact:opposite-sides`,f=r.findings.find(f=>f.id===id);assert.equal(f.source.url,FEIXING_OPPOSITE_SOURCE.url);assert.ok(f.condition.matches.some(m=>m.originArrivals.length));assert.ok(f.checks.some(c=>c.id.includes(':origin:')));assert.ok(evidenceForZiweiFinding(r,f).every(e=>e.fact&&e.roles.length));const changed=structuredClone(r),cf=changed.findings.find(f=>f.id===id),m=cf.condition.matches.find(m=>m.originArrivals.some(row=>row.left.length!==row.right.length)),row=m.originArrivals.find(row=>row.left.length!==row.right.length);[row.left,row.right]=[row.right,row.left];assert.equal(cf.text,f.text);assert.equal(compareSynthesizedReadings([{id:'a',result:r},{id:'b',result:changed}]).find(x=>x.id===id).status,'different');}
});
