import test from 'node:test';
import assert from 'node:assert/strict';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {buildQimenPlate,RING} from '../src/qimen.js';
import {QIMEN_RULES} from '../src/data/qimenRules.js';
// Hand-expanded examples of the checked name order and direction under the
// existing eight-palace profile. These are not printed full-chart examples.
const placements={
 '阳:1':{1:'值符',8:'腾蛇',3:'太阴',4:'六合',9:'白虎',2:'玄武',7:'九地',6:'九天'},
 '阴:1':{1:'值符',6:'腾蛇',7:'太阴',2:'六合',9:'白虎',4:'玄武',3:'九地',8:'九天'},
 '阳:9':{9:'值符',2:'腾蛇',7:'太阴',6:'六合',1:'白虎',8:'玄武',3:'九地',4:'九天'},
 '阴:9':{9:'值符',4:'腾蛇',3:'太阴',8:'六合',1:'白虎',6:'玄武',7:'九地',2:'九天'}
};
test('神名和顺逆采用下的四组手展位置对应，1080盘覆盖两方向八起点且不重名',()=>{
 const seen=new Set(),examples=new Set();
 for(const f of external.fixtures){const c=buildQimenPlate(f.expected),key=c.dun+':'+c.chief.starTarget;seen.add(key);
  assert.equal(c.cells[c.chief.starTarget].spirit,'值符');assert.deepEqual(RING.map(n=>c.cells[n].spirit).sort(),['值符','腾蛇','太阴','六合','白虎','玄武','九地','九天'].sort());
  if(placements[key]){for(const [n,name]of Object.entries(placements[key]))assert.equal(c.cells[n].spirit,name);examples.add(key);}
 }
 assert.equal(seen.size,16);assert.equal(examples.size,4);
});
test('八神顺逆、条件例外和王璋另一层解释分别保存，不由神名直接确认人物或结果',()=>{
 const rule=QIMEN_RULES.find(r=>r.id==='GOD-01');assert.deepEqual(rule.witnesses.map(w=>w.page),[47,48,49,50,51]);
 const order=rule.witnesses.find(w=>w.page===48);assert(order.transcripts.includes('直符騰蛇太陰六合白虎玄武九地九天'));assert.match(order.note,/程序名.*值符、腾蛇/);
 assert.match(rule.status,/宫序沿用本版/);assert.match(rule.witnesses.find(w=>w.page===49).note,/不按神名单独确认/);assert.match(rule.witnesses.find(w=>w.page===50).note,/条件例外/);assert.match(rule.witnesses.find(w=>w.page===51).note,/未用.*替换当前轮布八神宫位/);
});
