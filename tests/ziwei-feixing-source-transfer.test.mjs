import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {resolveFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {reviewFeixingSourceTransfer} from '../src/ziweiFeixingSourceTransfer.js';
import {reviewFeixingConfluence} from '../src/ziweiFeixingConfluence.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],graph=()=>buildFeixingGraph(c());
const ji=(g,name)=>g.edges.find(e=>e.from===name&&e.kind==='忌'),index=(g,name)=>ji(g,name).fromBranchIndex;
const roles=(g,body='田宅',uses=['兄弟','财帛'])=>analyzeFeixingRoles(g,index(g,body),uses.map(n=>index(g,n)));
function moveStar(g,star,to){const p=g.edges.find(e=>e.from===to),move=e=>e.star===star?{...e,to,toBranch:p.fromBranch,toBranchIndex:p.fromBranchIndex,self:e.fromBranchIndex===p.fromBranchIndex}:e;return {...g,edges:g.edges.map(move),natal:g.natal.map(move)};}
function selfFixture(){let g=graph();for(const n of ['田宅','福德','夫妻'])g=moveStar(g,ji(g,n).star,'夫妻');return g;}

test('公开壬年结构的巨门文曲同宫承接，下一条太阴忌只作运输不新增夫妻来源',()=>{
 const a=c({date:Lunar.fromYmd(1972,7,2).getSolar().toYmd(),time:'01:30'}),g=buildFeixingGraph(a),p=resolveFeixingRoleProfile(g,'family'),rr=analyzeFeixingRoles(g,p.bodyIndex,p.useIndices),r=reviewFeixingSourceTransfer(g,rr),t=r.transfers.find(t=>t.name==='夫妻');assert.equal(r.status,'ready');assert.ok(t);assert.equal(t.carrier.star,'太阴');assert.equal(t.carrier.to,'财帛');assert.equal(t.stop,'continue');for(const name of ['命宫','福德'])assert.ok(t.outgoingOriginIds.includes(ji(g,name).id));assert.ok(!t.outgoingOriginIds.includes(t.carrier.id));assert.ok(t.arrivals.some(a=>a.entry.star==='巨门'));assert.ok(t.arrivals.some(a=>a.entry.star==='文曲'));assert.equal(t.edges.filter(e=>e.id===t.carrier.id).length,1);assert.equal(r.score,undefined);
});

test('每处继续运输都有真实到达及下一步原始边，载运身份只取未走过该边的来源',()=>{
 const g=graph(),rr=roles(g,'田宅',['兄弟','财帛','命宫','福德','迁移']),r=reviewFeixingSourceTransfer(g,rr),audit=reviewFeixingConfluence(g,rr),origins=new Map(audit.origins.map(o=>[o.id,o]));assert.ok(r.transfers.length);
 for(const t of r.transfers){assert.ok(t.arrivals.length>=2);assert.equal(t.originIds.length,new Set(t.originIds).size);assert.equal(t.outgoingOriginIds.length,new Set(t.outgoingOriginIds).size);assert.ok(t.outgoingOriginIds.every(id=>t.originIds.includes(id)&&id!==t.carrier.id));for(const a of t.arrivals){assert.equal(a.entry.toBranchIndex,t.index);assert.ok(!a.entry.self);assert.equal(a.alreadyTransported,a.prefix.includes(t.carrier.id));if(t.outgoingOriginIds.includes(a.originId)){const path=origins.get(a.originId).steps,at=path.findIndex(s=>!s.edge.self&&s.edge.toBranchIndex===t.index);assert.equal(path[at+1].edge.id,t.carrier.id);}}}
});

test('已作为原始起点走过运输边的财帛来源单列重复，不借同宫返回再延长',()=>{
 const g=graph(),r=reviewFeixingSourceTransfer(g,roles(g)),t=r.transfers.find(t=>t.repeatedOriginIds.includes(t.carrier.id));assert.ok(t);assert.ok(!t.outgoingOriginIds.includes(t.carrier.id));assert.ok(t.arrivals.find(a=>a.originId===t.carrier.id).alreadyTransported);assert.ok(t.outgoingOriginIds.length);assert.match(t.text,/已走过此边的来源另列/);
});

test('共同到达自化出口时保留原始入边与出口身份，停止且不新增出口来源',()=>{
 const g=selfFixture(),r=reviewFeixingSourceTransfer(g,roles(g,'田宅',['福德'])),t=r.transfers.find(t=>t.name==='夫妻');assert.ok(t);assert.equal(t.stop,'self');assert.equal(t.carrier.self,true);assert.deepEqual(t.outgoingOriginIds,[]);assert.ok(t.exitOriginIds.includes(ji(g,'田宅').id));assert.ok(t.exitOriginIds.includes(ji(g,'福德').id));assert.ok(!t.originIds.includes(t.carrier.id));assert.ok(r.origins.every(o=>!o.edge.self));assert.equal(t.edges.filter(e=>e.id===t.carrier.id).length,1);
});

test('未列同宫承接与生年不足分开，已知异源承接不因缺生年而丢失',()=>{
 let g=graph();for(const n of ['田宅','福德','命宫'])g=moveStar(g,ji(g,n).star,n);g=moveStar(g,g.natal.find(e=>e.kind==='忌').star,'命宫');const ready=reviewFeixingSourceTransfer(g,roles(g,'田宅',['福德']));assert.equal(ready.status,'ready');assert.equal(ready.state,'not-seen');assert.deepEqual(ready.transfers,[]);const missing={...g,natal:[]},held=reviewFeixingSourceTransfer(missing,roles(missing,'田宅',['福德']));assert.equal(held.status,'partial');assert.equal(held.state,'held');assert.ok(held.scope.paths.length);
 const known={...selfFixture(),natal:[]},partial=reviewFeixingSourceTransfer(known,roles(known,'田宅',['福德']));assert.equal(partial.status,'partial');assert.equal(partial.state,'met');assert.ok(partial.transfers.some(t=>t.name==='夫妻'));
});

test('用宫选择顺序不改变来源与运输事实，查看不修改图或已选体用',()=>{
 const g=graph(),rr=roles(g,'田宅',['兄弟','财帛','福德']),before=JSON.stringify([g,rr]),a=reviewFeixingSourceTransfer(g,rr),b=reviewFeixingSourceTransfer(g,roles(g,'田宅',['福德','财帛','兄弟']));assert.deepEqual(a,b);assert.equal(JSON.stringify([g,rr]),before);
});

test('旧路径标记不控制当前图，完整图及有效体用不足时暂停',()=>{
 const g=graph(),rr=roles(g),a=reviewFeixingSourceTransfer(g,rr);rr.body.name='旧体';rr.rows.forEach(r=>{r.name='旧用';r.hasContact=false;r.path.steps=[];});assert.deepEqual(reviewFeixingSourceTransfer(g,rr),a);
 for(const mutate of [g=>g.edges.pop(),g=>g.edges[0].star='假星',g=>g.edges[0].toBranchIndex=99]){const x=graph(),p=roles(x);mutate(x);assert.equal(reviewFeixingSourceTransfer(x,p).status,'held');}const invalid=roles(g);invalid.rows[0].index=invalid.body.index;assert.equal(reviewFeixingSourceTransfer(g,invalid).status,'held');assert.equal(reviewFeixingSourceTransfer(null,null).status,'held');
});

test('网页表承接不被软件所选四化表覆盖，完整检查范围与原始身份保持',()=>{
 const a=graph(),b=buildFeixingGraph(c({transformationTable:'transcription'}));assert.deepEqual(reviewFeixingSourceTransfer(a,roles(a)),reviewFeixingSourceTransfer(b,roles(b)));assert.ok(reviewFeixingSourceTransfer(a,roles(a)).checkedEdges.every(e=>e.kind==='忌'));
});

test('事业学业置产接入来源运输，选宫与承接各有依据；真实候选差异进入独立比较',async()=>{
 const a=c(),date='2026-11-29',h=professionalPeriods(a,date),packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});
 for(const topic of ['career','study','home']){const r=synthesizeZiweiTopic(buildTopicReading(a,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h))),id=`source:${topic}:ji-source-transfer`,f=r.findings.find(f=>f.id===id);assert.equal(f.status,'ready');assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(id));assert.ok(f.refs.length);const own=evidenceForZiweiFinding(r,f);assert.ok(own.every(e=>e.fact&&e.roles.length));assert.ok(own.some(e=>e.fact.scope==='feixing-ji-transfer-scope'&&e.source.url.endsWith('hot_234680.html')));assert.ok(own.some(e=>e.fact.scope==='feixing-ji-transfer-selection'&&!e.source.url.endsWith('hot_234680.html')));assert.ok(own.filter(e=>e.fact.scope==='feixing-ji-source-transfer').every(e=>e.source.url.endsWith('hot_234680.html')));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);const cmp=await compareZiweiSynthesis(packet,topic,date,0,{yieldControl:()=>Promise.resolve()}),row=cmp.rows.find(r=>r.id===id);assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');assert.match(f.qualification,/不评分/);}
});

