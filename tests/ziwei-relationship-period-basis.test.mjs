import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {compareZiweiPeople} from '../src/ziweiRelationship.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';

import {relationshipLifecycle,secondInput} from './ziwei-relationship-lifecycle-fixture.mjs';

test('真实组件改变查询日期和时辰即分别更新依据，不重排或丢弃乙方已选盘',async()=>{
 const a=candidate(),h=relationshipLifecycle({props:{primary:a,primaryInput:{...base},date:'2024-02-09',timeIndex:0}});
 try{secondInput(h.state,{date:'2020-06-01',dayBoundary:'zi-start'});await h.state.create();const selected=h.state.candidate.value;
  assert.equal(h.state.comparison.value.periods[1].basis.effectiveDate,'2024-02-09');
  h.props.timeIndex=12;let r=h.state.comparison.value;assert.equal(r.periods[0].basis.effectiveDate,'2024-02-09');assert.equal(r.periods[1].basis.effectiveDate,'2024-02-10');assert.equal(r.queryHour,'晚子时');
  h.props.date='2024-02-10';r=h.state.comparison.value;assert.equal(r.periods[0].basis.effectiveDate,'2024-02-10');assert.equal(r.periods[1].basis.effectiveDate,'2024-02-11');assert.equal(h.state.candidate.value,selected);assert.equal(h.state.building.value,false);
 }finally{h.unmount();}
});
const base={date:'2020-06-01',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...base,...extra}).candidates[0];

test('同一春节前钟表日的晚子时，两方按各自换日政策显示采用日、农历年和虚岁',()=>{
 const a=candidate(),b=candidate({dayBoundary:'zi-start',gender:'女'}),before=JSON.stringify([a,b]),r=compareZiweiPeople(a,b,'2024-02-09',12);
 assert.equal(r.sameRules,false);assert.equal(r.queryHour,'晚子时');assert.deepEqual(r.periods.map(p=>p.status),['ready','ready']);
 assert.deepEqual(r.periods.map(p=>p.basis.effectiveDate),['2024-02-09','2024-02-10']);assert.deepEqual(r.periods.map(p=>p.age),[4,5]);assert.equal(r.periods[1].basis.queryLunar,'2024年1月1日');assert.match(r.periods[0].basis.queryLunar,/2023年/);
 for(const [i,c] of [a,b].entries())assert.deepEqual(r.periods[i].basis,reviewZiweiPeriodBasis(c,'2024-02-09',12,professionalPeriods(c,'2024-02-09',12)));
 assert.equal(JSON.stringify([a,b]),before);
});

test('出生农历、生日分界与节气口径随各方候选保留，不把甲方虚岁公式套给乙方',()=>{
 const a=candidate(),b=candidate({date:'2023-04-01',ageDivide:'birthday',horoscopeDivide:'exact'}),r=compareZiweiPeople(a,b,'2024-04-01'),[ap,bp]=r.periods;
 assert.equal(ap.status,'ready');assert.equal(bp.status,'ready');assert.notEqual(ap.basis.birthLunar,bp.basis.birthLunar);assert.match(bp.basis.birthLunar,/2023年闰2月/);assert.match(bp.basis.age.rule,/生日次日加一/);assert.match(bp.basis.age.leapNote,/闰月出生优先用同名闰月/);assert.equal(bp.basis.age.expected,2);assert.match(bp.basis.yearRule,/立春与节气/);assert.match(ap.basis.age.rule,/农历年差加一/);
 assert.equal(ap.age,ap.basis.age.software);assert.equal(bp.age,bp.basis.age.software);assert.notEqual(ap.basis.age.formula,bp.basis.age.formula);
});

test('更换同日查询时辰重新给出各方采用日，不沿用另一时辰的农历记录',()=>{
 const a=candidate(),b=candidate({dayBoundary:'zi-start'}),morning=compareZiweiPeople(a,b,'2025-07-01',0),night=compareZiweiPeople(a,b,'2025-07-01',12);
 assert.equal(morning.periods[1].basis.effectiveDate,'2025-07-01');assert.equal(night.periods[1].basis.effectiveDate,'2025-07-02');assert.notEqual(morning.periods[1].basis.queryLunar,night.periods[1].basis.queryLunar);assert.equal(morning.periods[1].age,night.periods[1].age);assert.equal(night.periods[0].basis.effectiveDate,'2025-07-01');assert.equal(morning.periods[0].basis.effectiveDate,'2025-07-01');assert.equal(morning.queryHour,'早子时');assert.equal(night.queryHour,'晚子时');
});

test('一方日期依据不足时只暂缓该方，不发布其大限年龄或四化缩略结果',()=>{
 const a=candidate(),b=candidate();delete b.chart.rawDates.lunarDate.isLeap;const r=compareZiweiPeople(a,b,'2025-07-01');
 assert.equal(r.periods[0].status,'ready');const p=r.periods[1];assert.equal(p.status,'held');assert.equal(p.basis.status,'held');assert.match(p.basis.reason,/资料不足/);for(const k of ['year','age','decade','related'])assert.equal(p[k],undefined);
});

test('独立虚岁核算有差异时保留软件值与公式，不覆盖或假装两方都已核对',()=>{
 const a=candidate(),b=candidate();b.chart.rawDates.lunarDate.lunarYear--;const before=JSON.stringify(b),r=compareZiweiPeople(a,b,'2025-07-01'),p=r.periods[1];
 assert.equal(r.periods[0].status,'ready');assert.equal(p.status,'different');assert.equal(p.basis.age.agrees,false);assert.equal(p.age,p.basis.age.software);assert.equal(p.basis.age.expected,p.age+1);assert.equal(JSON.stringify(b),before);assert.equal(compareZiweiPeople(a,candidate(),'2025-07-01').periods[1].status,'ready');
});

test('出生前、无日期、无效时辰和岁末推进越界分别保留暂停原因',()=>{
 const a=candidate({date:'1990-06-15'}),b=candidate({date:'2000-01-01'}),r=compareZiweiPeople(a,b,'1995-01-01');
 assert.equal(r.periods[0].status,'ready');assert.equal(r.periods[1].status,'held');assert.match(r.periods[1].reason,/出生/);assert.equal(r.periods[1].basis,undefined);
 assert.deepEqual(compareZiweiPeople(a,b).periods,[{status:'not-selected'},{status:'not-selected'}]);
 const invalid=compareZiweiPeople(a,b,'2025-07-01',13);assert.equal(invalid.queryHour,'查询时辰待核');assert.ok(invalid.periods.every(p=>p.status==='held'&&/时辰/.test(p.reason)));
 const boundary=compareZiweiPeople(a,candidate({dayBoundary:'zi-start'}),'2099-12-31',12);assert.equal(boundary.periods[0].status,'ready');assert.equal(boundary.periods[1].status,'held');assert.match(boundary.periods[1].reason,/2100年/);
});
