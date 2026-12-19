import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {createZiweiRoleScope,evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(a,topic='career',date='2026-11-29')=>{const h=professionalPeriods(a,date);return synthesizeZiweiTopic(buildTopicReading(a,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h)));};
const records=(a,b)=>[{id:'a',label:'a',result:a,interactionsComplete:true},{id:'b',label:'b',result:b,interactionsComplete:true}];

test('同一命盘换查询年份，本命条目不因其他流年引用角色变化而产生假差异',()=>{
 const a=c(),r=compareSynthesizedReadings(records(read(a),read(a,'career','2027-11-29')));
 for(const id of ['anchor','balance','source:wang:borrowing','source:wang:pairs','source:wang:reading:context','source:wang:reading:paired','source:wang:reading:focus'])assert.equal(r.find(r=>r.id===id).status,'same',id);
 assert.equal(r.find(r=>r.id==='source:wang:reading:yearly').status,'different');
});

test('共同事实保留全局角色，但当前条目及比较只使用本条引用角色；真实角色变化仍识别',()=>{
 const a=read(c()),b=structuredClone(a),id='source:wang:reading:context',f=b.findings.find(f=>f.id===id),ref=f.refs[0];
 b.evidence.find(e=>e.id===ref).roles.push('另一条阅读的路径');let rows=compareSynthesizedReadings(records(a,b));assert.equal(rows.find(r=>r.id===id).status,'same');
 f.referenceRoles[ref].push('本条新增角色');rows=compareSynthesizedReadings(records(a,b));assert.equal(rows.find(r=>r.id===id).status,'different');
 const visible=evidenceForZiweiFinding(b,f);assert.ok(!visible.find(e=>e.id===ref).roles.includes('另一条阅读的路径'));visible[0].roles.push('本次显示副本');assert.ok(!f.referenceRoles[ref].includes('本次显示副本'));
});

test('十四主题中每个实际引用均绑定角色，合读链接主宫时也不丢失身份',()=>{
 const a=c(),before=JSON.stringify(a);
 for(const t of PROFESSIONAL_TOPICS){const r=read(a,t.id);for(const f of r.findings){assert.ok(f.referenceRoles,f.id);for(const id of f.refs)assert.ok(f.referenceRoles[id]?.length,`${t.id}/${f.id}/${id}`);}}
 assert.equal(JSON.stringify(a),before);
});

test('关系双起点和文献年度分别展示本条角色，不把其他来源路径混入',()=>{
 const r=read(c({time:'08:00'}),'romance'),life=r.findings.find(f=>f.id==='source:romance:life'),transport=r.findings.find(f=>f.id==='source:romance:spouse-transport'),year=r.findings.find(f=>f.id==='source:wang:reading:yearly');
 assert.deepEqual(evidenceForZiweiFinding(r,life)[0].roles,['命宫禄起点']);assert.ok(evidenceForZiweiFinding(r,transport).every(e=>e.roles.every(role=>role.includes('夫妻'))));assert.ok(evidenceForZiweiFinding(r,year).every(e=>e.roles.every(role=>role.startsWith('流年'))));
 const shared=r.evidence.find(e=>e.id===life.refs[0]);assert.ok(shared.roles.length>life.referenceRoles[shared.id].length);
});

test('角色快照去重、条目结束后隔离下一条；兼容旧条目并保留缺依据状态',()=>{
 const s=createZiweiRoleScope();s.record('x','a');s.record('x','a');const a=s.finish({refs:['x']});s.record('x','b');const b=s.finish({refs:['x']});assert.deepEqual(a.referenceRoles,{x:['a']});assert.deepEqual(b.referenceRoles,{x:['b']});
 const input={evidence:[{id:'x',roles:['旧角色'],fact:{name:'x'}}]},legacy=evidenceForZiweiFinding(input,{refs:['x','missing']});assert.deepEqual(legacy[0].roles,['旧角色']);assert.equal(legacy[1],undefined);
 const held={id:'a',result:{findings:[{id:'anchor',status:'ready',refs:['missing']}],evidence:[]}};assert.equal(compareSynthesizedReadings([held,{...held,id:'b'}])[0].status,'held');
});
