import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
import {reviewWangLectureHour,WANG_LECTURE_HOUR_SOURCE} from '../src/ziweiWangLectureHour.js';
import {reviewZiweiFlowMethods} from '../src/ziweiFlowMethodReview.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const hourly=r=>r.facets.find(f=>f.key==='hourly');

test('讲义网页转录固定地支流时：十二时支与早晚子时逐一映射当前本命原位',()=>{
 const c=candidate(),before=JSON.stringify(c),date='2026-12-02';
 for(let hour=0;hour<=12;hour++){
  const r=reviewWangLectureHour(c,date,hour),branch=ZIWEI_BRANCHES[hour%12],p=c.chart.palaces.find(p=>p.branch===branch);
  assert.equal(r.status,'ready');assert.deepEqual(r.position,{name:p.name,ganzhi:p.ganzhi,branch,branchIndex:hour%12,index:(hour+10)%12});
  assert.equal(r.scope.hourBranch,branch);assert.equal(r.scope.effectiveDate,date);assert.equal(r.sourceRuleComplete,false);
 }
 assert.equal(JSON.stringify(c),before);
});

test('固定时支公式不依赖月日命宫，出生闰月与查询闰月不借其他文献补规则',()=>{
 const c=candidate({date:'2023-03-25'});assert.equal(c.chart.rawDates.lunarDate.isLeap,true);
 const ordinary=reviewWangLectureHour(c,'2026-12-02',6),leap=reviewWangLectureHour(c,'2023-04-06',6);
 assert.equal(leap.status,'ready');assert.deepEqual(leap.position,ordinary.position);assert.equal(leap.position.branch,'午');
 const r=reviewZiweiFlowMethods(c,undefined,{date:'2023-04-06',timeIndex:6}),f=hourly(r);
 assert.equal(f.values.find(v=>v.id==='wang-lecture-hourly').status,'ready');assert.ok(f.values.filter(v=>v.id!=='wang-lecture-hourly').every(v=>v.status==='held'));assert.equal(f.status,'partial');assert.equal(f.hasDifferences,false);
});

test('晚子采用日仅推进一次，跨春节仍为子宫；0点换日保留原日，范围外暂停',()=>{
 const c=candidate({dayBoundary:'zi-start'}),late=reviewWangLectureHour(c,'2024-02-09',12),next=reviewWangLectureHour(c,'2024-02-10',0);
 assert.equal(late.scope.effectiveDate,'2024-02-10');assert.equal(late.scope.advanced,true);assert.deepEqual(late.position,next.position);
 const current=reviewWangLectureHour(candidate(),'2024-02-09',12);assert.equal(current.scope.effectiveDate,'2024-02-09');assert.equal(current.scope.advanced,false);assert.deepEqual(current.position,late.position);
 const outside=reviewWangLectureHour(c,'2099-12-31',12);assert.equal(outside.status,'held');assert.equal(outside.position,null);assert.match(outside.reason,/推进2100年.*超出/);
});

test('非法查询、缺失候选与不完整本命框架暂停，不能凭时支填出看似完整的宫位',()=>{
 const c=candidate();
 for(const [date,hour] of [['2026-02-30',0],['2026-12-02',13],['2026-12-02',-1],['2026-12-02','0'],['1989-12-02',0]]){const r=reviewWangLectureHour(c,date,hour);assert.equal(r.status,'held');assert.equal(r.position,null);}
 for(const change of [c=>c.chart.palaces.pop(),c=>c.chart.palaces[0].index=12,c=>c.chart.palaces[0].ganzhi='甲子',c=>c.chart.palaces[0].name='错宫',c=>delete c.options.config.dayDivide]){const a=candidate();change(a);assert.equal(reviewWangLectureHour(a,'2026-12-02',0).status,'held');}
 assert.equal(reviewWangLectureHour(null,'2026-12-02',0).status,'held');
});

test('内部自洽但来自另一出生资料的本命宫序不能冒充当前候选',()=>{
 const c=candidate(),other=candidate({time:'14:00'});c.chart=other.chart;
 const r=reviewWangLectureHour(c,'2026-12-02',0);assert.equal(r.status,'held');assert.equal(r.position,null);assert.match(r.reason,/与出生采用资料不对应/);
});

test('网页转录独立保留题名、段落及书影未核范围，不归入另一重排本或完整作者体系',()=>{
 const r=reviewWangLectureHour(candidate(),'2026-12-02',0),s=WANG_LECTURE_HOUR_SOURCE;
 assert.equal(s.id,'WANG-LECTURE-HOUR-SCRIBD-761380840');assert.match(s.url,/761380840/);assert.match(s.locator,/223—224/);assert.match(s.locator,/不是已核印本/);assert.deepEqual(s.review,{transcription:true,facsimile:false,edition:false});
 assert.equal(r.sourceRuleComplete,false);assert.match(r.qualification,/不解除指定重排本/);assert.match(r.boundary,/没有重排流时全盘/);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('时间对照的流时单独增加转录来源，旧王氏起点仍待核且不凭三项已知宣称全部一致',()=>{
 const c=candidate(),q={date:'2026-12-02',timeIndex:0},h=professionalPeriods(c,q.date,q.timeIndex),before=JSON.stringify([c,h]),r=reviewZiweiFlowMethods(c,h,q),f=hourly(r);
 assert.deepEqual(r.facets.map(f=>f.values.length),[3,3,4]);assert.equal(f.values.find(v=>v.id==='wang-reference').status,'held');
 const v=f.values.find(v=>v.id==='wang-lecture-hourly');assert.equal(v.status,'ready');assert.equal(v.position.branch,'子');assert.equal(v.sourceStatus,'transcription-only');assert.equal(v.sourceRuleComplete,false);assert.equal(f.status,'partial');assert.notEqual(v.source.url,f.values.find(v=>v.id==='wang-reference').source.url);
 assert.equal(r.eventMergeStatus,'held');assert.match(r.decision,/转录不会解除另一版本的待核/);assert.equal(JSON.stringify([c,h]),before);
});

test('陈旧或缺失软件不污染转录计算，已知两种公式真有位置差异时照实保留',()=>{
 const c=candidate(),q={date:'2026-12-02',timeIndex:0},h=professionalPeriods(c,q.date,q.timeIndex);h.solarDate='2026-12-01';
 const r=reviewZiweiFlowMethods(c,h,q),f=hourly(r),lecture=f.values.find(v=>v.id==='wang-lecture-hourly'),zhang=f.values.find(v=>v.id==='zhang-reference');
 assert.equal(f.values.find(v=>v.id==='software').status,'held');assert.equal(lecture.status,'ready');assert.equal(zhang.status,'ready');assert.equal(f.hasDifferences,lecture.position.branchIndex!==zhang.position.branchIndex);assert.equal(f.status,'partial');
 assert.deepEqual(hourly(reviewZiweiFlowMethods(c,undefined,q)).values.find(v=>v.id==='wang-lecture-hourly').position,lecture.position);
});
