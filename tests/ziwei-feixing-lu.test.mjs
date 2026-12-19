import test from 'node:test';
import assert from 'node:assert/strict';
import {buildFeixingGraph,FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {traceFeixingLu} from '../src/ziweiFeixingLu.js';
import {readFeixingRomance} from '../src/ziweiFeixingRomance.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
// Only the named Lu/transport positions reproduce the teaching example. Other
// stars fill the graph contract; this is not a claimed full birth-chart fixture.
function diagram(){
 const names=['父母','福德','田宅','官禄','交友','迁移','疾厄','财帛','子女','夫妻','兄弟','命宫'],stems=['戊','己','戊','己','庚','辛','壬','癸','甲','乙','丙','丁'];
 const ps=names.map((name,i)=>({name,branchIndex:i,branch:ZIWEI_BRANCHES[i],heavenlyStem:stems[i],majorStars:[],supportStars:[]}));
 const positions={贪狼:11,巨门:0,天机:6,武曲:3,文曲:6,天梁:2,紫微:7,太阴:10,廉贞:11,破军:7,天同:2,太阳:4,文昌:8,左辅:1,右弼:9};
 for(const [name,i] of Object.entries(positions))ps[i][['文昌','文曲','左辅','右弼'].includes(name)?'supportStars':'majorStars'].push({name});
 return buildFeixingGraph({chart:{palaces:ps,rawDates:{chineseDate:{yearly:['乙','巳']}}},options:{config:{mutagens:FEIXING_REFERENCE_TABLE}}});
}
function move(g,star,to){const target=g.edges.find(e=>e.from===to),map=e=>e.star===star?{...e,to,toBranch:target.fromBranch,toBranchIndex:target.fromBranchIndex,self:e.fromBranchIndex===target.fromBranchIndex}:e;return {...g,edges:g.edges.map(map),natal:g.natal.map(map)};}

test('来源例的禄转忌、同曜追禄与追权：运输忌不变成新增忌来源',()=>{
 const g=diagram(),before=JSON.stringify(g),r=traceFeixingLu(g,'田宅');assert.equal(r.status,'ready');assert.equal(r.initial.star,'贪狼');assert.equal(r.initial.to,'命宫');
 assert.deepEqual(r.steps.map(s=>s.edge.star),['巨门','天机','武曲','文曲']);assert.ok(r.steps.every(s=>s.role==='lu-transport'));
 assert.ok(r.steps[0].donors.some(d=>d.edge.from==='迁移'&&d.edge.star==='巨门'));assert.ok(r.steps[0].powers.some(e=>e.from==='财帛'&&e.star==='巨门'));
 assert.ok(r.steps[1].donors.some(d=>d.kind==='生年禄'&&d.edge.star==='天机'));assert.ok(r.steps[2].donors.some(d=>d.kind==='自化禄'&&d.edge.from==='官禄'));
 assert.ok(r.origins.every(e=>e.kind==='禄'));assert.equal(new Set(r.origins.map(e=>e.id)).size,r.origins.length);assert.equal(JSON.stringify(g),before);
});

test('同宫不同曜不满足追禄；没有禄时不能用权独立带出后续',()=>{
 const r=traceFeixingLu(diagram(),'田宅'),last=r.steps.at(-1);assert.equal(last.edge.star,'文曲');assert.equal(last.donors.length,0);assert.ok(last.excludedLu.some(e=>e.star==='天机'));assert.equal(last.powers.length,0);assert.equal(r.stop,'no-donor');
 const selfLu=traceFeixingLu(diagram(),'官禄');assert.equal(selfLu.initial.self,true);assert.notEqual(selfLu.stop,'self');
});

test('自化忌出口与重复转运分别停止，不循环复制已查看关系',()=>{
 const self=traceFeixingLu(move(diagram(),'巨门','命宫'),'田宅');assert.equal(self.stop,'self');assert.equal(self.steps.length,1);assert.ok(self.steps[0].donors.length);
 const cycle=traceFeixingLu(move(diagram(),'天机','命宫'),'田宅');assert.equal(cycle.stop,'repeated');assert.equal(cycle.steps.length,2);assert.equal(new Set(cycle.steps.map(s=>s.edge.id)).size,2);
});

test('生年资料不足不伪造生年禄，宫干已知路径保留为部分核对',()=>{
 const g={...diagram(),natal:[]};assert.equal(traceFeixingLu(g,'生年').status,'held');const r=traceFeixingLu(g,'田宅');assert.equal(r.status,'partial');assert.ok(r.steps.length);assert.ok(!r.origins.some(e=>e.from==='生年'));
 assert.equal(traceFeixingLu(null,'命宫').status,'held');assert.equal(traceFeixingLu(diagram(),'不存在').status,'held');
});

test('命宫飞入夫妻与夫妻宫飞化分开，生年禄不替代宫干条件',()=>{
 const g=diagram(),a=readFeixingRomance(g,'命宫'),b=readFeixingRomance(g,'夫妻');assert.notEqual(a.edge.from,b.edge.from);assert.equal(a.lifeCondition.matches,false);assert.equal(a.angle,null);assert.ok(b.angle);assert.equal(b.edge.from,'夫妻');
 const matched=readFeixingRomance(move(g,a.edge.star,'夫妻'),'命宫');assert.equal(matched.lifeCondition.matches,true);assert.ok(matched.angle);assert.equal(matched.birth.matches,false);
 assert.equal(readFeixingRomance(g,'官禄').status,'held');assert.equal(readFeixingRomance(null).status,'held');
});
