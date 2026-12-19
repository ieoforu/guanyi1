import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {buildZiweiQuestionPeriodReading,ziweiQuestionPeriodTargets} from '../src/ziweiQuestionPeriodReading.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=buildProfessionalChart(input).candidates[0],date='2027-06-15',fast={yieldControl:()=>Promise.resolve()};
const question=(q='2027年3月能正式晋升吗？',criterion='2027年3月正式职级提高')=>interpretZiweiQuestion({question:q,criterion,referenceDate:'2026-12-03'});
const run=(i=question(),a=c,year=2027,hour=0,options=fast)=>buildZiweiQuestionPeriodReading(a,i,'career','promotion',year,hour,date,options);
const shape=a=>a.scopes.map(s=>[s.key,s.status,s.ganzhi,s.landing,s.rows.map(r=>[r.star,r.kind,r.palace,r.layerPalace])]);
test('完整闰年逐日覆盖366日，月段首末与独立计算对应，输入不被改写',async()=>{
 const i=question('2024年能正式晋升吗？','2024年正式职级提高'),before=JSON.stringify([c,i]),r=await run(i,c,2024);assert.equal(r.status,'ready');assert.equal(r.requestedDays,366);assert.equal(r.availableDays,366);assert.equal(r.segments[0].start,'2024-01-01');assert.equal(r.segments.at(-1).end,'2024-12-31');assert.ok(r.segments.length>12);
 let total=0;for(const [n,s]of r.segments.entries()){total+=s.days;if(n)assert.equal(Date.parse(s.start)-Date.parse(r.segments[n-1].end),86400000);const actual=analyzeZiweiLayers(c,'career',professionalPeriods(c,s.end),{date:s.end,timeIndex:0});assert.deepEqual(shape({scopes:s.scopes}),shape(actual));}assert.equal(total,366);assert.equal(JSON.stringify([c,i]),before);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);assert.equal(r.probability,undefined);
});
test('仅覆盖本题月份，月界变化不冒充事件窗口，逐日进度可核对',async()=>{
 const progress=[],r=await run(question(),c,2027,0,{...fast,onProgress:p=>progress.push(p)});assert.equal(r.requestedDays,31);assert.equal(r.segments[0].start,'2027-03-01');assert.equal(r.segments.at(-1).end,'2027-03-31');assert.deepEqual(progress.at(-1),{done:31,total:31});assert.ok(r.segments.slice(1).some(s=>s.changedLayers.includes('monthly')));assert.match(r.boundary,/不作为事件结果、强弱或发生窗口/);assert.equal(r.scope,'software-natal-decade-year-month');
});
test('开放起点、标准冲突与错主题均不开启完整期限核对',async()=>{
 for(const i of [question('截至2027年3月能正式晋升吗？','截至2027年3月正式职级提高'),question('2027年3月能正式晋升吗？','2027年3月基本工资提高')]){assert.ok(ziweiQuestionPeriodTargets(c,i,'career',date).every(t=>t.status==='held'));await assert.rejects(run(i));}
 assert.deepEqual(ziweiQuestionPeriodTargets(c,question(),'study',date),[]);await assert.rejects(run(question(),c,2026));await assert.rejects(run(question(),c,2027,13));
});
test('复合问题和学业不同阶段各自保留期限，不借总并集补齐',()=>{
 const multi=question('2027年3月能晋升，2027年6月能确认恋爱关系吗？','2027年3月正式职级提高，2027年6月双方确认恋爱关系'),career=ziweiQuestionPeriodTargets(c,multi,'career',date),romance=ziweiQuestionPeriodTargets(c,multi,'romance',date);assert.equal(career[0].ranges[0].from,'2027-03-01');assert.equal(romance[0].ranges[0].from,'2027-06-01');
 const i=question('2027年3月初试能通过，2027年6月能收到正式录取通知书吗？','2027年3月初试通过，2027年6月实际收到正式录取通知书'),targets=ziweiQuestionPeriodTargets(c,i,'study',date);assert.equal(targets.find(t=>t.id==='exam:prelim').ranges[0].from,'2027-03-01');assert.equal(targets.find(t=>t.id==='exam:admission').ranges[0].from,'2027-06-01');assert.ok(targets.every(t=>t.status==='ready'));
});
test('晚子跨春节先按所选换日推进，年层变化在正确钟表日期分段',async()=>{
 const a=buildProfessionalChart({...input,dayBoundary:'zi-start'}).candidates[0],i=question('2024年2月8日至2024年2月11日能正式晋升吗？','2024年2月8日至2024年2月11日正式职级提高'),r=await run(i,a,2024,12),s=r.segments.find(s=>s.start==='2024-02-09');assert.equal(r.requestedDays,4);assert.ok(s);assert.ok(s.changedLayers.includes('yearly'));assert.ok(s.scopes.find(s=>s.key==='yearly').ganzhi.startsWith('甲'));assert.equal(s.scopes.find(s=>s.key==='yearly').effectiveDate,'2024-02-10');
});
test('2099年末晚子超界日保持待核，不算完整覆盖或补到2100',async()=>{
 const a=buildProfessionalChart({...input,dayBoundary:'zi-start'}).candidates[0],i=question('2099年12月30日至2099年12月31日能正式晋升吗？','2099年12月30日至2099年12月31日正式职级提高'),r=await run(i,a,2099,12);assert.equal(r.status,'partial');assert.equal(r.requestedDays,2);assert.equal(r.availableDays,1);assert.equal(r.segments.at(-1).status,'held');assert.match(r.segments.at(-1).reason,/2100/);
});
test('取消核对不返回已算半段，重新运行只用当前输入',async()=>{
 let cancel=false;const r=await run(question(),c,2027,0,{yieldControl:()=>Promise.resolve(),onProgress:p=>{if(p.done===7)cancel=true;},shouldCancel:()=>cancel});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);const next=await run(question('2027年4月能正式晋升吗？','2027年4月正式职级提高'));assert.equal(next.requestedDays,30);assert.equal(next.segments[0].start,'2027-04-01');
});
