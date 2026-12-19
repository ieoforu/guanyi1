import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from './fixtures/qimen/classic-rotation-selected.json' with {type:'json'};
import witnesses from '../src/data/qimenWitnesses.json' with {type:'json'};
import {QIMEN_RULES} from '../src/data/qimenRules.js';
import {buildQimenPlate,RING} from '../src/qimen.js';
test('手录书影十二旬首及三组逐时位置对应，原始中五与寄坤二分开',()=>{
 assert.equal(fixture.sourceSha256,witnesses.sources.find(s=>s.id===fixture.sourceId).sha256);
 assert.deepEqual(witnesses.witnesses.filter(w=>w.sourceId===fixture.sourceId&&Number(w.id.slice(1))>=10).map(w=>w.page),fixture.manualPages);
 for(const row of fixture.initialCases){const c=buildQimenPlate(row);assert.deepEqual([c.chief.origin,c.chief.star,c.chief.door],[row.origin,row.star,row.door]);if(row.host)assert.deepEqual([c.chief.starTarget,c.chief.doorTarget],[row.host,row.host]);}
 for(const row of fixture.movementCases){const c=buildQimenPlate(row);assert.deepEqual([c.chief.starTarget,c.chief.doorTarget],[row.starTarget,row.doorTarget]);for(const [stem,palace]of Object.entries(row.qi))assert.equal(RING.find(n=>c.cells[n].heaven===stem||c.cells[n].heavenExtra===stem),palace);}
});
test('来源登记只提升已核选例，不将局部寄宫例文扩成全局校勘声明',()=>{
 const center=QIMEN_RULES.find(r=>r.id==='CENTER-01'),rotate=QIMEN_RULES.find(r=>r.id==='ROTATE-01');
 assert(center.witnesses.some(w=>w.page===19&&w.sourceId==='SK-SSID-1'));assert.match(center.status,/仍待/);assert.match(rotate.status,/选例/);
 assert(witnesses.witnesses.find(w=>w.id==='W14').note.includes('门与星可落不同宫'));assert.match(witnesses.scope,/[未不]宣称.*全书通读/);
});
