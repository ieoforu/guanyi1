import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS,buildTopicReading} from '../src/ziweiProfessional.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';import {buildZiweiQuestionPeriodComparison} from '../src/ziweiQuestionPeriodComparison.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2028-06-15',timeIndex:0},make=extra=>buildProfessionalChart({...input,...extra}).candidates[0],scope=(a,k)=>a.scopes.find(s=>s.key===k);
const star=(c,name)=>c.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars]).find(s=>s.name===name),read=(c,topic='career',query=q)=>analyzeZiweiLayers(c,topic,professionalPeriods(c,query.date,query.timeIndex),query),damage=c=>{const s=star(c,'右弼');s.branchIndex=(s.branchIndex+1)%12;};
const question=()=>interpretZiweiQuestion({question:'2028年6月15日至2028年6月16日能正式晋升吗？',criterion:'2028年6月15日至2028年6月16日正式职级提高',referenceDate:'2026-12-03'}),fast={yieldControl:()=>Promise.resolve()};

test('五种配置下十四主题的七十份完整分层输出与改动前一致，含童限、补注表和晚子时',()=>{
 const fixtures=JSON.parse(readFileSync(new URL('./fixtures/ziwei-layer-analysis-1.162.json',import.meta.url),'utf8'));let count=0;
 for(const f of fixtures){const c=buildProfessionalChart(f.input).candidates[0],p=professionalPeriods(c,f.query?.date||q.date,f.query?.timeIndex||0);for(const [topic,expected] of Object.entries(f.topics)){const a=analyzeZiweiLayers(c,topic,p,f.query);assert.equal(createHash('sha256').update(JSON.stringify(a)).digest('hex'),expected,f.name+' '+topic);count++;}}assert.equal(count,70);
});
test('承化星的地支、索引或宫名标记不符均暂缓相关年层，其他完整层仍保留',()=>{
 for(const edit of [s=>s.branchIndex=(s.branchIndex+1)%12,s=>s.branch='子',s=>s.palace='未知宫']){
  const c=make();edit(star(c,'右弼'));const a=read(c),year=scope(a,'yearly');assert.equal(year.status,'held');assert.deepEqual(year.rows,[]);assert.match(year.reason,/右弼.*原位不对应/);assert.equal(scope(a,'origin').status,'ready');assert.equal(scope(a,'decadal').status,'ready');
 }
});
test('生年承化原位自身标记不符时暂缓本命，仍不抹掉不使用该承星的流年事实',()=>{
 const c=make();star(c,'太阳').palace='未知宫';const a=read(c);assert.equal(scope(a,'origin').status,'held');assert.match(scope(a,'origin').reason,/太阳.*原位不对应/);assert.equal(scope(a,'yearly').status,'ready');assert.equal(scope(a,'yearly').rows.length,4);assert.ok(a.interactions.every(r=>r.facts.every(f=>f.layerKey!=='origin')));
});
test('先核全部四个承化原位，再筛主题：坏承星不在所问宫位内也不能变成未见',()=>{
 const c=make(),p=professionalPeriods(c,q.date),valid=read(c),right=scope(valid,'yearly').rows.find(r=>r.star==='右弼'),topic=PROFESSIONAL_TOPICS.find(t=>!t.palaces.includes(right.palace)&&!t.palaces.includes(right.layerPalace));assert.ok(topic);assert.ok(!scope(analyzeZiweiLayers(c,topic.id,p,q),'yearly').focus.some(r=>r.star==='右弼'));
 damage(c);const year=scope(analyzeZiweiLayers(c,topic.id,p,q),'yearly');assert.equal(year.status,'held');assert.deepEqual(year.focus,[]);assert.match(year.summary,/原位不对应/);assert.ok(!year.summary.includes('未直接落入'));
});
test('真实完整但主题内无直接四化的层继续可读，不能把正常空筛选误标为待核',()=>{
 const c=make(),p=professionalPeriods(c,q.date);let empty=null;for(const topic of PROFESSIONAL_TOPICS){empty=analyzeZiweiLayers(c,topic.id,p,q).scopes.find(s=>s.status==='ready'&&!s.focus.length);if(empty)break;}assert.ok(empty);assert.equal(empty.rows.length,4);assert.match(empty.summary,/未直接落入/);
});
test('重复承星、缺少规范原位但原始清单仍有该星时，不选第一处或从旁表修补',()=>{
 for(const mode of ['duplicate','missing']){
  const c=make(),p=c.chart.palaces.find(p=>p.supportStars.some(s=>s.name==='右弼')),s=p.supportStars.find(s=>s.name==='右弼');if(mode==='duplicate')p.supportStars.push({...s});else p.supportStars=p.supportStars.filter(s=>s.name!=='右弼');
  assert.ok(c.chart.supportStars.some(s=>s.name==='右弼'));const year=scope(read(c),'yearly');assert.equal(year.status,'held');assert.deepEqual(year.rows,[]);assert.match(year.reason,/原位缺失或重复/);
 }
});
test('损坏的十二宫框架保留待核，真实童限的未进入状态仍独立成立',()=>{
 for(const edit of [c=>{const [a,b]=c.chart.palaces;[a.branchIndex,b.branchIndex]=[b.branchIndex,a.branchIndex];},c=>{c.chart.palaces[0]=null;}]){const c=make();edit(c);const a=read(c);assert.ok(a.scopes.every(s=>s.status==='held'));assert.ok(a.scopes.every(s=>s.rows.length===0));}
 const c=make({date:'2024-06-15'});star(c,'太阳').palace='未知宫';const a=read(c,'career',{date:'2024-07-01',timeIndex:0});assert.equal(scope(a,'origin').status,'held');assert.equal(scope(a,'decadal').status,'not-started');assert.deepEqual(scope(a,'decadal').rows,[]);
});
test('已复现的两日期限现在部分待核，候选比较保留另一候选与完整层的已知数据',async()=>{
 const clean=make(),broken=make();clean.id='clean';broken.id='broken';damage(broken);const i=question(),r=await buildZiweiQuestionPeriodReading(broken,i,'career','promotion',2028,0,q.date,fast);assert.equal(r.status,'partial');assert.equal(r.availableDays,0);assert.equal(r.requestedDays,2);assert.ok(r.segments.every(s=>scope(s,'yearly').status==='held'));assert.ok(r.segments.every(s=>scope(s,'origin').status==='ready'));
 const comparison=await buildZiweiQuestionPeriodComparison({candidates:[clean,broken]},i,'career','promotion',2028,0,q.date,fast);assert.ok(comparison.segments.length);for(const s of comparison.segments){const year=s.facets.find(f=>f.key==='yearly');assert.equal(year.status,'held');assert.deepEqual(year.values.map(v=>v.status),['ready','held']);assert.equal(s.facets.find(f=>f.key==='origin').status,'same');}
});
test('综合主题不再为坏年层附上四化事实，其他完整层仍可展开',()=>{
 const c=make();damage(c);const p=professionalPeriods(c,q.date),a=analyzeZiweiLayers(c,'career',p,q),s=synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),a);assert.equal(s.findings.find(f=>f.id==='layer:yearly').status,'held');assert.ok(!s.evidence.some(e=>e.id.startsWith('four:yearly:')));assert.ok(s.evidence.some(e=>e.id.startsWith('four:origin:')));
});
