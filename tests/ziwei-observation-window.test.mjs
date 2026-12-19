import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {observationRequest,traceObservationWindow} from '../src/ziweiObservationWindow.js';

const make=(extra={})=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',dayBoundary:'midnight',
  recordBasis:'standard-beijing',calculationBasis:'standard-beijing',...extra}).candidates[0];
const candidate=make();
const query=(question,date='2027-06-15',extra={})=>({candidate,topicId:'career',date,timeIndex:0,guide:{plan:{canTime:true}},
  interpretation:interpretZiweiQuestion({question,criterion:question.includes('升职')?'以正式晋升文件生效为准':'',referenceDate:'2026-05-01'}),...extra});
const trace=(args,options={})=>traceObservationWindow(args,{yieldControl:()=>Promise.resolve(),...options});
const next=d=>new Date(Date.parse(d)+86400000).toISOString().slice(0,10);

test('期限交集封闭，跨年、越界和无法成句的期限都不冒填默认年份',()=>{
 const w=observationRequest(query('2027年6月会升职吗？'));
 assert.deepEqual([w.from,w.to,w.days],['2027-06-01','2027-06-30',30]);
 for(const q of [query('2027年7月会升职吗？'),query('2025年至2028年事业如何？'),
  query('2027年6月起会升职吗？'),query('','2027-06-15',{guide:{plan:{canTime:false}}}),
  query('','2099-08-02',{timeIndex:12,candidate:make({dayBoundary:'zi-start'})}),
  query('','1990-08-16'),query('','2027-06-15',{topicId:'health'})]){
  assert.equal(observationRequest(q).status,'held',q.interpretation.text);
 }
});

test('跨年连续覆盖，每段首尾与独立单日复算一致，保留空段和不同层的原名',async()=>{
 const q=query('2026年12月到2027年2月事业如何？','2027-01-26');
 const result=await trace(q);
 assert.equal(result.status,'ready');assert.equal(result.days,90);
 let start='2026-12-01';
 for(const row of result.segments){
  assert.equal(row.from,start);
  for(const date of [row.from,row.to]){
   const actual=analyzeZiweiLayers(q.candidate,q.topicId,professionalPeriods(q.candidate,date,0),{date,timeIndex:0});
   for(const band of row.bands){
    const actualBand=actual.scopes.find(s=>s.key===band.key);
    assert.deepEqual(band.direct,actualBand.rows.filter(r=>r.palace==='官禄').map(({star,kind})=>({star,kind})));
   }
  }
  start=next(row.to);
 }
 assert.equal(start,'2027-03-01');
 const whole=await trace(query(''));
 assert.equal(whole.days,365);
 assert.ok(whole.segments.some(s=>s.summary==='未见直接联系'));
 assert.ok(whole.segments.some(s=>s.mixed));
 assert.ok(whole.segments.some(s=>s.bands.some(b=>b.moving.length)));
});

test('跨闰月并按节气分界、晚子换日时保持覆盖和实盘月干支',async()=>{
 const c=make({horoscopeDivide:'exact',dayBoundary:'zi-start'});
 const result=await trace(query('2023年3月到4月事业如何？','2023-03-20',{candidate:c,timeIndex:12}));
 assert.equal(result.status,'ready');
 assert.ok(result.segments.some(s=>s.label.includes('闰')));
 let date='2023-03-01';
 for(const row of result.segments){
  assert.equal(row.from,date);
  while(date<=row.to){
   const m=professionalPeriods(c,date,12).monthly;
   assert.equal(row.bands.at(-1).ganzhi,m.heavenlyStem+m.earthlyBranch);
   date=next(date);
  }
 }
 assert.equal(date,'2023-05-01');
});

test('取消、候选改动或四化损坏都不能带出一半的结果',async()=>{
 const q=query('',undefined,{candidate:make()});
 let calls=0;
 const result=await trace(q,{cancelled:()=>calls>=2,yieldControl:async()=>{calls++;}});
 assert.deepEqual(result,{status:'cancelled',segments:[]});
 const changed=await trace(q,{yieldControl:async()=>{q.candidate.options.config.yearDivide='exact';}});
 assert.equal(changed.status,'cancelled');
 const c=make();c.chart.palaces[0].majorStars=[];
 const bad=await trace(query('',undefined,{candidate:c}));
 assert.equal(bad.status,'held');
 assert.deepEqual(bad.segments,[]);
});
