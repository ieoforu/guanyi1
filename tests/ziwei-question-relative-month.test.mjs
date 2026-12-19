import test from 'node:test';import assert from 'node:assert/strict';
import {readZiweiQuestionTime} from '../src/ziweiQuestionTime.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
const window=r=>r.sources[0].window.windows.map(w=>[w.from,w.to]);
const ask=(question,criterion='',referenceDate='2026-12-10')=>interpretZiweiQuestion({question,criterion,referenceDate,task:'event'});

test('本月、上月、下月按参考日的公历月份处理，保留原词及换算出处',()=>{
 for(const [term,from,to]of [['本月','2026-12-01','2026-12-31'],['这个月','2026-12-01','2026-12-31'],['这月','2026-12-01','2026-12-31'],['上个月','2026-11-01','2026-11-30'],['上月','2026-11-01','2026-11-30'],['下个月','2027-01-01','2027-01-31'],['下月','2027-01-01','2027-01-31']]){
  const r=readZiweiQuestionTime(term+'能收到录用通知吗','','2026-12-10');
  assert.equal(r.state,'identified',term);assert.deepEqual(window(r),[[from,to]]);assert.equal(r.hasRelative,true);
  assert.equal(r.sources[0].relativeMonths[0].term,term);assert.equal(r.sources[0].relativeMonths[0].referenceDate,'2026-12-10');assert.match(r.sources[0].relativeMonths[0].calendar,/公历/);
  assert.deepEqual(r.years,[Number(from.slice(0,4))]);assert.deepEqual(r.months,[Number(from.slice(5,7))]);
 }
 const r=readZiweiQuestionTime('上月','','2027-01-31');assert.deepEqual(window(r),[['2026-12-01','2026-12-31']]);
});

test('闰年与月末按完整公历月核对，具体数字日、跨月范围及截止边界沿原规则保留',()=>{
 assert.deepEqual(window(readZiweiQuestionTime('下个月','','2028-01-31')),[['2028-02-01','2028-02-29']]);
 assert.deepEqual(window(readZiweiQuestionTime('下个月15日','','2026-12-10')),[['2027-01-15','2027-01-15']]);
 assert.deepEqual(window(readZiweiQuestionTime('本月至下个月','','2026-12-10')),[['2026-12-01','2027-01-31']]);
 const deadline=readZiweiQuestionTime('截至下个月15日','','2026-12-10');assert.deepEqual(window(deadline),[[null,'2027-01-15']]);
 const boundary=ask('下个月15日前能收到录用通知吗','收到正式录用通知');assert.equal(reviewZiweiQuestionContext({result:boundary,topicId:'career',date:'2027-01-15'}).window.status,'boundary');
});

test('查询盘面日期不充当参考日，原问题保留且导航和整段范围一致',()=>{
 const r=ask('下个月能收到录用通知吗','下个月实际收到正式录用通知'),original=JSON.stringify(r);
 for(const date of ['2026-12-10','2028-05-10']){
  const context=reviewZiweiQuestionContext({result:r,topicId:'career',date,birthDate:'1990-06-15'});assert.equal(context.window.status,'outside');assert.deepEqual(context.window.intersections,[{from:'2027-01-01',to:'2027-01-31'}]);assert.ok(context.targets.some(t=>t.date==='2027-01-01'&&!t.disabled));
 }
 assert.equal(r.text,'下个月能收到录用通知吗');assert.equal(JSON.stringify(r),original);
 assert.deepEqual(window(ask('下个月能收到录用通知吗','','2027-01-10').time),[['2027-02-01','2027-02-28']]);
});

test('缺参考日、农历、月底、滚动月数和冲突锚点不补成确定期限',()=>{
 for(const ref of ['', '2026-02-30']){const r=readZiweiQuestionTime('下个月能收到录用通知吗','',ref);assert.equal(r.state,'needs-confirmation');assert.deepEqual(r.years,[]);assert.equal(r.referenceDate,null);}
 for(const q of ['农历下个月能收到录用通知吗','下个月底能收到录用通知吗','2027年下个月能收到录用通知吗','未来三个月能收到录用通知吗','下下个月能收到录用通知吗','下个月十五日能收到录用通知吗']){const r=ask(q);assert.equal(r.time.state,'needs-confirmation',q);assert.equal(reviewZiweiQuestionContext({result:r,topicId:'career',date:'2027-01-01'}).blocked,true,q);}
});

test('复合事件分别绑定本月与下月，排除条款和已知背景不提供另一事件的期限',()=>{
 const r=ask('本月能收到录用通知，并下个月实际入职吗','本月收到正式录用通知，下个月完成实际入职');
 assert.equal(r.eventTimes.length,2);const offer=r.eventTimes.find(e=>e.id==='offer'),onboard=r.eventTimes.find(e=>e.id==='onboard');
 assert.equal(offer.status,'bound');assert.equal(onboard.status,'bound');assert.deepEqual(window(offer.time),[['2026-12-01','2026-12-31']]);assert.deepEqual(window(onboard.time),[['2027-01-01','2027-01-31']]);
 const excluded=ask('本月能收到录用通知吗','本月实际收到正式录用通知；不含下个月口头承诺');assert.deepEqual(excluded.years,[2026]);assert.deepEqual(excluded.requestedMonths,[12]);
 const background=ask('上个月已收到录用通知，下个月能实际入职吗','下个月完成实际入职');assert.equal(background.knownEvents.length,1);assert.deepEqual(background.years,[2027]);assert.equal(background.requestedEvents[0].id,'onboard');
 const joined=ask('本月已收到正式录用通知并在下个月能实际入职吗','下个月完成实际入职');assert.equal(joined.knownEvents.length,1);assert.deepEqual(joined.years,[2027]);assert.deepEqual(joined.requestedEvents.map(e=>e.id),['onboard']);
 const separate=ask('本月能收到正式录用通知并在下个月能实际入职吗','本月实际收到正式录用通知并在下个月完成实际入职');assert.ok(separate.eventTimes.every(e=>e.status==='bound'));assert.deepEqual(separate.eventTimes.map(e=>e.time.years),[[2026],[2027]]);
});

test('跨出排盘年界仍保留原月份含义，入口暂停而不改为可排盘的月份',()=>{
 const r=ask('下个月能收到正式录用通知吗','下个月实际收到正式录用通知','2099-12-10');assert.deepEqual(r.years,[2100]);assert.deepEqual(window(r.time),[['2100-01-01','2100-01-31']]);
 const context=reviewZiweiQuestionContext({result:r,topicId:'career',date:'2099-12-10',birthDate:'1990-06-15'});assert.ok(context.targets.length);assert.ok(context.targets.every(t=>t.disabled));assert.equal(context.navigation.status,'held');
 const rolling=ask('2027年三个月内能实际入职吗');assert.equal(rolling.time.state,'needs-confirmation');assert.equal(reviewZiweiQuestionContext({result:rolling,topicId:'career',date:'2027-01-01'}).blocked,true);
});
