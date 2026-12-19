import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';import {resolveZiweiDecadeTarget} from '../src/ziweiDecadeYearNavigation.js';
import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const make=extra=>buildProfessionalChart({date:'1986-12-31',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',...extra}).candidates[0];

test('2099参考起年的大限实际可查时打开已核日期，不因参考年等于上限禁用或跳到2100',()=>{
 const c=make(),d=c.decades.find(d=>d.yearRange[0]===2099),before=JSON.stringify(c),r=resolveZiweiDecadeTarget(c,d.index);assert.equal(r.status,'ready');assert.ok(r.entry.date>='2099-01-01'&&r.entry.date<='2099-12-31');assert.equal(professionalPeriods(c,r.entry.date).decadal.index,d.index);assert.equal(JSON.stringify(c),before);assert.equal(r.entries,undefined);
});

test('生日分界下参考2099不代表当年一定可查，无实际日期时待核，不借上一大限补齐',()=>{
 const c=make({ageDivide:'birthday'}),d=c.decades.find(d=>d.yearRange[0]===2099),r=resolveZiweiDecadeTarget(c,d.index);assert.equal(r.status,'held');assert.equal(r.entry,null);assert.ok(r.reason);assert.notEqual(professionalPeriods(c,'2099-07-01').decadal.index,d.index);
});

test('童限或当前查询无效不妨碍明确选择另一大限，各种时辰与设置的目标必须实际对应',()=>{
 for(const gender of ['男','女'])for(const ageDivide of ['normal','birthday'])for(const timeIndex of [0,12]){
  const c=make({date:'2020-06-15',gender,ageDivide,dayBoundary:'zi-start'}),d=c.decades[2],r=resolveZiweiDecadeTarget(c,d.index,timeIndex);assert.equal(r.status,'ready');const actual=professionalPeriods(c,r.entry.date,timeIndex);assert.equal(actual.decadal.name,'大限');assert.equal(actual.decadal.index,d.index);assert.ok(actual.age.nominalAge>=d.ageRange[0]&&actual.age.nominalAge<=d.ageRange[1]);
 }
});

test('只核一个目标日期，不逐日全扫或计算12个按钮；非法索引/时辰与陈旧出生设置保留待核',()=>{
 const c=make(),index=c.decades[2].index,engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js'),original=engine.withOptions;let natal=0,queries=0;
 engine.withOptions=(...args)=>{natal++;const v=original(...args),f=v.horoscope;v.horoscope=(...xs)=>{queries++;return f.apply(v,xs);};return v;};try{const r=resolveZiweiDecadeTarget(c,index);assert.equal(r.status,'ready');assert.equal(natal,1);assert.equal(queries,1);}finally{engine.withOptions=original;}
 for(const [i,h]of [[-1,0],[12,0],[index,13],[index,'0']])assert.equal(resolveZiweiDecadeTarget(c,i,h).status,'held');const d=JSON.parse(JSON.stringify(c));d.options.dateStr='1986-12-30';assert.equal(resolveZiweiDecadeTarget(d,index).status,'held');
});

test('主盘切换大限实际更新到目标日期、层次与说明；手动改日后清空旧入口说明',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);const d=s.candidate.value.decades.find(d=>d.yearRange[0]===2099);s.chooseDecade(d);assert.equal(s.periods.value.decadal.index,d.index);assert.equal(s.scope.value,'decadal');assert.equal(s.periodDate.value.slice(0,4),'2099');assert.match(s.periodNavigationNote.value,new RegExp(s.periodDate.value));s.periodDate.value='2099-08-01';s.calculatePeriod();assert.equal(s.periodNavigationNote.value,'');}finally{h.unmount();}
});

test('主盘在无效查询后仍能选大限恢复，保留晚子时并仅推进一次',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s,{date:'1990-12-31',ageDivide:'birthday',dayBoundary:'zi-start'});s.periodTime.value=12;s.periodDate.value='bad-date';s.calculatePeriod();assert.equal(s.periods.value,null);const d=s.candidate.value.decades.find(d=>d.ageRange[0]===33);s.chooseDecade(d);assert.equal(s.periodError.value,'');assert.equal(s.periodTime.value,12);assert.equal(s.periodDate.value,'2022-12-08');assert.equal(s.periods.value.decadal.index,d.index);assert.equal(s.scope.value,'decadal');}finally{h.unmount();}
});

test('主盘拒绝旧候选条目与没有范围的目标，失败不覆盖现有日期或冒选另一大限',async()=>{
 const h=professionalLifecycle(),s=h.state;try{await setProfessionalInput(s);const old=s.candidate.value.decades[0];await setProfessionalInput(s,{date:'1990-06-15'});s.periodDate.value='2027-07-01';s.calculatePeriod();const date=s.periodDate.value,periods=s.periods.value;s.chooseDecade(old);assert.equal(s.periodDate.value,date);assert.equal(s.periods.value,periods);assert.match(s.periodError.value,/条目已改变/);
  const d=s.candidate.value.decades.at(-1);s.chooseDecade(d);assert.equal(s.periodDate.value,date);assert.equal(s.periods.value,periods);assert.ok(s.periodError.value);assert.equal(s.periodNavigationNote.value,'');
 }finally{h.unmount();}
});
