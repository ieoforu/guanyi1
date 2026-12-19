import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateLuSmallLimit,reviewLuSmallLimit} from '../src/ziweiLuSmallLimit.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
const candidate=(extra={})=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
test('四组年支一岁起宫，男女顺逆不混用大限阴阳规则',()=>{
 for(const [group,start,nextMale,nextFemale] of [['寅午戌','辰','巳','卯'],['申子辰','戌','亥','酉'],['亥卯未','丑','寅','子'],['巳酉丑','未','申','午']])for(const birthBranch of group){
  for(const gender of ['男','女']){assert.equal(calculateLuSmallLimit({birthBranch,gender,age:1}).branch,start);assert.equal(calculateLuSmallLimit({birthBranch,gender,age:13}).branch,start);}
  assert.equal(calculateLuSmallLimit({birthBranch,gender:'男',age:2}).branch,nextMale);assert.equal(calculateLuSmallLimit({birthBranch,gender:'女',age:2}).branch,nextFemale);
 }
 assert.throws(()=>calculateLuSmallLimit({birthBranch:'子',gender:'男',age:0}),/一岁/);
});
test('实际十二年支两种性别与软件小限原位对照，保持输入不变',()=>{
 for(let year=1984;year<1996;year++)for(const gender of ['男','女']){const c=candidate({date:year+'-06-15',gender}),before=JSON.stringify(c),date='2026-11-28',r=reviewLuSmallLimit(c,date,0,professionalPeriods(c,date));assert.equal(r.status,'ready');assert.ok(r.agrees,year+gender);assert.equal(JSON.stringify(c),before);}
});
test('晚子采用日先换年龄；生日当天零岁不进入小限序列',()=>{
 const c=candidate({dayBoundary:'zi-start'}),r=reviewLuSmallLimit(c,'2024-02-09',12,professionalPeriods(c,'2024-02-09',12));assert.equal(r.status,'ready');assert.ok(r.agrees);assert.equal(r.age,35);
 const born=candidate({ageDivide:'birthday'});assert.equal(reviewLuSmallLimit(born,born.options.dateStr,born.options.timeIndex,professionalPeriods(born,born.options.dateStr,born.options.timeIndex)).status,'held');
});
test('陈旧结果、损坏宫位、无效年支及软件缺位置分别保留',()=>{
 const c=candidate(),date='2026-11-28',h=professionalPeriods(c,date);assert.equal(reviewLuSmallLimit(c,'2026-11-29',0,h).status,'held');
 h.age.index=-1;let r=reviewLuSmallLimit(c,date,0,h);assert.equal(r.status,'ready');assert.equal(r.software,null);assert.equal(r.agrees,null);
 c.chart.rawDates.chineseDate.yearly[1]='假';assert.equal(reviewLuSmallLimit(c,date,0,h).status,'held');
 const d=candidate();d.chart.palaces[0].index=20;assert.equal(reviewLuSmallLimit(d,date,0,professionalPeriods(d,date)).status,'held');
});
