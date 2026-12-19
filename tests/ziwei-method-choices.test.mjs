import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {reviewZiweiMethodChoices} from '../src/ziweiMethodChoices.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2028-06-15',timeIndex:0};
const chart=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const report=(c=chart(),query=q)=>{const h=professionalPeriods(c,query.date,query.timeIndex);return buildTopicReading(c,'career',h,query);};
const read=(r,date=q.date)=>reviewZiweiMethodChoices(r.transformationScopeReview,r.flowMethodReview,date);
test('损坏的对照形状及天干保持待核，不补造来源或抛出半成品',()=>{
 for(const t of [null,{layers:'坏清单'},{layers:[null,{key:'yearly',rows:[null]}]}]){const m=reviewZiweiMethodChoices(t,null,q.date);assert.equal(m.status,'partial');assert.equal(m.differences.length,0);assert.ok(m.rows.every(r=>r.status==='held'));assert.ok(!JSON.stringify(m).includes('undefined'));}
 const r=report();r.transformationScopeReview.layers.find(l=>l.key==='yearly').rows.find(r=>r.kind==='科').values='坏表项';assert.equal(read(r).rows.find(r=>r.id==='yearly:科').status,'held');
});
test('本命庚干与流年戊干差异分别进入采用记录，不改写三张表',()=>{
 const r=report(),before=JSON.stringify(r),m=read(r);assert.equal(m.status,'different');assert.equal(m.activeTable,'iztro 通行表');assert.equal(m.crossMethodStatus,'held');
 assert.deepEqual(m.differences.find(d=>d.id==='origin:科').values.map(v=>v.star),['太阴','天府','太阴']);assert.deepEqual(m.differences.find(d=>d.id==='yearly:科').values.map(v=>v.star),['右弼','太阳','右弼']);assert.equal(m.rows.find(d=>d.id==='decadal:科').status,'same');assert.equal(JSON.stringify(r),before);assert.match(m.decision,/不在同一层拼接/);
});
test('不同承化星即使同在官禄仍为差异，不按落宫相同择表',()=>{
 const m=read(report(chart({date:'1988-06-02',time:'04:30'}))),d=m.differences.find(d=>d.id==='origin:科');assert.deepEqual(d.values.map(v=>v.star),['右弼','太阳','右弼']);assert.ok(d.values.every(v=>v.position.palace==='官禄'));assert.equal(d.status,'different');
});
test('补注配置只切换当前采用表，不把网页表偷偷改为相同表',()=>{
 const m=read(report(chart({transformationTable:'transcription'})));assert.equal(m.activeTable,'王氏补注采用表');assert.deepEqual(m.differences.find(d=>d.id==='yearly:科').values.map(v=>v.star),['太阳','太阳','右弼']);assert.match(m.adopted,/没有替任何参考资料建立完整运限盘/);
});
test('旧日期仅暂停时间层，原位查表保留，旧时间公式不充当当前取舍',()=>{
 const m=read(report(),'2029-06-15');assert.ok(m.rows.filter(r=>['decadal','yearly','monthly'].includes(r.key)).every(r=>r.status==='held'));assert.equal(m.rows.find(r=>r.id==='origin:科').status,'different');assert.match(m.timeNote,/不对应/);
});
test('缺来源与重复表项不能算三表一致，已知差异仍保留',()=>{
 const r=report(),l=r.transformationScopeReview.layers.find(l=>l.key==='yearly'),row=l.rows.find(r=>r.kind==='科');row.values=row.values.filter(v=>v.id!=='active');let m=read(r),d=m.rows.find(d=>d.id==='yearly:科');assert.equal(d.status,'partial');assert.equal(d.hasDifferences,true);assert.equal(m.status,'partial');
 row.values.push({...row.values[0]});m=read(r);d=m.rows.find(d=>d.id==='yearly:科');assert.equal(d.status,'partial');assert.equal(d.values.find(v=>v.id==='wang-annotation').status,'held');assert.ok(d.values.find(v=>v.id==='zhang-reference').position);
});
test('童限独立说明，不为大限补四化表项',()=>{
 const query={date:'1991-07-01',timeIndex:0},m=read(report(chart(),query),query.date);assert.equal(m.notStarted.length,1);assert.equal(m.notStarted[0].key,'decadal');assert.ok(!m.rows.some(r=>r.key==='decadal'));
});
test('表项全部相同仅为本次未见差异，时间公式仍独立核定',()=>{
 const r=report();for(const l of r.transformationScopeReview.layers)for(const row of l.rows)for(const v of row.values){v.star=row.values[0].star;v.position={...row.values[0].position};}const m=read(r);assert.equal(m.status,'no-known-difference');assert.match(m.summary,/不证明完整体系一致/);assert.equal(m.crossMethodStatus,'held');assert.match(m.timeNote,/流日、流时/);
 r.flowMethodReview.query.timeIndex=12;assert.match(read(r).timeNote,/时辰不足、不对应/);
});
test('真实事件链携带采用与冲突，有限原位阅读保留，事件结论不升级',()=>{
 const c=chart(),h=professionalPeriods(c,q.date),s=synthesizeZiweiTopic(buildTopicReading(c,'career',h,q),analyzeZiweiLayers(c,'career',h,q)),before=JSON.stringify(s),interpretation=interpretZiweiQuestion({question:'2028年能正式晋升吗？',criterion:'2028年正式职级提高',referenceDate:'2026-12-03'}),r=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date:q.date}),a=r.events[0].argument;
 assert.equal(a.methodChoices.status,'different');assert.ok(a.methodChoices.differences.length);assert.ok(a.steps.some(s=>s.entries.some(e=>e.status==='limited'&&e.facts.length)));assert.equal(a.outcomeStatus,'unresolved');assert.equal(a.methodChoices.crossMethodStatus,'held');assert.equal(JSON.stringify(s),before);assert.equal(a.score,undefined);assert.equal(a.archive,undefined);
});
