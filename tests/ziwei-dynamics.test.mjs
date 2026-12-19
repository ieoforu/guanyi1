import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {astro} from 'iztro';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {buildZiweiMonthCalendar,analyzeZiweiLayers,compareZiweiCandidates} from '../src/ziweiDynamics.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const add=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
test('全年月段完整覆盖公历年，春节和闰二月中点独立保留',()=>{
 const c=candidate(),cal=buildZiweiMonthCalendar(c,2023);
 assert.equal(cal.segments[0].start,'2023-01-01');assert.equal(cal.segments.at(-1).end,'2023-12-31');
 for(let i=1;i<cal.segments.length;i++)assert.equal(cal.segments[i].start,add(cal.segments[i-1].end,1));
 const leap=cal.segments.filter(s=>s.lunarMonth===-2);
 assert.deepEqual(leap.map(s=>[s.start,s.end]),[['2023-03-22','2023-04-05'],['2023-04-06','2023-04-19']]);
 assert.equal(cal.segments.find(s=>s.start==='2023-01-22').lunarYear,2023);
});
test('节气与农历月位两套分界：月段内逐日计算不发生隐藏变化',()=>{
 const c=candidate({horoscopeDivide:'exact',ageDivide:'birthday'}),engine=astro.withOptions(c.options),cal=buildZiweiMonthCalendar(c,2024);
 const value=h=>JSON.stringify(['decadal','age','yearly','monthly'].map(k=>[h[k].index,h[k].heavenlyStem,h[k].earthlyBranch,h[k].nominalAge,h[k].mutagen]));
 let days=0;
 for(const s of cal.segments)for(let date=s.start;date<=s.end;date=add(date,1)){
  assert.equal(value(engine.horoscope(date,0).toJSON()),value(s.periods),date);days++;
 }
 assert.equal(days,366);assert.ok(cal.segments.length>13);
});
test('晚子时进日：春节前一天即切换年层；2099年末不偷偷推进2100',()=>{
 const c=candidate({dayBoundary:'zi-start'}),cal=buildZiweiMonthCalendar(c,2024,12);
 assert.ok(cal.segments.some(s=>s.start==='2024-02-09'&&s.lunarYear===2024));
 const engine=astro.withOptions(c.options);
 const key=h=>[h.monthly.index,h.yearly.heavenlyStem,h.monthly.heavenlyStem].join('|');
 for(const s of cal.segments)for(let d=s.start;d<=s.end;d=add(d,1))assert.equal(key(engine.horoscope(d,12).toJSON()),key(s.periods),d);
 assert.equal(buildZiweiMonthCalendar(c,2099,12).segments.at(-1).end,'2099-12-30');
 assert.throws(()=>professionalPeriods(c,'2099-12-31',12),/2100/);
});
test('出生年从查询时辰首个有效日期覆盖，倒置年份、非法时辰和超界年份拒绝',()=>{
 const c=candidate();assert.equal(buildZiweiMonthCalendar(c,1990).segments[0].start,'1990-06-16');
 assert.equal(buildZiweiMonthCalendar(c,1990,c.options.timeIndex).segments[0].start,'1990-06-15');
 assert.throws(()=>buildZiweiMonthCalendar(c,1989));assert.throws(()=>buildZiweiMonthCalendar(c,2100));assert.throws(()=>buildZiweiMonthCalendar(c,2024,13));
});
test('分层四化保留本命宫名与本层宫名，重复结构不换算概率',()=>{
 const c=candidate(),h=professionalPeriods(c,'2026-11-27'),analysis=analyzeZiweiLayers(c,'career',h,fixtureLayerQuery(h));
 assert.deepEqual(analysis.scopes.map(s=>s.key),['origin','decadal','yearly','monthly']);
 for(const l of analysis.scopes){assert.equal(l.rows.length,4);for(const r of l.rows){assert.ok(c.chart.palaces.some(p=>p.name===r.palace&&p.branch===r.branch));if(l.key!=='origin')assert.ok(r.layerPalace);}}
 for(const r of analysis.interactions){assert.equal(r.facts.length,2);assert.ok(r.facts.every(f=>f.natalRelevant||f.layerRelevant));}
 assert.ok(!JSON.stringify(analysis).includes('undefined'));
});
test('候选差异按实际宫位和化曜比较，不能只按命宫一致就合并',()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),result=compareZiweiCandidates(p,'career','2026-11-27');
 assert.equal(result.count,2);assert.equal(result.rows.length,4);
 assert.ok(result.rows.some(r=>!r.consistent));
 assert.ok(result.rows.every(r=>r.values.length===2));
 assert.deepEqual(compareZiweiCandidates(null,'career').rows,[]);
});

test('候选比较覆盖三方四正完整星曜与三个运限层，只有辅星状态改变也识别差异',()=>{
 const c=candidate(),other={...c,id:'comparison-copy',chart:{...c.chart,palaces:c.chart.palaces.map(p=>({...p,supportStars:p.supportStars.map(s=>({...s}))}))}};
 const packet={candidates:[c,other]};
 const initial=compareZiweiCandidates(packet,'career','2026-11-28');
 assert.ok(initial.rows.every(r=>r.consistent));
 assert.deepEqual(initial.rows[0].facets.map(f=>f.key),['natal','origin','decadal','yearly','monthly']);
 const anchor=other.chart.palaces.find(p=>p.name==='官禄');
 const relevant=[0,4,8,6].map(n=>other.chart.palaces.find(p=>p.branchIndex===(anchor.branchIndex+n)%12));
 const support=relevant.flatMap(p=>p.supportStars)[0];support.brightness='测试变化';
 const after=compareZiweiCandidates(packet,'career','2026-11-28');
 assert.equal(after.rows[0].consistent,false);assert.equal(after.rows[0].facets[0].status,'different');
 assert.equal(after.rows[0].facets[1].status,'same');
 assert.ok(after.rows[0].facets[2].values.every(v=>v.available));
 assert.ok(initial.rows[0].facets[2].values.every(v=>v.fact.surrounding.length===4));
});

test('相同运限报错与缺少日期均标资料不足，不形成一致结论；子时分歧单列规则原因',()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'});
 const r=compareZiweiCandidates(p,'career','2020-01-01');
 assert.ok(r.rows.every(row=>row.status==='held'&&!row.consistent));
 assert.ok(r.rows.every(row=>row.facets.slice(2).every(f=>f.status==='held')));
 assert.ok(r.causes.some(c=>c.kind==='rule-policy'&&/换日/.test(c.text)));
 assert.ok(compareZiweiCandidates(p,'career').rows.every(row=>row.status==='held'));
});

test('出生范围与夏令时回拨原因单列出生资料分歧，不归入流派规则',()=>{
 const p=buildProfessionalChart({...input,date:'1991-09-15',time:'01:30',recordBasis:'legal-clock',rangeEnd:'1991-09-15T02:30'});
 const r=compareZiweiCandidates(p,'career','2026-11-28');
 assert.ok(r.causes.some(c=>c.kind==='birth-data'&&/范围/.test(c.text)));
 assert.ok(r.causes.some(c=>c.kind==='birth-data'&&/偏移/.test(c.text)));
 assert.ok(!r.causes.some(c=>c.kind==='rule-policy'));
});
