import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
const graph=mapping=>({status:'ready',natal:[],edges:Array.from({length:12},(_,i)=>{const to=mapping[i]??i;return {id:`${i}:忌`,kind:'忌',from:'宫'+i,fromBranch:ZIWEI_BRANCHES[i],fromBranchIndex:i,to:'宫'+to,toBranch:ZIWEI_BRANCHES[to],toBranchIndex:to,star:'示意',stem:'甲',self:i===to};})});

test('体用共同后续路径只保留一份关系，不把共享尾部当作两个独立会入来源',()=>{
 const g=graph({0:1,1:2,2:2,3:1}),before=JSON.stringify(g),r=analyzeFeixingRoles(g,0,[3]);
 assert.equal(r.status,'ready');assert.equal(r.rows[0].meetings.length,1);
 assert.equal(r.rows[0].meetings[0].use.id,'3:忌');assert.equal(r.rows[0].meetings[0].body.id,'0:忌');
 assert.deepEqual(r.rows[0].sharedEdges.map(e=>e.id),['1:忌','2:忌']);
 assert.equal(JSON.stringify(g),before);assert.equal(r.score,undefined);assert.equal(r.jiCount,undefined);
});

test('入体、入体对宫、相对落点和无直接联系分别列事实，不用星曜同名替代宫位判断',()=>{
 const g=graph({0:1,1:1,3:0,4:6,6:6,5:7,7:7,2:2}),r=analyzeFeixingRoles(g,0,[3,4,5,2]);
 assert.ok(r.rows[0].into.some(e=>e.fromBranchIndex===3));
 assert.ok(r.rows[1].opposite.some(e=>e.fromBranchIndex===4));
 assert.ok(r.rows[2].opposed.some(m=>m.body.toBranchIndex===1&&m.use.toBranchIndex===7));
 assert.equal(r.rows[3].hasContact,false);assert.match(r.boundary,/不能据未见直接联系排除全部关系/);
});

test('体用缺失、重复、选择体宫自身均暂停；局部断路不把资料不足当作没有联系',()=>{
 const g=graph({0:1,1:2,3:4});
 for(const uses of [[],[0],[3,3],[12]])assert.equal(analyzeFeixingRoles(g,0,uses).status,'held');
 const broken={...g,edges:g.edges.filter(e=>e.fromBranchIndex!==4)};
 const r=analyzeFeixingRoles(broken,0,[3]);assert.equal(r.status,'partial');assert.equal(r.rows[0].hasContact,null);assert.equal(r.rows[0].path.steps.length,1);
 assert.equal(analyzeFeixingRoles({status:'held',reason:'缺资料'},0,[3]).reason,'缺资料');
});
