import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {reviewZiweiFlowMethods} from '../src/ziweiFlowMethodReview.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=buildProfessionalChart(input).candidates[0],fast={includeSourceMonths:true,yieldControl:()=>Promise.resolve()};
const ask=range=>interpretZiweiQuestion({question:range+'能正式晋升吗？',criterion:range+'正式职级提高',referenceDate:'2026-12-03'});
const run=(range='2027年3月1日至2027年3月3日',a=c,hour=0,options=fast)=>buildZiweiQuestionPeriodReading(a,ask(range),'career','promotion',Number(range.slice(0,4)),hour,'2027-06-15',options);
test('普通月份逐日核三种流月定位，不因流日变化把流月段拆成每天',async()=>{
 const before=JSON.stringify(c),r=await run();assert.equal(r.status,'ready');assert.equal(r.sourceMonthKnownDays,3);assert.equal(r.segments.length,1);assert.equal(r.segments[0].sourceMonth.status,'same');assert.equal(r.segments[0].sourceMonth.values.length,3);assert.equal(JSON.stringify(c),before);assert.ok(r.segments.every(s=>!s.sourceMonth.values.some(v=>['daily','hourly'].includes(v.id))));
});
test('闰月开始时软件月结构未变，来源进入待核也必须另分一段',async()=>{
 const range='2023年3月21日至2023年3月23日',plain=await run(range,c,0,{...fast,includeSourceMonths:false}),r=await run(range);assert.equal(plain.segments.length,1);assert.equal(r.segments.length,2);assert.equal(r.status,'partial');assert.equal(r.availableDays,3);assert.equal(r.sourceMonthKnownDays,1);const s=r.segments[1];assert.equal(s.start,'2023-03-22');assert.deepEqual(s.changedLayers,[]);assert.equal(s.sourceMonthChanged,true);assert.equal(s.sourceMonth.values.find(v=>v.id==='zhang-reference').status,'held');assert.ok(s.sourceMonth.values.filter(v=>v.id!=='zhang-reference').every(v=>v.status==='ready'));assert.match(s.sourceMonth.values.find(v=>v.id==='zhang-reference').text,/闰月/);
});
test('闰月前后半的王氏位置各自保留，不替张氏资料补采用方式',async()=>{
 const r=await run('2023年4月5日至2023年4月7日'),a=r.segments[0],b=r.segments[1];assert.equal(b.start,'2023-04-06');assert.notEqual(a.sourceMonth.values.find(v=>v.id==='wang-reference').position.branch,b.sourceMonth.values.find(v=>v.id==='wang-reference').position.branch);assert.ok(r.segments.every(s=>s.sourceMonth.values.find(v=>v.id==='zhang-reference').status==='held'));assert.equal(r.sourceMonthKnownDays,0);assert.equal(r.status,'partial');assert.match(r.boundary,/跨体系事件合读继续暂缓/);
});
test('闰月出生只暂停未核王氏斗君，已知软件及张氏普通月原位保留',async()=>{
 const a=buildProfessionalChart({...input,date:'2023-03-22'}).candidates[0],r=await run(undefined,a),s=r.segments[0];assert.equal(s.sourceMonth.values.find(v=>v.id==='wang-reference').status,'held');assert.equal(s.sourceMonth.values.find(v=>v.id==='zhang-reference').status,'ready');assert.equal(s.sourceMonth.values.find(v=>v.id==='software').status,'ready');assert.equal(r.availableDays,3);assert.equal(r.sourceMonthKnownDays,0);assert.equal(r.status,'partial');
});
test('每段末日的独立原位复核对应三种来源，晚子换日只推进一次',async()=>{
 const a=buildProfessionalChart({...input,dayBoundary:'zi-start'}).candidates[0],r=await run('2024年2月8日至2024年2月11日',a,12);for(const s of r.segments){const h=professionalPeriods(a,s.end,12),expected=reviewZiweiFlowMethods(a,h,{date:s.end,timeIndex:12}).facets.find(f=>f.key==='monthly');assert.deepEqual(s.sourceMonth.values.map(v=>[v.id,v.status,v.position?.branchIndex]),expected.values.map(v=>[v.id,v.status,v.position?.branchIndex]));}assert.ok(r.segments.some(s=>s.start==='2024-02-09'));
});
test('普通月已核也保留来源页码与公式，不形成完整事件规则',async()=>{
 const r=await run(),values=r.segments[0].sourceMonth.values;assert.deepEqual(values.find(v=>v.id==='wang-reference').source.pages,[81,82,85,86]);assert.ok(values.find(v=>v.id==='zhang-reference').source.url.endsWith('hot_239585.html'));assert.ok(values.every(v=>v.rule&&v.source.url&&v.position));assert.equal(r.score,undefined);assert.equal(r.archive,undefined);assert.match(r.boundary,/未将王氏或张氏完整事件规则/);
});
test('取消来源核对不交付半段，不明确的模式直接拒绝',async()=>{
 let cancel=false;const r=await run('2027年3月1日至2027年3月10日',c,0,{...fast,shouldCancel:()=>cancel,onProgress:p=>{if(p.done===7)cancel=true;}});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);await assert.rejects(run(undefined,c,0,{...fast,includeSourceMonths:'yes'}),/请明确/);
});
