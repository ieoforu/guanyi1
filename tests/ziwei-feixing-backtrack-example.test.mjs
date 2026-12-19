import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {resolveFeixingRoleProfile} from '../src/ziweiFeixingProfiles.js';
import {reviewFeixingBacktrackExample} from '../src/ziweiFeixingBacktrackExample.js';
// Teaching input matching the published structural facts, not a claim about
// the original subject's unknown full birthday or the omitted auxiliary stars.
const graph=(time='01:30')=>buildFeixingGraph(buildProfessionalChart({date:Lunar.fromYmd(1972,7,2).getSolar().toYmd(),time,gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0]);
function roles(g,id='family'){const p=resolveFeixingRoleProfile(g,id);return analyzeFeixingRoles(g,p.bodyIndex,p.useIndices);}
test('网页公布条件齐备时逐步复核指定七步，异星同宫与指定回溯点分开',()=>{
 const g=graph(),before=JSON.stringify(g),r=reviewFeixingBacktrackExample(g,roles(g));assert.equal(r.status,'matched');assert.ok(r.conditions.every(c=>c.state==='met'));assert.equal(r.steps.length,7);
 const first=r.steps.find(s=>s.id==='meet');assert.notEqual(first.edges[0].star,first.edges[1].star);assert.ok(first.edges.every(e=>e.to==='夫妻'));
 const back=r.steps.find(s=>s.id==='backtrack');assert.match(back.text,/本例夫妻原已承接命忌/);assert.ok(back.edges.some(e=>e.from==='命宫'&&e.to==='夫妻'));assert.equal(JSON.stringify(g),before);
});
test('夫妻和子女的运输边不冒充新增来源，同一来源跨步骤保留标识',()=>{
 const g=graph(),r=reviewFeixingBacktrackExample(g,roles(g));assert.equal(new Set(r.originIds).size,5);assert.ok(r.transportIds.every(id=>!r.originIds.includes(id)));
 assert.deepEqual(r.steps.find(s=>s.id==='transport-a').originIds,r.steps.find(s=>s.id==='meet').originIds);assert.deepEqual(r.steps.find(s=>s.id==='transport-b').originIds,r.steps.find(s=>s.id==='opposition-b').originIds);
 assert.deepEqual(r.steps.at(-1).originIds,r.originIds);assert.equal(r.score,undefined);assert.equal(r.strength,undefined);
});
test('体用改变和位置条件不齐都不套例，生年缺失保持部分待核',()=>{
 const g=graph();assert.equal(reviewFeixingBacktrackExample(g,roles(g,'property')).status,'not-applicable');
 const other=graph('03:30'),unmatched=reviewFeixingBacktrackExample(other,roles(other));assert.equal(unmatched.status,'not-matched');assert.equal(unmatched.steps.length,0);assert.ok(unmatched.conditions.some(c=>c.state==='not-met'));
 g.natal=[];const partial=reviewFeixingBacktrackExample(g,roles(g));assert.equal(partial.status,'partial');assert.equal(partial.steps.length,0);assert.equal(partial.conditions.find(c=>c.id==='birth').state,'held');
});
test('不完整四化图不进入例题核对；用宫顺序变化不改变条件',()=>{
 const g=graph(),rr=roles(g),a=reviewFeixingBacktrackExample(g,rr);rr.rows.reverse();assert.deepEqual(reviewFeixingBacktrackExample(g,rr),a);
 g.edges.pop();assert.equal(reviewFeixingBacktrackExample(g,rr).status,'held');assert.equal(reviewFeixingBacktrackExample(null,null).status,'held');
});
