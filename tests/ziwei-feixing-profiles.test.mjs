import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {resolveFeixingRoleProfile,matchFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0];
const g=buildFeixingGraph(c),name=i=>g.edges.find(e=>e.kind==='忌'&&e.fromBranchIndex===i).from;

test('家道与置产按来源分别解析宫名，不把资金宫位遗漏或套用家道三宫',()=>{
 const before=JSON.stringify(g),family=resolveFeixingRoleProfile(g,'family'),property=resolveFeixingRoleProfile(g,'property');
 assert.equal(family.status,'ready');assert.equal(property.status,'ready');assert.equal(name(property.bodyIndex),'田宅');
 assert.deepEqual(family.useIndices.map(name),['命宫','福德','迁移']);assert.deepEqual(property.useIndices.map(name),['兄弟','财帛']);
 assert.deepEqual(property.optionalPalaces.map(p=>p.name),['命宫','疾厄','福德','迁移','父母']);
 assert.notEqual(family.profile.source.url,property.profile.source.url);assert.equal(JSON.stringify(g),before);
});

test('可参酌宫位只由用户加看；去掉必要宫位或新增其他宫位归为手动配置',()=>{
 const p=resolveFeixingRoleProfile(g,'property'),extra=p.optionalPalaces[0];
 const match=matchFeixingRoleProfile(g,p.bodyIndex,[...p.useIndices,extra.index],'property');assert.deepEqual(match.added,['命宫']);
 assert.equal(matchFeixingRoleProfile(g,p.bodyIndex,p.useIndices.slice(1),'property'),null);
 const other=g.edges.find(e=>e.kind==='忌'&&e.from==='交友').fromBranchIndex;
 assert.equal(matchFeixingRoleProfile(g,p.bodyIndex,[...p.useIndices,other],'property'),null);
 assert.equal(matchFeixingRoleProfile(g,p.bodyIndex,[...p.useIndices,...p.useIndices],'property'),null);
 assert.equal(matchFeixingRoleProfile(g,p.bodyIndex,p.useIndices,'family'),null);
});

test('按宫名解析而非固定地支；缺失、重复宫名及未知来源配置明确暂停',()=>{
 const shifted={...g,edges:g.edges.map(e=>({...e,fromBranchIndex:(e.fromBranchIndex+5)%12}))};
 const p=resolveFeixingRoleProfile(g,'property'),q=resolveFeixingRoleProfile(shifted,'property');
 assert.equal(q.bodyIndex,(p.bodyIndex+5)%12);assert.deepEqual(q.useIndices,p.useIndices.map(i=>(i+5)%12));
 const missing={...g,edges:g.edges.filter(e=>e.from!=='兄弟')};assert.equal(resolveFeixingRoleProfile(missing,'property').status,'held');
 const duplicated={...g,edges:[...g.edges,...g.edges.filter(e=>e.from==='兄弟')]};assert.equal(resolveFeixingRoleProfile(duplicated,'property').status,'held');
 assert.equal(resolveFeixingRoleProfile(g,'unknown').status,'held');
});
