import test from 'node:test';
import assert from 'node:assert/strict';
import lunar from 'lunar-javascript';
import {reactive} from 'vue';
import {buildQimenPlate,castQimen,makeQimenReport,RING} from '../src/qimen.js';

test('《遁甲演义》时家奇门：阳一阴九六旬值符值使及三奇本位',()=>{
 const hours=['甲子','甲戌','甲申','甲午','甲辰','甲寅'];
 const yang=[['天蓬','休',1],['天芮','死',2],['天冲','伤',3],['天辅','杜',4],['天禽','死',5],['天心','开',6]];
 const yin=[['天英','景',9],['天任','生',8],['天柱','惊',7],['天心','开',6],['天禽','死',5],['天辅','杜',4]];
 for(const [dun,ju,expected] of [['阳',1,yang],['阴',9,yin]])hours.forEach((hourGz,i)=>{const c=buildQimenPlate({ju,dun,hourGz});assert.deepEqual([c.chief.star,c.chief.door,c.chief.origin],expected[i]);});
 const a=buildQimenPlate({ju:1,dun:'阳',hourGz:'甲子'});assert.equal(a.earth[9],'乙');assert.equal(a.earth[8],'丙');assert.equal(a.earth[7],'丁');
 const b=buildQimenPlate({ju:9,dun:'阴',hourGz:'甲子'});assert.equal(b.earth[1],'乙');assert.equal(b.earth[2],'丙');assert.equal(b.earth[3],'丁');
});
test('阳一乙丑：符随乙至离九，休门随时宫至坤二；阳遁八神顺排',()=>{
 const c=buildQimenPlate({ju:1,dun:'阳',hourGz:'乙丑'});assert.equal(c.chief.starTarget,9);assert.equal(c.chief.doorTarget,2);assert.equal(c.cells[9].star,'天蓬');assert.equal(c.cells[2].door,'休');assert.equal(c.cells[4].spirit,'九天');assert.equal(c.cells[3].spirit,'九地');assert.equal(c.cells[7].spirit,'太阴');assert.equal(c.cells[6].spirit,'六合');assert.equal(c.cells[8].companion,'天禽');assert.equal(c.cells[8].heavenExtra,'壬');
});
test('阴九乙丑：符至坎一，景门至艮八，阴遁八神逆排',()=>{
 const c=buildQimenPlate({ju:9,dun:'阴',hourGz:'乙丑'});assert.equal(c.chief.starTarget,1);assert.equal(c.chief.doorTarget,8);assert.equal(c.cells[1].spirit,'值符');assert.equal(c.cells[6].spirit,'腾蛇');assert.equal(c.cells[8].spirit,'九天');
});
test('十八局六十时：九干守恒、八门八神不重复、天禽及中宫干同转',()=>{
 const stems=[...'甲乙丙丁戊己庚辛壬癸'],branches=[...'子丑寅卯辰巳午未申酉戌亥'];
 for(const dun of ['阳','阴'])for(let ju=1;ju<=9;ju++)for(let i=0;i<60;i++){
  const c=buildQimenPlate({ju,dun,hourGz:stems[i%10]+branches[i%12]});
  assert.equal(new Set(Object.values(c.earth)).size,9);assert.equal(new Set(RING.map(n=>c.cells[n].door)).size,8);assert.equal(new Set(RING.map(n=>c.cells[n].spirit)).size,8);
  const heaven=RING.flatMap(n=>[c.cells[n].heaven,...(c.cells[n].heavenExtra?[c.cells[n].heavenExtra]:[])]);assert.deepEqual([...heaven].sort(),[...'戊己庚辛壬癸丁丙乙'].sort());assert.equal(RING.filter(n=>c.cells[n].companion==='天禽').length,1);
 }
});
test('拆补交节按时刻：2026夏至前后一分钟转阴阳遁，不按整日提前',()=>{
 const q=lunar.Solar.fromYmdHms(2026,6,21,12,0,0).getLunar().getJieQiTable()['夏至'];
 const stamp=(offset)=>{const d=new Date(Date.UTC(q.getYear(),q.getMonth()-1,q.getDay(),q.getHour(),q.getMinute()+offset));return d.toISOString().slice(0,16);};
 const before=castQimen(stamp(-1)),after=castQimen(stamp(1));assert.equal(before.term,'芒种');assert.equal(before.dun,'阳');assert.equal(after.term,'夏至');assert.equal(after.dun,'阴');
});
test('子初换日：23点日柱与时柱一致，午夜不重复换日；不依赖主机时区',()=>{
 const a=castQimen('2026-11-13T22:59'),b=castQimen('2026-11-13T23:00'),c=castQimen('2026-11-14T00:00');assert.equal(a.dayGz,'辛卯');assert.equal(b.dayGz,'壬辰');assert.equal(c.dayGz,'壬辰');assert.equal(b.hourGz,c.hourGz);
});
test('全部二十四节气交节前后一分钟及跨年冬至，按当前节气拆补',()=>{
 const table=lunar.Solar.fromYmdHms(2026,7,1,12,0,0).getLunar().getJieQiTable();
 for(const name of ['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪']){
  const q=table[name],minute=Date.UTC(q.getYear(),q.getMonth()-1,q.getDay(),q.getHour(),q.getMinute());
  const before=castQimen(new Date(minute-60000).toISOString().slice(0,16));
  const after=castQimen(new Date(minute+60000).toISOString().slice(0,16));
  assert.notEqual(before.term,name);assert.equal(after.term,name);
 }
 assert.doesNotThrow(()=>castQimen('2024-02-29T12:00'));assert.throws(()=>castQimen('2025-02-29T12:00'));
});
test('界面响应式输入可建立独立报告快照，后续修改不回写原问题',()=>{
 const form=reactive({questions:'是否完成验收？',deadline:'2026-12-31',success:'书面验收通过',asker:'本人'});
 const r=makeQimenReport(castQimen('2026-11-13T12:00'),form);form.questions='新问题';assert.equal(r.caseInfo.questions,'是否完成验收？');
});
test('每个问题原样逐项保留，未校勘规则不冒充预测；报告独立于后续输入',()=>{
 const info={questions:'能否回款？\n什么时候到账？\n能否全额到账？',deadline:'2026-12-31',success:'截止前全额实际到账',asker:'自己'};const r=makeQimenReport(castQimen('2026-11-13T12:00'),info);assert.equal(r.questions.length,3);assert.equal(r.questions[2].question,'能否全额到账？');assert(r.questions.every(q=>q.status==='未形成可验证预测'));info.success='改写';assert.equal(r.caseInfo.success,'截止前全额实际到账');assert.throws(()=>castQimen('2026-13-01T12:00'));assert.throws(()=>castQimen('2026-02-30T12:00'));assert.throws(()=>makeQimenReport(r.chart,{...info,questions:' '}));
});
