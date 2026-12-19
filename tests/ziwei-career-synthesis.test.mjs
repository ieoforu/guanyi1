import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(candidate,topic='career')=>{const h=professionalPeriods(candidate,'2026-11-28');return synthesizeZiweiTopic(buildTopicReading(candidate,topic,h),analyzeZiweiLayers(candidate,topic,h,fixtureLayerQuery(h)));};
const finding=(r,id)=>r.findings.find(f=>f.id==='source:career:'+id);
const immediate={yieldControl:()=>Promise.resolve()};

test('事业综合阅读接入已核宫干、生年和禄运输事实，每项回到独立出处',()=>{
 const a=c(),before=JSON.stringify(a),r=read(a);assert.equal(r.status,'ready');
 for(const id of ['lu','power','birth','lu-transport','integration'])assert.equal(finding(r,id).status,'ready');
 assert.equal(finding(r,'lu').source.url,'https://www.transtar-csft-liang.url.tw/hot_162461.html');assert.equal(finding(r,'power').source.url,'https://www.transtar-csft-liang.url.tw/hot_125101.html');assert.equal(finding(r,'lu-transport').source.url,'https://www.transtar-csft-liang.url.tw/hot_118673.html');
 for(const f of r.findings)for(const ref of f.refs)assert.ok(r.evidence.some(e=>e.id===ref&&e.fact));
 assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.equal(JSON.stringify(a),before);assert.match(finding(r,'integration').qualification,/不是新核定的作者组合规则/);
});

test('源文冲突的田宅化权不升格为已完成合读，已知飞化事实保留',()=>{
 // Obtain the explicit 23-point candidate using the actual comparison policy.
 const late=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}).candidates[1],r=read(late);
 assert.equal(r.status,'partial');assert.equal(finding(r,'power').status,'held');assert.match(finding(r,'power').text,/正文存在不一致/);assert.equal(finding(r,'integration').status,'held');
 assert.equal(finding(r,'lu').status,'ready');assert.ok(finding(r,'power').refs.every(id=>r.evidence.find(e=>e.id===id).fact.to==='田宅'));
});

test('缺生年只暂停生年与完整汇集，宫干条件与实际运输关系仍可查',()=>{
 const a=c();a.chart.rawDates.chineseDate.yearly=[];const r=read(a);assert.equal(r.status,'partial');assert.equal(finding(r,'birth').status,'held');assert.equal(finding(r,'lu-transport').status,'held');assert.equal(finding(r,'lu').status,'ready');assert.equal(finding(r,'power').status,'ready');
 assert.ok(finding(r,'lu-transport').refs.length);assert.ok(!r.evidence.some(e=>e.fact?.from==='生年'));assert.match(finding(r,'lu-transport').text,/生年四化资料不足/);
});

test('软件四化覆盖不改变网页事业条件，不将其他主题自动套入事业课件',()=>{
 const a=c({transformationTable:'software'}),b=c({transformationTable:'transcription'}),ra=read(a),rb=read(b);
 assert.deepEqual(ra.evidence.filter(e=>e.id.startsWith('feixing:')),rb.evidence.filter(e=>e.id.startsWith('feixing:')));
 for(const topic of ['business','romance','home']){const r=read(a,topic);assert.ok(!r.findings.some(f=>f.id.startsWith('source:career:')));}
});

test('综合候选比较纳入宫干与运输来源：缺资料及同样源文待核不判一致',async()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),r=await compareZiweiSynthesis(p,'career','2026-11-28',0,immediate);
 assert.equal(r.rows.find(r=>r.id==='source:career:lu').status,'different');assert.equal(r.rows.find(r=>r.id==='source:career:lu-transport').status,'different');assert.equal(r.rows.find(r=>r.id==='source:career:power').status,'held');
 const b=p.candidates[1],same=await compareZiweiSynthesis({candidates:[b,{...b,id:'same-held'}]},'career','2026-11-28',0,immediate);assert.equal(same.rows.find(r=>r.id==='source:career:power').status,'held');assert.equal(same.rows.find(r=>r.id==='source:career:lu').status,'same');
});

test('同一边多处使用只留一份依据，运输、来源及异曜排除保持角色',()=>{
 const r=read(c({date:'2024-02-09',time:'23:30'})),t=finding(r,'lu-transport');assert.ok(t.refs.length);
 assert.equal(new Set(t.refs).size,t.refs.length);const es=t.refs.map(id=>r.evidence.find(e=>e.id===id));assert.ok(es.some(e=>e.roles.includes('禄的运输关系')));assert.ok(es.some(e=>e.roles.includes('同宫异曜禄，未纳入转运')));
 assert.ok(!t.qualification.includes('提高概率'));const integration=finding(r,'integration');assert.ok(integration.refs.some(id=>id.startsWith('natal:'))||r.findings.find(f=>f.id==='anchor').condition.empty);
});
