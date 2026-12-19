import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {reviewZiweiTransformationScopes} from '../src/ziweiTransformationScopes.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2028-06-15',query={date,timeIndex:0};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const read=(c=candidate(),h=professionalPeriods(c,date),q=query)=>reviewZiweiTransformationScopes(c,h,q,c.chart.palaces.find(p=>p.name==='官禄').branchIndex);
const layer=(r,key)=>r.layers.find(l=>l.key===key),row=(r,key,kind='科')=>layer(r,key).rows.find(r=>r.kind===kind),value=(r,key,id,kind='科')=>row(r,key,kind).values.find(v=>v.id===id);

test('本命、主题宫干与五层运限按各自实际天干查三表，不把生年差异代给其他层',()=>{
 const c=candidate(),h=professionalPeriods(c,date),before=JSON.stringify([c,h]),r=read(c,h);assert.equal(r.status,'different');assert.deepEqual(r.layers.map(l=>l.key),['origin','palace','decadal','yearly','monthly','daily','hourly']);assert.equal(layer(r,'origin').stem,'庚');assert.equal(value(r,'origin','active').star,'太阴');assert.equal(value(r,'origin','wang-annotation').star,'天府');assert.equal(value(r,'origin','zhang-reference').star,'太阴');assert.equal(layer(r,'decadal').stem,'己');assert.equal(layer(r,'decadal').status,'same');assert.equal(layer(r,'yearly').stem,'戊');assert.equal(value(r,'yearly','active').star,'右弼');assert.equal(value(r,'yearly','wang-annotation').star,'太阳');assert.equal(JSON.stringify([c,h]),before);assert.equal(r.eventMergeStatus,'held');assert.match(r.boundary,/同一天干/);
});

test('切换补注表后当前盘与软件运限仍统一，网页参考表独立保留',()=>{
 const c=candidate({transformationTable:'transcription'}),r=read(c);assert.equal(r.activeTable,'王氏补注采用表');assert.equal(value(r,'origin','active').star,'天府');assert.equal(value(r,'yearly','active').star,'太阳');assert.equal(value(r,'yearly','zhang-reference').star,'右弼');assert.match(value(r,'origin','active').source.title,/当前配置/);assert.ok(!value(r,'origin','active').source.title.includes('默认'));
});

test('真实盘中太阳与右弼同宫仍是不同承化星，不按落宫相同抹去表差异',()=>{
 const c=candidate({date:'1988-06-02',time:'04:30'}),r=read(c),a=value(r,'origin','active'),w=value(r,'origin','wang-annotation');assert.equal(a.star,'右弼');assert.equal(w.star,'太阳');assert.equal(a.position.branch,w.position.branch);assert.equal(a.position.branch,'未');assert.equal(row(r,'origin').hasDifferences,true);assert.equal(layer(r,'origin').status,'different');
});

test('参考承化星缺失或重复只暂停该表该项，不从其他清单或同宫星补齐',()=>{
 for(const mode of ['missing','duplicate']){const c=candidate(),h=professionalPeriods(c,date),p=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='天府'));if(mode==='missing')p.majorStars=p.majorStars.filter(s=>s.name!=='天府');else p.majorStars.push({...p.majorStars.find(s=>s.name==='天府')});const r=read(c,h);assert.equal(value(r,'origin','wang-annotation').status,'held');assert.equal(value(r,'origin','active').status,'ready');assert.equal(value(r,'origin','zhang-reference').status,'ready');assert.equal(layer(r,'origin').status,'partial');assert.match(value(r,'origin','wang-annotation').reason,/缺失或重复/);}
});

test('当前本命标记或运限承星不符合所选表时不装成默认表，参考查表仍保留已知原位',()=>{
 const c=candidate(),h=professionalPeriods(c,date);c.chart.palaces.flatMap(p=>[...p.majorStars,...p.supportStars]).find(s=>s.mutagen==='科').mutagen=null;h.yearly.mutagen[2]='天府';const r=read(c,h);assert.equal(value(r,'origin','active').status,'held');assert.equal(value(r,'origin','wang-annotation').status,'ready');assert.equal(value(r,'yearly','active').status,'held');assert.equal(value(r,'yearly','wang-annotation').status,'ready');assert.equal(value(r,'palace','active').status,'ready');
});

test('同日另一候选的大限不沿用，其他真实相同的层次与本命查表各自保留',()=>{
 const c=candidate(),other=candidate({time:'10:00'}),h=professionalPeriods(other,date),r=read(c,h);assert.equal(layer(r,'decadal').status,'held');assert.match(layer(r,'decadal').reason,/当前候选/);assert.equal(layer(r,'origin').status,'different');assert.equal(layer(r,'yearly').stem,'戊');assert.ok(layer(r,'yearly').rows.length);
});

test('陈旧查询、无效日期或坏月层不补猜天干，已知本命和其他层继续保留',()=>{
 const c=candidate();for(const q of [{date:'2026-02-30',timeIndex:0},{date:'2029-06-15',timeIndex:0},{}]){const r=read(c,professionalPeriods(c,date),q);assert.ok(r.layers.filter(l=>['decadal','yearly','monthly','daily','hourly'].includes(l.key)).every(l=>l.status==='held'));assert.equal(layer(r,'origin').status,'different');}
 const h=professionalPeriods(c,date);h.monthly.palaceNames='坏月层';const r=read(c,h);assert.equal(layer(r,'monthly').status,'held');assert.equal(layer(r,'yearly').status,'different');assert.equal(layer(r,'decadal').status,'same');
});

test('童限不填成大限，错误童限标签保持待核而不是尚未进入',()=>{
 const c=candidate({date:'2024-02-10'}),q={date:'2026-12-02',timeIndex:0},h=professionalPeriods(c,q.date),r=read(c,h,q);assert.equal(layer(r,'decadal').status,'not-started');assert.deepEqual(layer(r,'decadal').rows,[]);h.decadal.name='大限';assert.equal(layer(read(c,h,q),'decadal').status,'held');
});

test('无当前查询不从旧运限借填；本命框架损坏时不对错误原位作比较',()=>{
 const c=candidate(),h=professionalPeriods(c,date),r=reviewZiweiTransformationScopes(c,h,undefined);assert.ok(r.layers.filter(l=>l.key!=='origin').every(l=>l.status==='held'));assert.equal(layer(r,'origin').status,'different');
 for(const mutate of [c=>c.chart.palaces[0].index=12,c=>c.chart.palaces[0].name='错宫',c=>c.chart.palaces[0].supportStars.push(null)]){const a=candidate();mutate(a);assert.equal(read(a,h).status,'held');}
});

test('主题综合接入对照元数据，不把查表结果新增为作者事件规则、分数或存档',()=>{
 const c=candidate(),h=professionalPeriods(c,date),report=buildTopicReading(c,'study',h,query),r=synthesizeZiweiTopic(report,analyzeZiweiLayers(c,'study',h,fixtureLayerQuery(h)));assert.equal(r.transformationScopeReview.status,'different');assert.equal(r.transformationScopeReview.eventMergeStatus,'held');assert.ok(!r.findings.some(f=>f.id.startsWith('transformation-scope')));assert.equal(r.score,undefined);assert.equal(r.archive,undefined);assert.match(r.transformationScopeReview.decision,/同一张已选表/);
});
