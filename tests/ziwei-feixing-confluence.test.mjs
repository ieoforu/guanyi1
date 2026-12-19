import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectFeixingConfluence} from '../src/ziweiFeixingConfluence.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
const graph=m=>({status:'ready',natal:[],edges:Array.from({length:12},(_,i)=>{const to=m[i]??i;return {id:`${i}:忌`,kind:'忌',from:'宫'+i,fromBranch:ZIWEI_BRANCHES[i],fromBranchIndex:i,to:'宫'+to,toBranch:ZIWEI_BRANCHES[to],toBranchIndex:to,star:'示意',stem:'甲',self:i===to};})});
const review=(g,uses=[3])=>inspectFeixingConfluence(g,analyzeFeixingRoles(g,0,uses));

test('转运不增加原始来源；合流及共用路段按来源身份去重，计算不修改原图',()=>{
 const g=graph({0:1,1:2,2:2,3:1}),before=JSON.stringify(g),r=review(g);
 assert.equal(r.status,'partial');assert.equal(r.origins.length,2);
 assert.deepEqual(r.junctions.find(n=>n.branchIndex===2).originIds.sort(),['0:忌','3:忌']);
 assert.deepEqual(r.segments.find(s=>s.edge.id==='1:忌').originIds.sort(),['0:忌','3:忌']);
 assert.equal(r.segments.filter(s=>s.edge.id==='2:忌').length,1);
 assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);assert.equal(r.strength,undefined);
});

test('命宫同时为体/用时不产生第二个来源；生年来源和宫干来源身份仍分开',()=>{
 const g=graph({0:1,1:2,2:2,3:1});g.edges[0].from='命宫';
 g.natal=[{id:'birth:忌',kind:'忌',from:'生年',fromBranchIndex:null,to:'宫1',toBranch:ZIWEI_BRANCHES[1],toBranchIndex:1,star:'示意',stem:'甲',self:false}];
 const r=review(g);assert.equal(r.origins.length,3);
 assert.deepEqual(r.origins.find(o=>o.id==='0:忌').labels,['体宫命宫','命宫忌来源']);
 assert.equal(r.origins.filter(o=>o.id==='birth:忌').length,1);
 assert.ok(r.junctions.every(n=>new Set(n.originIds).size===n.originIds.length));
});

test('同一来源到对宫两侧不标作两路独立会入；未纳入与缺资料分别处理',()=>{
 const g=graph({0:1,1:7,7:7,3:3});
 const r=review(g);assert.equal(r.origins.length,1);assert.equal(r.excluded.length,1);
 assert.equal(r.opposites.length,1);assert.equal(r.opposites[0].independent,false);assert.equal(r.opposites[0].shared.length,1);
 const partial=analyzeFeixingRoles({...g,edges:g.edges.filter(e=>e.fromBranchIndex!==7)},0,[3]);
 assert.equal(inspectFeixingConfluence(g,partial).status,'held');
 assert.equal(inspectFeixingConfluence(null,null).status,'held');
});

test('出生年参考缺失或重复保留资料提示，不用任意一份补猜',()=>{
 const g=graph({0:1,1:2,2:2,3:1});g.edges[0].from='命宫';
 let r=review(g);assert.equal(r.status,'partial');assert.ok(r.warnings.some(w=>w.startsWith('生年')));
 const birth={id:'birth:忌',kind:'忌',from:'生年',fromBranchIndex:null,to:'宫1',toBranch:ZIWEI_BRANCHES[1],toBranchIndex:1,star:'示意',stem:'甲'};
 g.natal=[birth];r=review(g);assert.equal(r.status,'ready');assert.equal(r.warnings.length,0);
 g.natal=[birth,{...birth,id:'duplicate-birth'}];r=review(g);assert.equal(r.status,'partial');assert.ok(!r.origins.some(o=>o.id.startsWith('birth')));
});
