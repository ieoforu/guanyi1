import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewZiweiPeriodBasis} from '../src/ziweiPeriodBasis.js';
const candidate=(extra={})=>buildProfessionalChart({date:'2020-06-01',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',...extra}).candidates[0];
const review=(c,date,time=0)=>reviewZiweiPeriodBasis(c,date,time,professionalPeriods(c,date,time));

test('春节前晚子时只有23点换日推进采用日，农历年和虚岁一起变化',()=>{
 const a=candidate(),b=candidate({dayBoundary:'zi-start'}),before=JSON.stringify(b);
 const current=review(a,'2024-02-09',12),forward=review(b,'2024-02-09',12);
 assert.equal(current.status,'ready');assert.equal(current.effectiveDate,'2024-02-09');assert.equal(current.age.expected,4);assert.match(current.queryLunar,/2023年/);
 assert.equal(forward.status,'ready');assert.equal(forward.effectiveDate,'2024-02-10');assert.equal(forward.age.expected,5);assert.equal(forward.queryLunar,'2024年1月1日');assert.equal(forward.yearGanzhi,'甲辰');assert.equal(JSON.stringify(b),before);
});

test('生日分界严格晚于生日才加，准确呈现库的当天和次日差别',()=>{
 const c=candidate({ageDivide:'birthday'}),birth=c.chart.rawDates.lunarDate;
 const same=Lunar.fromYmd(2025,birth.lunarMonth,birth.lunarDay).getSolar(),date=same.toYmd();
 const r=review(c,date),next=review(c,same.next(1).toYmd());assert.equal(r.status,'ready');assert.equal(r.age.expected,5);assert.equal(next.age.expected,6);assert.match(r.age.rule,/生日当天尚不加/);
 const birthDay=review(c,c.options.dateStr,c.options.timeIndex);assert.equal(birthDay.age.expected,0);assert.equal(birthDay.status,'ready');
});

test('闰月生日说明同名月份的取用；节气流年与农历虚岁分开核算',()=>{
 const c=candidate({date:'2023-04-01',ageDivide:'birthday'}),r=review(c,'2024-04-01');assert.equal(r.status,'ready');assert.match(r.age.leapNote,/无同名闰月则用普通月/);
 const exact=review(candidate({horoscopeDivide:'exact'}),'2024-02-05');assert.equal(exact.status,'ready');assert.match(exact.queryLunar,/2023年/);assert.equal(exact.yearGanzhi,'甲辰');assert.equal(exact.age.expected,4);assert.match(exact.yearRule,/独立计算/);
});

test('陈旧结果、缺失日期和范围外采用日暂停；计算不一致明确保留差异',()=>{
 const c=candidate(),date='2025-07-01',h=professionalPeriods(c,date);
 assert.equal(reviewZiweiPeriodBasis(c,'2025-07-02',0,h).status,'held');assert.equal(reviewZiweiPeriodBasis(c,date,13,h).status,'held');
 h.age.nominalAge=99;const mismatch=reviewZiweiPeriodBasis(c,date,0,h);assert.equal(mismatch.status,'different');assert.equal(mismatch.age.agrees,false);
 assert.equal(reviewZiweiPeriodBasis(candidate({dayBoundary:'zi-start'}),'2099-12-31',12,{...h,solarDate:'2099-12-31'}).status,'held');
 const cc=candidate();delete cc.chart.rawDates.lunarDate.isLeap;assert.equal(reviewZiweiPeriodBasis(cc,date,0,h).status,'held');
});

test('同日旧早子结果不能冒充23点换日后的采用日，虚岁相同也须暂停',()=>{
 const c=candidate({dayBoundary:'zi-start'}),date='2025-07-01',old=professionalPeriods(c,date,0),fresh=professionalPeriods(c,date,12),before=JSON.stringify(old);
 assert.equal(old.age.nominalAge,fresh.age.nominalAge);assert.notEqual(old.lunarDate,fresh.lunarDate);
 const r=reviewZiweiPeriodBasis(c,date,12,old);assert.equal(r.status,'held');assert.match(r.reason,/农历日期.*采用日.*不对应/);assert.equal(r.age,undefined);assert.equal(r.effectiveDate,'2025-07-02');assert.equal(r.hour,'晚子时');assert.equal(JSON.stringify(old),before);
 assert.equal(reviewZiweiPeriodBasis(c,date,12,fresh).status,'ready');assert.equal(reviewZiweiPeriodBasis(c,date,0,fresh).status,'held');
});

test('查询农历结果缺失、篡改或沿用旧换日口径时不靠相同年岁补认对应',()=>{
 const c=candidate({dayBoundary:'zi-start'}),date='2023-04-05',old=professionalPeriods(candidate(),date,12),fresh=professionalPeriods(c,date,12);
 assert.equal(old.age.nominalAge,fresh.age.nominalAge);assert.equal(reviewZiweiPeriodBasis(c,date,12,old).status,'held');
 for(const edit of [p=>delete p.lunarDate,p=>p.lunarDate='',p=>p.lunarDate=old.lunarDate]){const p=structuredClone(fresh);edit(p);const before=JSON.stringify(p);assert.equal(reviewZiweiPeriodBasis(c,date,12,p).status,'held');assert.equal(JSON.stringify(p),before);}
});

test('日期复核不要求额外月日时层，也不吞掉真实虚岁差异',()=>{
 const c=candidate({dayBoundary:'zi-start'}),date='2025-07-01',p=professionalPeriods(c,date,12);delete p.monthly;delete p.daily;delete p.hourly;
 assert.equal(reviewZiweiPeriodBasis(c,date,12,p,{requireMonthly:false}).status,'ready');p.age.nominalAge++;
 const r=reviewZiweiPeriodBasis(c,date,12,p,{requireMonthly:false});assert.equal(r.status,'different');assert.equal(r.age.agrees,false);assert.equal(r.age.software,r.age.expected+1);
});

test('十三时辰在普通月、闰月十五十六、春节与岁末均按采用日复核',()=>{
 for(const dayBoundary of ['midnight','zi-start']){const c=candidate({date:'1950-01-01',time:'00:00',dayBoundary});for(const date of ['1950-01-01','2023-04-05','2023-04-06','2024-02-09','2025-01-01','2034-01-05','2099-12-30'])for(let hour=0;hour<13;hour++){
  const p=professionalPeriods(c,date,hour),before=JSON.stringify(p),r=reviewZiweiPeriodBasis(c,date,hour,p);assert.equal(r.status,'ready',date+'/'+hour+'/'+dayBoundary);assert.equal(JSON.stringify(p),before);
 }}
});
