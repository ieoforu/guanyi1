import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangTiming} from '../src/ziweiWangTiming.js';
const input={date:'1984-06-01',time:'05:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=e=>buildProfessionalChart({...input,...e}).candidates[0],monthly=r=>r.flowRows.filter(r=>r.scope==='流月');
test('第86页乙丑三月例独立五虎遁得庚辰，不以流月命宫地支代替月干支',()=>{
 const c=candidate(),date=Lunar.fromYmd(1985,3,1).getSolar().toYmd(),r=reviewWangTiming(c,date,0,professionalPeriods(c,date));assert.ok(monthly(r).every(r=>r.referenceGanzhi==='庚辰'&&r.stem==='庚'&&r.referenceStatus==='ready'));assert.equal(monthly(r)[0].branch,'亥');assert.equal(monthly(r)[1].branch,'卯');assert.ok(monthly(r).every(r=>r.stemRule.includes('第86页')));
});
test('立春已过但农历仍为腊月时，文献月干与软件节气月干各自保留',()=>{
 const c=candidate({horoscopeDivide:'exact'}),date='2027-02-05',h=professionalPeriods(c,date),before=JSON.stringify({c,h}),r=reviewWangTiming(c,date,0,h);assert.equal(r.scope.month,12);assert.ok(monthly(r).every(r=>r.referenceGanzhi==='癸丑'&&r.stem==='癸'&&r.softwareStem==='壬'&&r.status==='ready'&&!r.agrees));assert.deepEqual(monthly(r).map(r=>r.branch),['卯','亥']);assert.equal(JSON.stringify({c,h}),before);
});
test('普通农历口径仍与软件相合，宫位随出生时辰变化不改变同日月干',()=>{
 const date='2027-06-15',a=candidate(),b=candidate({time:'11:30'}),ra=reviewWangTiming(a,date,0,professionalPeriods(a,date)),rb=reviewWangTiming(b,date,0,professionalPeriods(b,date));assert.ok(monthly(ra).every(r=>r.status==='ready'&&r.agrees));assert.deepEqual(monthly(ra).map(r=>[r.stem,r.branch]),monthly(rb).map(r=>[r.stem,r.branch]));assert.notEqual(ra.rows[0].branch,rb.rows[0].branch);
});
test('软件流月干或宫序被替换时仍保留文献月干及承星，软件对照单独待核',()=>{
 for(const change of [h=>h.monthly.heavenlyStem='庚',h=>h.monthly.index=(h.monthly.index+1)%12]){const c=candidate({horoscopeDivide:'exact'}),date='2027-02-05',h=professionalPeriods(c,date);change(h);const r=reviewWangTiming(c,date,0,h);assert.ok(monthly(r).every(r=>r.referenceGanzhi==='癸丑'&&r.referenceStatus==='ready'&&r.branch&&r.status==='held'&&r.agrees===null&&r.softwareBranch===null));}
});
test('实际闰月月干衔接继续待核，前后普通月按各自月数核算，流日累计另列状态',()=>{
 const c=candidate(),date='2023-04-01',r=reviewWangTiming(c,date,0,professionalPeriods(c,date));assert.ok(monthly(r).every(r=>r.referenceStatus==='held'&&r.stem==='待核'&&r.branch===null&&r.agrees===null&&r.reason.includes('闰月')));assert.equal(r.rows[0].key,'monthly');assert.ok(r.rows[0].branch);
 for(const date of ['2023-01-23','2023-03-01','2023-05-15']){const r=reviewWangTiming(c,date,0,professionalPeriods(c,date));assert.ok(monthly(r).every(r=>r.referenceStatus==='ready'));}
});
test('软件流昌清单缺失只暂停对照，文献月干结果与其他层采用身份保留',()=>{
 const c=candidate(),date='2027-06-15',h=professionalPeriods(c,date);h.monthly.stars=[];const r=reviewWangTiming(c,date,0,h);assert.ok(monthly(r).every(r=>r.referenceStatus==='ready'&&r.branch&&r.status==='held'&&r.agrees===null));assert.ok(r.flowRows.filter(r=>['大限','流年'].includes(r.scope)).every(r=>r.stemRule.includes('借用当前软件')));
});
