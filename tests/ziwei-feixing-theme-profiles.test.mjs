import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {resolveFeixingRoleProfile,matchFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
import {traceFeixingLu} from '../src/ziweiFeixingLu.js';
import {reviewFeixingProfileLu} from '../src/ziweiFeixingProfileLu.js';
import {buildZiweiCareerSynthesis} from '../src/ziweiCareerSynthesis.js';
import {buildZiweiStudySynthesis} from '../src/ziweiStudySynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const graph=()=>buildFeixingGraph(candidate()),names=(g,indices)=>indices.map(i=>g.edges.find(e=>e.fromBranchIndex===i).from);
const read=(a,topic='career',date='2026-11-29')=>{const h=professionalPeriods(a,date);return synthesizeZiweiTopic(buildTopicReading(a,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h)));};

test('事业成就与读书学历按正文分别选兄弟、父母为体，搭桥不成为主用宫',()=>{
 const g=graph(),before=JSON.stringify(g),career=resolveFeixingRoleProfile(g,'career-achievement'),study=resolveFeixingRoleProfile(g,'study');
 for(const p of [career,study]){assert.equal(p.status,'ready');assert.deepEqual(names(g,p.useIndices),['命宫','福德','迁移']);assert.deepEqual(p.optionalPalaces,[]);assert.match(p.profile.source.url,/119161/);assert.ok(matchFeixingRoleProfile(g,p.bodyIndex,p.useIndices,p.profile.id));assert.equal(matchFeixingRoleProfile(g,p.bodyIndex,[...p.useIndices,p.bridgePalaces.find(b=>b.index!==p.bodyIndex).index],p.profile.id),null);}
 assert.deepEqual(names(g,[career.bodyIndex]),['兄弟']);assert.deepEqual(names(g,[study.bodyIndex]),['父母']);assert.deepEqual(study.bridgePalaces.map(p=>p.name),['疾厄','交友','官禄','田宅']);assert.ok(career.bridgePalaces.some(p=>p.name==='兄弟'));assert.equal(JSON.stringify(g),before);
});

test('实际学业范围外的子女廉贞禄与兄弟天同禄另列，不借它们延长主起点运输',()=>{
 const g=graph(),before=JSON.stringify(g),r=reviewFeixingProfileLu(g,'study'),body=r.paths[0].trace,use=r.paths.find(p=>p.from==='福德').trace,all=traceFeixingLu(g,'父母');
 assert.equal(r.status,'ready');assert.equal(body.stop,'outside-scope');assert.equal(body.steps.length,1);assert.ok(body.steps[0].outsideLu.some(e=>e.from==='子女'&&e.star==='廉贞'));assert.equal(body.steps[0].donors.length,0);assert.ok(all.steps.length>body.steps.length);assert.equal(use.stop,'outside-scope');assert.ok(use.steps[0].outsideLu.some(e=>e.from==='兄弟'));
 for(const p of r.paths)for(const o of p.trace.origins)assert.ok(o.from==='生年'||r.allowedFrom.includes(o.from));assert.ok(!body.origins.some(e=>e.from==='子女'));assert.equal(JSON.stringify(g),before);
});

test('事业体宫兄弟兼搭桥只保留一个原位，福德同曜来接时保持原始禄身份',()=>{
 const r=reviewFeixingProfileLu(graph(),'career-achievement');assert.equal(r.palaces.length,12);assert.equal(r.palaces.filter(p=>p.name==='兄弟').length,1);assert.deepEqual(r.palaces.find(p=>p.name==='兄弟').roles,['体宫','论禄搭桥']);
 const contact=r.contacts.find(c=>c.from==='福德');assert.equal(contact.state,'met');assert.match(contact.entries[0].text,/用宫路径第1步.*天同/);assert.ok(contact.entries[0].edgeIds.includes(r.paths[0].trace.initial.id));assert.ok(r.paths.every(p=>p.trace.origins.every(e=>e.kind==='禄')));assert.equal(r.score,undefined);
});

test('范围内同宫异曜、范围外同曜及无禄的权分别保留，不互换承接条件',()=>{
 const g=graph(),r=reviewFeixingProfileLu(g,'study');
 for(const p of r.paths)for(const s of p.trace.steps){assert.ok(s.donors.every(d=>d.edge.star===s.edge.star&&d.edge.toBranchIndex===s.edge.toBranchIndex));assert.ok(s.excludedLu.every(e=>e.star!==s.edge.star));assert.ok(s.outsideLu.every(e=>e.star===s.edge.star&&!r.allowedFrom.includes(e.from)));if(!s.donors.length)assert.deepEqual(s.powers,[]);}
 const plain=traceFeixingLu(g,'父母'),explicit=traceFeixingLu(g,'父母',{});assert.deepEqual(plain,explicit);assert.equal(plain.scope,null);
});

test('缺生年只暂停完整来源，已知体用位置、同曜承接及宫干运输仍留可核事实',()=>{
 const g=graph(),r=reviewFeixingProfileLu({...g,natal:[]},'career-achievement');assert.equal(r.status,'partial');assert.equal(r.paths.length,4);assert.ok(r.paths.every(p=>p.trace.status==='partial'));assert.equal(r.contacts.find(c=>c.from==='福德').state,'met');assert.equal(r.contacts.find(c=>c.from==='命宫').state,'held');assert.ok(r.paths.every(p=>!p.trace.origins.some(e=>e.from==='生年')));
 for(const [topic,builder] of [['career',buildZiweiCareerSynthesis],['study',buildZiweiStudySynthesis]]){const a=candidate();a.chart.rawDates.chineseDate.yearly=[];const out=builder(a);assert.equal(out.findings.find(f=>f.id===`source:${topic}:roles`).status,'ready');assert.equal(out.findings.find(f=>f.id===`source:${topic}:profile-lu`).status,'held');assert.ok(out.evidence.every(e=>e.fact.from!=='生年'));}
});

test('两主题综合接入体用、四类忌条件及范围禄，引用角色不污染既有单宫条目',()=>{
 for(const [topic,builder] of [['career',buildZiweiCareerSynthesis],['study',buildZiweiStudySynthesis]]){
  const out=builder(candidate()),r=read(candidate(),topic),roles=r.findings.find(f=>f.id===`source:${topic}:roles`);assert.equal(roles.status,'ready');assert.equal(new Set(out.evidence.map(e=>e.id)).size,out.evidence.length);assert.ok(out.findings.every(f=>f.refs.every(id=>f.referenceRoles[id]?.length)));assert.ok(r.findings.filter(f=>f.id.startsWith(`source:${topic}:ji-contact:`)).every(f=>f.condition.coverage.useIndices.length===3));assert.ok(r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(roles.id));
  for(const f of out.findings)assert.ok(evidenceForZiweiFinding(out,f).every(e=>e?.fact));assert.equal(new Set(roles.refs).size,roles.refs.length);assert.ok(!JSON.stringify(r.findings.find(f=>f.id===`source:${topic}:lu`).referenceRoles).includes('搭桥'));
 }
});

test('同样待核不判一致，真实候选的主宫和路径差异进入独立资料比较',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});
 for(const topic of ['career','study']){const r=await compareZiweiSynthesis(packet,topic,'2026-11-29',0,{yieldControl:()=>Promise.resolve()}),rows=r.rows.filter(r=>r.id.startsWith(`source:${topic}:ji-contact:`));assert.equal(rows.length,5);assert.ok(rows.some(r=>r.status==='different'));assert.equal(r.rows.find(r=>r.id===`source:${topic}:roles`).status,'different');}
 const a=candidate(),b=candidate();a.chart.rawDates.chineseDate.yearly=[];b.chart.rawDates.chineseDate.yearly=[];const records=[a,b].map((a,i)=>({id:String(i),result:read(a,'study')}));assert.equal(compareSynthesizedReadings(records).find(r=>r.id==='source:study:profile-lu').status,'held');assert.equal(compareSynthesizedReadings(records).find(r=>r.id==='source:study:roles').status,'same');
});

test('软件表和查询年月不改变本命选宫、搭桥及范围路径，其他主题不自动借用',()=>{
 for(const topic of ['career','study']){const a=candidate(),other=candidate({transformationTable:'transcription'}),left=read(a,topic),right=read(other,topic,'2027-04-01');for(const id of ['roles','profile-lu','ji-contact:same-palace']){const key=`source:${topic}:${id}`,x=left.findings.find(f=>f.id===key),y=right.findings.find(f=>f.id===key);assert.deepEqual(x.condition,y.condition);}}
 for(const topic of ['romance','home','move','family'])assert.ok(!read(candidate(),topic).findings.some(f=>f.id==='source:career:profile-lu'||f.id==='source:study:profile-lu'));
});

test('坏框架、缺必要宫位、未知配置和错误范围明确暂停，不让缓存状态补齐',()=>{
 const g=graph();assert.equal(reviewFeixingProfileLu(g,'unknown').status,'held');assert.equal(reviewFeixingProfileLu(g,'family').status,'held');assert.equal(reviewFeixingProfileLu(null,'study').status,'held');assert.equal(reviewFeixingProfileLu({...g,edges:g.edges.slice(1)},'study').status,'held');
 for(const allowedFrom of [[],['父母','父母'],['未知'],['命宫'],'父母'])assert.equal(traceFeixingLu(g,'父母',{allowedFrom}).status,'held');
 const bad=candidate();bad.chart.palaces=[];for(const builder of [buildZiweiCareerSynthesis,buildZiweiStudySynthesis])assert.ok(builder(bad).findings.every(f=>f.status==='held'));
});

