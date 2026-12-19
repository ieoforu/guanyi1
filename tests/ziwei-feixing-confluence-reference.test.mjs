import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {reviewFeixingConfluence} from '../src/ziweiFeixingConfluence.js';
const graph=()=>buildFeixingGraph(buildProfessionalChart({date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0]);
const roles=(g,body=0)=>analyzeFeixingRoles(g,body,Array.from({length:12},(_,i)=>i).filter(i=>i!==body));
test('实际完整图的本宫自化只列停止出口，不作为新增汇入来源',()=>{
 const g=graph(),self=g.edges.find(e=>e.kind==='忌'&&e.self);assert.ok(self);const before=JSON.stringify(g),r=reviewFeixingConfluence(g,roles(g,self.fromBranchIndex));
 assert.equal(r.status,'ready');assert.ok(!r.origins.some(o=>o.edge.self));assert.ok(r.selfExits.some(x=>x.edge.id===self.id));
 for(const n of r.junctions)assert.ok(n.originIds.every(id=>!g.edges.find(e=>e.id===id)?.self));
 for(const x of r.selfExits)assert.equal(x.originIds.length,new Set(x.originIds).size);assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);
});
test('陈旧体用路径与联系标志按当前图重算，不以缓存决定来源纳入',()=>{
 const g=graph(),rr=roles(g),initial=reviewFeixingConfluence(g,rr);rr.rows.forEach(row=>{row.hasContact=false;row.path.steps=[];row.name='旧宫名';});rr.body.name='旧体宫';
 const after=reviewFeixingConfluence(g,rr);assert.deepEqual(after.origins,initial.origins);assert.deepEqual(after.junctions,initial.junctions);assert.ok(!JSON.stringify(after).includes('旧宫名'));
});
test('生年不完整仅暂停生年条件，非法生年不被任取为新来源',()=>{
 const g=graph();g.natal=[g.natal.find(e=>e.kind==='忌')];let r=reviewFeixingConfluence(g,roles(g));assert.equal(r.status,'partial');assert.ok(r.warnings.some(w=>w.includes('生年')));assert.ok(!r.origins.some(o=>o.id==='birth:忌'));
 const h=graph();h.natal.find(e=>e.kind==='忌').stem='甲';r=reviewFeixingConfluence(h,roles(h));assert.equal(r.status,'partial');assert.ok(!r.origins.some(o=>o.id==='birth:忌'));
});
test('完整48关系、落宫和选宫异常暂缓，不抛出假合流结果',()=>{
 for(const mutate of [g=>g.edges.pop(),g=>{g.edges[0].star='假星';},g=>{g.edges[0].toBranchIndex=99;},g=>{g.edges[0].id='重复';}]){const g=graph(),rr=roles(g);mutate(g);assert.equal(reviewFeixingConfluence(g,rr).status,'held');}
 const g=graph(),rr=roles(g);rr.rows[0].index=rr.body.index;assert.equal(reviewFeixingConfluence(g,rr).status,'held');assert.equal(reviewFeixingConfluence(null,null).status,'held');
});
