import test from 'node:test';
import assert from 'node:assert/strict';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {buildQimenPlate,RING} from '../src/qimen.js';
import {QIMEN_RULES,QIMEN_CONFLICTS} from '../src/data/qimenRules.js';
// The wood-door clause covers both stated earth palaces for each door.
const printedPairs=[['开',3],['休',9],['生',1],['景',7],['伤',2],['伤',8],['杜',2],['杜',8],['死',1],['惊',3],['惊',4]];
test('书影门宫选例均保留位置标记，歌诀反向关系不混为同一门迫',()=>{
 const encountered=new Map();
 for(const f of external.fixtures){const c=buildQimenPlate(f.expected);for(const n of RING)encountered.set(c.cells[n].door+':'+n,c.cells[n].signals.some(s=>s.ruleId==='PRESS-01'));}
 for(const [door,palace] of printedPairs)assert.equal(encountered.get(door+':'+palace),true);
 // Derived counterchecks of the opening definition, not transcribed examples.
 for(const [door,palace] of [['开',9],['休',2],['生',3],['伤',6]])assert.equal(encountered.get(door+':'+palace),false);
 const pressure=QIMEN_RULES.find(r=>r.id==='PRESS-01');assert(pressure.witnesses.some(w=>w.page===74));assert(pressure.witnesses.some(w=>w.page===75));
 const c=QIMEN_CONFLICTS.find(c=>c.id==='C04');assert.deepEqual(c.witnesses.map(w=>w.page),[74,75]);assert.match(c.observed,/尚未判定为印错/);assert.match(c.decision,/不.*直接判断/);
});
test('星门伏反吟选例分别核对，不将古文灾祸断语转换成实际结果',()=>{
 const initial=buildQimenPlate({ju:1,dun:'阳',hourGz:'甲子'});assert(initial.starFuyin&&initial.doorFuyin);
 const shifted=buildQimenPlate({ju:1,dun:'阳',hourGz:'乙丑'});assert(shifted.starFanyin);assert.equal(shifted.doorFanyin,false);
 assert(shifted.globalSignals.some(s=>s.label==='九星反吟'));assert(!shifted.globalSignals.some(s=>s.label==='八门反吟'));
 const witnesses=QIMEN_RULES.find(r=>r.id==='OPPOSE-01').witnesses;assert.deepEqual(witnesses.map(w=>w.page),[72,73,74]);
 assert.match(witnesses.find(w=>w.page===73).note,/未将.*断语.*现实事件/);
});
