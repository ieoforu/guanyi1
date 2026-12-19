import test from 'node:test';import assert from 'node:assert/strict';
import {readZiweiQuestionWindow as window,compareZiweiQuestionWindow} from '../src/ziweiQuestionWindow.js';
import {readZiweiQuestionTime} from '../src/ziweiQuestionTime.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiQuestionContext} from '../src/ziweiQuestionContext.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {ziweiQuestionPeriodTargets,buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const spans=r=>r.windows.map(w=>[w.from,w.to]);
const interpretation=(question,criterion='2027年3月1日至15日收到正式晋升通知')=>interpretZiweiQuestion({question,criterion,task:'event',referenceDate:'2026-12-09'});
const context=(r,date='2027-03-10',birthDate='1990-06-15')=>reviewZiweiQuestionContext({result:r,topicId:'career',date,birthDate});

test('连续日期缩写只承接同一范围的年月，至/到/连接线及全角写法保持完整15天',()=>{
 for(const text of ['2027年3月1日至15日','2027年3月1日到15号','2027年3月1日—15日','2027年3月1日-15日','2027-03-01至15日','２０２７年３月１日至１５日','2027年三月1日至15日']){
  const r=window(text);assert.equal(r.unresolved,false,text);assert.deepEqual(spans(r),[['2027-03-01','2027-03-15']],text);assert.equal(r.windows[0].precision,'day-range');
 }
});

test('同年跨月与完整跨年各按写明的日期，不以省略年份猜下一年',()=>{
 assert.deepEqual(spans(window('2027年3月28日至4月3日')),[['2027-03-28','2027-04-03']]);
 assert.deepEqual(spans(window('2027-03-28-2027-04-03')),[['2027-03-28','2027-04-03']]);
 assert.deepEqual(spans(window('2027年12月30日至2028年1月2日')),[['2027-12-30','2028-01-02']]);
 for(const text of ['2027年12月30日至1月2日','2027年3月31日至30日','2027年3月15日至1日']){const r=window(text);assert.equal(r.unresolved,true);assert.deepEqual(r.windows,[]);assert.ok(r.issues.some(s=>s.includes('倒置')));}
});

test('缩写闰日、大小月及坏起止按真实公历验证，不退化成一个起日',()=>{
 assert.deepEqual(spans(window('2028年2月28日至29日')),[['2028-02-28','2028-02-29']]);
 for(const text of ['2027年2月28日至29日','2027年4月1日至31日','2027年2月30日至3月1日','2027年3月1日至13月2日']){const r=window(text);assert.equal(r.unresolved,true,text);assert.deepEqual(r.windows,[],text);}
});

test('多位数的坏月日必须整体拒绝，不截成15日或退回整个月份',()=>{
 for(const text of ['2027年3月1日至2027年3月150日','2027年3月150日至2027年3月15日','2027年3月1日至150日','2027年3月150日至15日','2027年3月150日','2027年130月','2027年3月至130月']){const r=window(text);assert.equal(r.unresolved,true,text);assert.deepEqual(r.windows,[],text);assert.ok(r.issues.some(s=>/不存在/.test(s)),text);}
});

test('散列日数或缺单位的端点仍待明确，不把第一个日期当作整项已识别',()=>{
 for(const text of ['2027年3月1日和15日','2027年3月1日或15日','2027年3月1日起15日内','2027年3月1日至15','2027年3月1日至3月15']){
  const r=window(text);assert.equal(r.unresolved,true,text);assert.ok(r.issues.length,text);
  const c=context(interpretation(text+'能正式晋升吗'));assert.equal(c.blocked,true);assert.ok(c.targets.every(t=>t.disabled));
 }
 const missing=window('15日能晋升吗');assert.equal(missing.unresolved,true);assert.deepEqual(missing.windows,[]);
});

test('明确分离范围各自保留，彼此不补空档或借用前一段年月',()=>{
 const r=window('2027年3月1日至5日或2027年5月10日至15日');assert.equal(r.unresolved,false);assert.deepEqual(spans(r),[['2027-03-01','2027-03-05'],['2027-05-10','2027-05-15']]);
 const sources=[{id:'question',window:r}];assert.equal(compareZiweiQuestionWindow(sources,'2027-04-01').status,'outside');assert.equal(compareZiweiQuestionWindow(sources,'2027-05-12').status,'inside');
 assert.equal(window('2027年3月1日至5日或5月10日至15日').unresolved,true);
});

test('提问参考年份用于相对年范围，提取起止快捷入口并保留缩写原文来源',()=>{
 const r=readZiweiQuestionTime('明年3月1日至15日能正式晋升吗','','2026-12-09');assert.equal(r.state,'identified');assert.deepEqual(r.sources[0].dates.map(d=>d.text),['2027-03-01','2027-03-15']);assert.ok(r.sources[0].dates.every(d=>d.via==='range-endpoint'&&d.rangeText==='2027年3月1日至15日'));
 const c=context(interpretation('2027年3月1日至15日能正式晋升吗'));assert.equal(c.window.status,'inside');assert.ok(c.targets.some(t=>t.date==='2027-03-15'&&t.kind==='date'&&!t.disabled));assert.equal(c.navigation.ranges[0].to,'2027-03-15');
 assert.equal(readZiweiQuestionTime('明年3月1日至15日','','').state,'needs-confirmation');
});

test('问题与标准求真实日期交集，原文/输入不变；期限对应不解除事件未决',()=>{
 const r=interpretation('2027年3月1日至15日能正式晋升吗','2027年3月5日至10日收到正式晋升通知'),before=JSON.stringify(r),c=context(r);
 assert.deepEqual(c.window.intersections,[{from:'2027-03-05',to:'2027-03-10'}]);assert.equal(JSON.stringify(r),before);
 const e=reviewZiweiEventEvidence({interpretation:r,synthesis:{status:'ready',findings:[],evidence:[]},topicId:'career',date:'2027-03-08'}).events[0];assert.equal(e.outcomeStatus,'unresolved');
 const conflict=context(interpretation('2027年3月1日至5日能正式晋升吗','2027年3月10日至15日收到正式晋升通知'));assert.equal(conflict.window.status,'conflict');assert.equal(conflict.navigation.status,'held');
});

test('复合事件与学业阶段各用自身缩写范围，另一件事的日期不解锁本项',()=>{
 const r=interpretation('2027年3月1日至15日能晋升吗；2027年4月2日至8日能买房签约吗','2027年3月1日至15日收到正式晋升通知；2027年4月2日至8日房屋签约完成'),c=context(r),a=c.eventContexts.find(e=>e.id==='promotion'),b=c.eventContexts.find(e=>e.id==='home');
 assert.deepEqual(a.context.navigation.ranges.map(({from,to})=>[from,to]),[['2027-03-01','2027-03-15']]);assert.deepEqual(b.context.navigation.ranges.map(({from,to})=>[from,to]),[['2027-04-02','2027-04-08']]);
 const study=interpretZiweiQuestion({question:'2027年3月1日至5日初试能通过吗；2027年4月1日至3日复试能通过吗',criterion:'2027年3月1日至5日初试通过；2027年4月1日至3日复试通过',task:'event',referenceDate:'2026-12-09'});
 const stages=reviewZiweiQuestionContext({result:study,topicId:'study',date:'2027-03-02',birthDate:'1990-06-15'}).studyStageContexts;assert.equal(stages.length,2);assert.ok(stages.every(s=>s.context.navigation.status==='ready'));assert.equal(stages[0].context.navigation.ranges[0].to,'2027-03-05');assert.equal(stages[1].context.navigation.ranges[0].to,'2027-04-03');
});

test('缩写与完整范围末端的日前边界继续待明确，能浏览内部但不把不明边界算进整段已核',()=>{
 const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
 for(const end of ['15日','2027年3月15日']){
  const text='2027年3月1日至'+end+'前',r=window(text);assert.equal(r.unresolved,false);assert.equal(r.windows[0].uncertainBoundary,'2027-03-15');
  const i=interpretation(text+'能正式晋升吗',text+'收到正式晋升通知'),inside=context(i,'2027-03-14');assert.equal(inside.window.status,'inside');assert.equal(inside.navigation.actions.find(a=>a.id==='next-day').disabled,true);
  const target=ziweiQuestionPeriodTargets(c,i,'career','2027-03-14')[0];assert.equal(target.status,'held');assert.match(target.reason,/边界日/);assert.equal(context(i,'2027-03-15').window.status,'boundary');
 }
 for(const suffix of ['后','以后','起'])assert.equal(window('2027年3月1日至15日'+suffix).unresolved,true);
 const narrowed=interpretation('2027年3月1日至15日前能正式晋升吗','2027年3月5日至10日收到正式晋升通知');assert.equal(ziweiQuestionPeriodTargets(c,narrowed,'career','2027-03-08')[0].status,'ready');
});

test('日元金额与编号线路、楼宇不因数字加日或号而被当成缺年月的日期',()=>{
 for(const text of ['2027年收入能增加15日元吗','2027年在3号线沿线能入职吗','2027年搬到2号楼可以吗','2027年3号项目能签约吗']){const r=window(text);assert.equal(r.unresolved,false,text);assert.deepEqual(spans(r),[['2027-01-01','2027-12-31']]);}
 assert.equal(window('2027年3月1日和15号能面试吗').unresolved,true);
});

test('缩写范围进入真正逐日年月阅读，候选出生日期分别裁切，不只计算起日',async()=>{
 const r=interpretation('2027年3月1日至15日能正式晋升吗'),make=date=>buildProfessionalChart({date,time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
 const a=make('1990-06-15'),b=make('2027-03-05'),options={yieldControl:()=>Promise.resolve()};
 const target=ziweiQuestionPeriodTargets(a,r,'career','2027-03-10')[0];assert.equal(target.status,'ready');assert.deepEqual(target.years,[2027]);
 const first=await buildZiweiQuestionPeriodReading(a,r,'career',target.id,2027,0,'2027-03-10',options);assert.equal(first.requestedDays,15);assert.equal(first.availableDays,15);assert.equal(first.segments[0].start,'2027-03-01');assert.equal(first.segments.at(-1).end,'2027-03-15');
 const second=await buildZiweiQuestionPeriodReading(b,r,'career',target.id,2027,0,'2027-03-10',options);assert.equal(second.requestedDays,11);assert.equal(second.ranges[0].from,'2027-03-05');assert.equal(second.rangeLimited,true);assert.equal(second.outcomeStatus,undefined);assert.equal(second.score,undefined);
});
