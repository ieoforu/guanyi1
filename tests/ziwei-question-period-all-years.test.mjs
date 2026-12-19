import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildZiweiQuestionPeriodReading,ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';
import {buildZiweiQuestionPeriodComparison} from '../src/ziweiQuestionPeriodComparison.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=buildProfessionalChart(input).candidates[0],date='2027-06-15',fast={yieldControl:()=>Promise.resolve()};
const question=(span='2027年12月28日至2028年1月8日')=>interpretZiweiQuestion({question:span+'能正式晋升吗？',criterion:span+'正式职级提高',referenceDate:'2026-12-04'});
const run=(i=question(),year='all',a=c,timeIndex=0,options=fast)=>buildZiweiQuestionPeriodReading(a,i,'career','promotion',year,timeIndex,date,options);
const shape=ss=>ss.map(s=>[s.key,s.status,s.ganzhi,s.landing,s.rows.map(r=>[r.star,r.kind,r.palace,r.layerPalace])]);

test('同一农历年月的结构连续跨过元旦，不因公历年号人为切段',async()=>{
 const i=question(),before=JSON.stringify([c,i]),r=await run(i);assert.equal(r.status,'ready');assert.equal(r.year,'all');assert.deepEqual(r.years,[2027,2028]);assert.equal(r.coverage,'target-ranges');assert.equal(r.requestedDays,12);assert.equal(r.availableDays,12);assert.equal(r.segments.length,1);assert.equal(r.segments[0].start,'2027-12-28');assert.equal(r.segments[0].end,'2028-01-08');
 for(const d of ['2027-12-31','2028-01-01','2028-01-08'])assert.deepEqual(shape(r.segments[0].scopes),shape(analyzeZiweiLayers(c,'career',professionalPeriods(c,d),{date:d,timeIndex:0}).scopes));
 assert.equal(JSON.stringify([c,i]),before);assert.match(r.boundary,/跨年不凭公历元旦强行分段/);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('完整两年逐日覆盖731日，包含闰日且进度不在跨年时重置',async()=>{
 let last=0;const r=await run(question('2027年至2028年'),'all',c,0,{...fast,onProgress:p=>{assert.equal(p.done,last+1);assert.equal(p.total,731);last=p.done;}});assert.equal(r.status,'ready');assert.equal(last,731);assert.equal(r.requestedDays,731);assert.equal(r.availableDays,731);assert.equal(r.segments.reduce((n,s)=>n+s.days,0),731);assert.equal(r.segments[0].start,'2027-01-01');assert.equal(r.segments.at(-1).end,'2028-12-31');assert.ok(r.segments.some(s=>s.start<='2028-02-29'&&s.end>='2028-02-29'));
 for(let i=1;i<r.segments.length;i++)assert.equal(Date.parse(r.segments[i].start)-Date.parse(r.segments[i-1].end),86400000);
});

test('跨年的两个独立月份不填中间空档，逐年模式仍只覆盖所选年',async()=>{
 const i=question('2027年3月和2028年4月'),all=await run(i),one=await run(i,2027);assert.equal(all.requestedDays,61);assert.equal(all.segments[0].start,'2027-03-01');assert.equal(all.segments.at(-1).end,'2028-04-30');assert.ok(all.segments.every(s=>s.start.startsWith('2027-03')&&s.end.startsWith('2027-03')||s.start.startsWith('2028-04')&&s.end.startsWith('2028-04')));
 assert.equal(one.requestedDays,31);assert.equal(one.coverage,'selected-year');assert.deepEqual(one.years,[2027]);assert.ok(one.segments.every(s=>s.start.startsWith('2027')));assert.match(one.boundary,/只覆盖所选一年/);
});

test('全部范围的三种流月仍各自核对，某年闰月待核不被下一年已知结果覆盖',async()=>{
 const i=question('2023年3月和2024年1月'),opts={...fast,includeSourceMonths:true},all=await run(i,'all',c,0,opts),a=await run(i,2023,c,0,opts),b=await run(i,2024,c,0,opts);
 assert.equal(all.status,'partial');assert.equal(all.requestedDays,62);assert.equal(all.availableDays,62);assert.equal(all.sourceMonthKnownDays,a.sourceMonthKnownDays+b.sourceMonthKnownDays);assert.ok(all.sourceMonthKnownDays>0&&all.sourceMonthKnownDays<62);assert.ok(all.segments.some(s=>s.start.startsWith('2023')&&s.sourceMonth.values.find(v=>v.id==='zhang-reference').status==='held'));assert.ok(all.segments.some(s=>s.start.startsWith('2024')&&s.sourceMonth.values.every(v=>v.status==='ready')));
 assert.ok(all.segments.filter(s=>s.start==='2024-01-01').every(s=>!s.sourceMonthChanged&&!s.changedLayers.length));
});

test('跨年中途取消不返回已算半段，随后单年核对只使用新范围',async()=>{
 let cancel=false;const r=await run(question(),'all',c,0,{...fast,shouldCancel:()=>cancel,onProgress:p=>{if(p.done===5)cancel=true;}});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);
 const next=await run(question('2028年4月'),2028);assert.equal(next.requestedDays,30);assert.deepEqual(next.years,[2028]);assert.equal(next.segments[0].start,'2028-04-01');
});

test('多候选的全部跨年期限和三种流月用同一范围比较，不遗漏后一年的日期',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),before=JSON.stringify(packet),r=await buildZiweiQuestionPeriodComparison(packet,question(),'career','promotion','all',0,date,{...fast,includeSourceMonths:true});
 assert.equal(r.status,'ready');assert.deepEqual(r.years,[2027,2028]);assert.equal(r.coverage,'target-ranges');assert.equal(r.segments[0].start,'2027-12-28');assert.equal(r.segments.at(-1).end,'2028-01-08');assert.ok(r.segments.some(s=>s.hasDifferences));assert.ok(r.segments.every(s=>s.facets.length===7&&s.facets.every(f=>f.values.length===2)));assert.equal(JSON.stringify(packet),before);assert.equal(r.score,undefined);
});

test('学业只核当前阶段，整个期限选项不借另一阶段或事件的年份补齐',async()=>{
 const i=interpretZiweiQuestion({question:'2027年12月初试能通过，2028年1月能收到正式录取通知书吗？',criterion:'2027年12月初试通过，2028年1月实际收到正式录取通知书',referenceDate:'2026-12-04'}),ts=ziweiQuestionPeriodTargets(c,i,'study',date);assert.deepEqual(ts.find(t=>t.id==='exam:prelim').years,[2027]);assert.deepEqual(ts.find(t=>t.id==='exam:admission').years,[2028]);
 const r=await buildZiweiQuestionPeriodReading(c,i,'study','exam:prelim','all',0,date,fast);assert.deepEqual(r.years,[2027]);assert.equal(r.requestedDays,31);assert.ok(r.segments.every(s=>s.start.startsWith('2027-12')));
});

test('整个可计算范围仍按出生及排盘边界限制，裁切不冒充文字期限全部已核',async()=>{
 const r=await run(question('1989年12月31日至1990年6月16日'));assert.equal(r.rangeLimited,true);assert.equal(r.requestedDays,2);assert.deepEqual(r.years,[1990]);assert.equal(r.segments[0].start,'1990-06-15');assert.match(r.boundary,/不把边界外日期写成已核/);
 for(const y of ['ALL','2027',null,2026])await assert.rejects(run(question(),y),/公历年/);
});

test('全部范围内的晚子超界日继续待核，不把有日期段当作完整覆盖',async()=>{
 const a=buildProfessionalChart({...input,dayBoundary:'zi-start'}).candidates[0],r=await run(question('2099年12月30日至2099年12月31日'),'all',a,12);assert.equal(r.status,'partial');assert.equal(r.requestedDays,2);assert.equal(r.availableDays,1);assert.equal(r.segments.at(-1).status,'held');assert.match(r.segments.at(-1).reason,/2100/);
});
