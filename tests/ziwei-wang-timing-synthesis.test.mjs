import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangTiming} from '../src/ziweiWangTiming.js';
import {buildWangTimingSynthesis} from '../src/ziweiWangTimingSynthesis.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},query={date:'2026-11-29',timeIndex:0};
const c=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const id='source:wang:timing:monthly',row=r=>r.findings.find(f=>f.id===id);
const read=(a,h=professionalPeriods(a,query.date),q=query)=>buildWangTimingSynthesis(a,h,q);
const records=(a,b)=>[{id:'a',result:a},{id:'b',result:b}];

test('已核斗君例进入独立依据链，公式位置与软件原位分别可追溯',()=>{
 const a=c({date:Lunar.fromYmd(1984,5,1).getSolar().toYmd(),time:'05:30'}),q={date:'2020-01-25',timeIndex:0},h=professionalPeriods(a,q.date),before=JSON.stringify([a,h]),r=read(a,h,q),f=row(r);
 assert.equal(f.status,'ready');assert.equal(f.condition.doujun,'亥');assert.equal(f.condition.branch,'亥');assert.equal(f.condition.softwareBranch,'亥');assert.equal(f.condition.referenceLanding.branchIndex,11);assert.equal(f.refs.length,1);assert.equal(f.checks.length,4);assert.ok(f.referenceRoles[f.refs[0]].length);assert.match(f.qualification,/不决定事件月份/);assert.ok(f.source.pages.includes(85));assert.equal(JSON.stringify([a,h]),before);
});

test('十四主题的指定文献视图接入同一流月事实，不以主题或引用重复生成增强',()=>{
 const a=c(),h=professionalPeriods(a,query.date);
 for(const t of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,t.id,h,query),analyzeZiweiLayers(a,t.id,h,fixtureLayerQuery(h))),f=row(r);assert.equal(f.status,'ready');assert.equal(r.evidence.filter(e=>e.id==='wang:timing:monthly').length,1);assert.ok(r.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));assert.ok(f.refs.every(ref=>f.referenceRoles[ref]?.length));}
 assert.deepEqual(buildWangTimingSynthesis(a,h),{findings:[],evidence:[]});
});

test('缺失或无效软件位置保持待核，不把无结果当作位置存在差异',()=>{
 const a=c();
 for(const change of [h=>h.monthly.index=12,h=>h.monthly.index=-1,h=>h.monthly.name='流日']){const h=professionalPeriods(a,query.date);change(h);const r=reviewWangTiming(a,query.date,0,h),m=r.rows[0];assert.equal(m.status,'held');assert.equal(m.softwareBranch,null);assert.equal(m.agrees,null);assert.equal(row(read(a,h)).status,'held');assert.match(row(read(a,h)).text,/不能判断双方是否一致/);}
 const h=professionalPeriods(a,query.date);delete h.daily;const r=reviewWangTiming(a,query.date,0,h);assert.equal(r.rows.find(r=>r.key==='daily').agrees,null);assert.ok(r.flowRows.filter(r=>r.scope==='流日').every(r=>r.status==='held'&&r.agrees===null));
});

test('当前采用日、虚岁与年界不符分别暂停，不继续使用陈旧运限',()=>{
 const a=c();for(const change of [h=>h.solarDate='2026-11-28',h=>h.age.nominalAge++,h=>h.yearly.earthlyBranch='子',h=>h.yearly.index=0]){const h=professionalPeriods(a,query.date);change(h);const f=row(read(a,h));assert.equal(f.status,'held');assert.deepEqual(f.refs,[]);}
 const h=professionalPeriods(a,query.date);assert.equal(row(read(a,h,{date:'2026-02-30',timeIndex:0})).status,'held');assert.equal(row(read(a,h,{date:query.date,timeIndex:13})).status,'held');
});

test('晚子只推进一次，农历与立春年界在边界附近各自复核',()=>{
 for(const horoscopeDivide of ['normal','exact'])for(const dayBoundary of ['midnight','zi-start']){
  const a=c({horoscopeDivide,dayBoundary}),q={date:'2026-02-03',timeIndex:12},h=professionalPeriods(a,q.date,q.timeIndex),r=read(a,h,q);assert.equal(row(r).status,'ready');assert.equal(row(r).condition.effectiveDate,dayBoundary==='zi-start'?'2026-02-04':'2026-02-03');
 }
});

test('查询闰月前后半保留文献月公式，未核流日部分不伪装已核',()=>{
 const a=c();for(const [date,half] of [['2023-04-05','前半'],['2023-04-06','后半']]){const h=professionalPeriods(a,date),r=read(a,h,{date,timeIndex:0}),review=reviewWangTiming(a,date,0,h);assert.equal(row(r).status,'ready');assert.equal(row(r).condition.leapHalf,half);assert.equal(review.dayHeld,true);assert.equal(review.rows.length,1);}
 const leap=c({date:'2023-04-01'});assert.equal(row(read(leap)).status,'held');
});

test('实际出生时段候选在文献流月中显示差异，相同待核不计为一致',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),opts={yieldControl:()=>Promise.resolve()},r=await compareZiweiSynthesis(p,'career',query.date,0,opts),f=r.rows.find(r=>r.id===id);assert.equal(f.status,'different');assert.equal(f.methodId,'wang-reference');assert.ok(f.values.every(v=>v.checks.length===4));
 const leap=c({date:'2023-04-01'}),held=read(leap),comparison=compareSynthesizedReadings(records(held,held));assert.equal(comparison.find(r=>r.id===id).status,'held');
});

test('原位宫名也是比较事实，无关文字不造差异，陈旧软件位置保持待核',()=>{
 const a=c(),r=read(a),changed=structuredClone(r);row(changed).condition.referenceLanding.name='另一个宫';changed.evidence[0].fact.referenceLanding.name='另一个宫';assert.equal(compareSynthesizedReadings(records(r,changed)).find(r=>r.id===id).status,'different');
 const wording=structuredClone(r);row(wording).text='不同的展示文字';assert.equal(compareSynthesizedReadings(records(r,wording)).find(r=>r.id===id).status,'same');
 const h=professionalPeriods(a,query.date);h.monthly.index=(h.monthly.index+1)%12;const stale=read(a,h);assert.equal(row(stale).status,'held');assert.equal(row(stale).condition.softwareBranch,null);assert.match(row(stale).text,/不能判断双方是否一致/);
});

test('当前节气月与文献农历月的真实干支差异继续保留，不把不同规则误当陈旧结果',()=>{
 const a=c({horoscopeDivide:'exact'}),q={date:'2027-02-05',timeIndex:0},h=professionalPeriods(a,q.date),actual=read(a,h,q),review=reviewWangTiming(a,q.date,0,h);assert.equal(row(actual).status,'ready');assert.ok(review.flowRows.filter(r=>r.scope==='流月').every(r=>r.status==='ready'&&r.referenceGanzhi==='癸丑'&&r.softwareStem==='壬'&&r.agrees===false));
});
