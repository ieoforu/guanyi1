import test from 'node:test';
import assert from 'node:assert/strict';
import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
import {ziweiQuestionPeriodComparisonTargets} from '../src/ziweiQuestionPeriodComparisonTargets.js';
import {buildZiweiQuestionPeriodComparison} from '../src/ziweiQuestionPeriodComparison.js';
import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
const immediate={yieldControl:()=>Promise.resolve()},input={date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',dayBoundary:'compare',calculationBasis:'true-solar',longitude:104.065735};
const intent=extra=>interpretZiweiQuestion({question:'2027年12月28日至2028年1月8日能正式晋升吗？',criterion:'2027年12月28日至2028年1月8日正式职级提高',referenceDate:'2026-12-04',task:'event',...extra});
const comparison=()=>compareZiweiTimeBases(input,immediate);

test('四种时间基准保留整段跨年事件的同一目标，各自范围与标签可追溯',async()=>{
 const r=await comparison(),i=intent(),before=JSON.stringify([r,i]),ts=ziweiQuestionPeriodComparisonTargets(r.packet,i,'career','2026-12-04');assert.equal(ts.length,1);const t=ts[0];assert.equal(t.status,'ready');assert.deepEqual(t.years,[2027,2028]);assert.deepEqual(t.ranges,[{from:'2027-12-28',to:'2028-01-08'}]);assert.equal(t.candidates.length,4);assert.ok(t.candidates.every(c=>c.status==='ready'&&/北京时间|当地钟表时|地方平太阳时|真太阳时/.test(c.label)));assert.equal(JSON.stringify([r,i]),before);
});
test('整段期限逐候选独立计算，与分别调用阅读器的所有日期及四层事实一致',async()=>{
 const {packet}=await comparison(),i=intent(),t=ziweiQuestionPeriodComparisonTargets(packet,i,'career','2026-12-04')[0],r=await buildZiweiQuestionPeriodComparison(packet,i,'career',t.id,'all',0,'2026-12-04',immediate);assert.equal(r.status,'ready');assert.equal(r.coverage,'target-ranges');assert.deepEqual(r.years,[2027,2028]);assert.equal(r.segments[0].start,'2027-12-28');assert.equal(r.segments.at(-1).end,'2028-01-08');assert.ok(r.segments.some(s=>s.hasDifferences));assert.ok(r.candidates.every(c=>/北京时间|当地钟表时|地方平太阳时|真太阳时/.test(c.label)));
 for(const c of packet.candidates){const own=await buildZiweiQuestionPeriodReading(c,i,'career',t.id,'all',0,'2026-12-04',immediate);assert.equal(own.requestedDays,12);for(const segment of r.segments)for(const facet of segment.facets){const v=facet.values.find(v=>v.candidateId===c.id),s=own.segments.find(s=>s.start<=segment.start&&s.end>=segment.end);assert.deepEqual(v.scope,s.scopes.find(s=>s.key===facet.key));}}
});
test('出生日期跨年时用各候选范围并集提供年份入口，不能把缺覆盖日期填给另一基准',async()=>{
 const {packet}=await compareZiweiTimeBases({...input,time:'00:20'},immediate),i=intent({question:'1999年12月31日至2000年1月2日能正式晋升吗？',criterion:'1999年12月31日至2000年1月2日正式职级提高',referenceDate:'1999-12-01'}),t=ziweiQuestionPeriodComparisonTargets(packet,i,'career','2000-01-02')[0];assert.equal(t.status,'ready');assert.deepEqual(t.years,[1999,2000]);assert.ok(t.candidates.some(c=>c.years.includes(1999)));assert.ok(t.candidates.some(c=>!c.years.includes(1999)));
 const r=await buildZiweiQuestionPeriodComparison(packet,i,'career',t.id,'all',12,'2000-01-02',immediate),first=r.segments.find(s=>s.start==='1999-12-31');assert.equal(r.rangeLimited,true);assert.ok(first);assert.equal(first.status,'held');assert.ok(first.facets[0].values.some(v=>v.status==='ready'));assert.ok(first.facets[0].values.some(v=>v.status==='held'));assert.ok(r.segments.some(s=>s.end==='2000-01-02'));
});
test('整段可另核同来源流月位置，七个比较面保留时间基准标签及出处',async()=>{
 const {packet}=await comparison(),i=intent(),t=ziweiQuestionPeriodComparisonTargets(packet,i,'career','2026-12-04')[0],r=await buildZiweiQuestionPeriodComparison(packet,i,'career',t.id,'all',0,'2026-12-04',{...immediate,includeSourceMonths:true});assert.equal(r.includeSourceMonths,true);assert.ok(r.segments.every(s=>s.facets.length===7));for(const s of r.segments)for(const f of s.facets.filter(f=>f.key.startsWith('source-month:')))for(const v of f.values){assert.ok(/北京时间|当地钟表时|地方平太阳时|真太阳时/.test(v.label));if(v.status==='ready')assert.ok(v.monthSource.source.url);}
});
test('换问题、主题或阶段不沿用原期限，未明确的范围及他人动机不生成已核目标',async()=>{
 const {packet}=await comparison();assert.deepEqual(ziweiQuestionPeriodComparisonTargets(packet,intent(),'home','2026-12-04'),[]);assert.deepEqual(ziweiQuestionPeriodComparisonTargets(packet,intent({question:'他到底怎么想？',criterion:''}),'career','2026-12-04'),[]);const open=ziweiQuestionPeriodComparisonTargets(packet,intent({question:'明年以后能正式晋升吗？',criterion:'正式职级提高'}),'career','2026-12-04');assert.ok(open.length);assert.ok(open.every(t=>t.status==='held'&&t.reason));const exam=ziweiQuestionPeriodComparisonTargets(packet,intent({question:'2027年3月初试及2028年4月复试能通过吗？',criterion:'2027年3月初试达线；2028年4月复试通过'}),'study','2026-12-04');assert.ok(exam.length>=2);assert.ok(exam.some(t=>t.years.includes(2027)&&!t.years.includes(2028)));assert.ok(exam.some(t=>t.years.includes(2028)&&!t.years.includes(2027)));
});
test('取消时间基准的逐日期限比较不留下半份候选结果',async()=>{const {packet}=await comparison(),i=intent(),t=ziweiQuestionPeriodComparisonTargets(packet,i,'career','2026-12-04')[0];let cancel=false;const r=await buildZiweiQuestionPeriodComparison(packet,i,'career',t.id,'all',0,'2026-12-04',{...immediate,shouldCancel:()=>cancel,onProgress:()=>cancel=true});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);});
