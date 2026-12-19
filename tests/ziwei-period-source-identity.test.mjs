import test from 'node:test';
import assert from 'node:assert/strict';
import {ziweiPeriodSourceMonthKey} from '../src/ziweiPeriodSourceMonthIdentity.js';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {compareZiweiQuestionPeriodRecords} from '../src/ziweiQuestionPeriodComparison.js';
import {buildFeixingLayerComparisonReading,compareFeixingLayerReadings} from '../src/ziweiFeixingLayerComparison.js';
const base={date:'1990-06-15',time:'08:59',rangeEnd:'1990-06-15T09:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},packet=buildProfessionalChart(base),date='2027-03-01',query={date,timeIndex:0},topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career');
const question=interpretZiweiQuestion({question:'2027年3月1日能正式晋升吗？',criterion:'2027年3月1日正式职级提高',referenceDate:'2026-12-04'});
const reading=c=>buildZiweiQuestionPeriodReading(c,question,'career','promotion',2027,0,date,{includeSourceMonths:true,yieldControl:()=>Promise.resolve()});
const a=await reading(packet.candidates[0]),b=await reading(packet.candidates[1]);
const month=r=>r.segments[0].sourceMonth,source=r=>month(r).values.find(v=>v.id==='wang-reference').source;
const compare=(a,b)=>compareZiweiQuestionPeriodRecords([{id:'a',label:'甲',result:a},{id:'b',label:'乙',result:b}]).segments[0].facets.find(f=>f.key==='source-month:wang-reference');

test('流月段身份包含文件指纹及显式版本，位置不变也不跨不同文献版本合段',()=>{
 const r=structuredClone(month(a)),s=structuredClone(r),before=JSON.stringify(r);s.values.find(v=>v.id==='wang-reference').source.sha256='b'.repeat(64);assert.notEqual(ziweiPeriodSourceMonthKey(r),ziweiPeriodSourceMonthKey(s));s.values.find(v=>v.id==='wang-reference').source={...r.values.find(v=>v.id==='wang-reference').source,version:'second'};assert.notEqual(ziweiPeriodSourceMonthKey(r),ziweiPeriodSourceMonthKey(s));assert.equal(JSON.stringify(r),before);
});
test('相同文件的引用顺序、哈希大小写与章节页码不虚造版本分段，已知与未知身份仍分开',()=>{
 const r=structuredClone(month(a)),s=structuredClone(r),w=s.values.find(v=>v.id==='wang-reference');w.source.sha256=w.source.sha256.toUpperCase();w.source.pages=[125];w.source.title='同文件另一章节';s.values.reverse();assert.equal(ziweiPeriodSourceMonthKey(r),ziweiPeriodSourceMonthKey(s));delete w.source.sha256;assert.notEqual(ziweiPeriodSourceMonthKey(r),ziweiPeriodSourceMonthKey(s));
});
test('同来源跨候选月段比较识别同链接不同文件，不再以相同位置误报一致',()=>{
 const changed=structuredClone(a);source(changed).sha256='b'.repeat(64);const r=compare(a,changed);assert.equal(r.status,'different');assert.equal(r.hasDifferences,true);assert.equal(r.sourceDifferences.length,1);assert.equal(r.values[0].positionSignature,r.values[1].positionSignature);
});
test('缺少或无效文献身份保持待核，不将缺失编造成文件冲突，实际位置差异另保留',()=>{
 for(const sha of [undefined,'broken']){const changed=structuredClone(a);source(changed).sha256=sha;const r=compare(a,changed);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.ok(r.values[1].sourceChecks.length);}
 const changed=structuredClone(b);delete source(changed).sha256;const r=compare(a,changed);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.ok(r.values[1].positionSignature);assert.equal(r.sourceDifferences.length,0);
});
test('月份显式版本差异和信息缺失分开；同文件不同章节仍是同一来源范围',()=>{
 let changed=structuredClone(a);source(changed).pages=[125];source(changed).title='章节不同';assert.equal(compare(a,changed).status,'same');const old=structuredClone(a);source(old).version='1';source(changed).version='2';assert.equal(compare(old,changed).status,'different');delete source(changed).version;assert.equal(compare(old,changed).status,'held');assert.equal(compare(old,changed).hasDifferences,false);
});
const layer=()=>({candidateId:'a',result:buildFeixingLayerComparisonReading(packet.candidates[0],topic,professionalPeriods(packet.candidates[0],date),query)});
function pin(record,url,sha){for(const f of record.result.findings)if(f.source?.url===url)f.source={...f.source,sha256:sha};for(const e of record.result.evidence)if(e.source?.url===url)e.source={...e.source,sha256:sha};}
test('大限及跨层比较也区分相同URL的文件身份，保留原引用角色及URL字段',()=>{
 const left=layer(),right=structuredClone(left);right.candidateId='b';const f=left.result.findings.find(f=>f.id.endsWith('decadal-frame')),url=left.result.evidence.find(e=>e.id===f.refs[0]).source.url;pin(left,url,'a'.repeat(64));pin(right,url,'b'.repeat(64));const row=compareFeixingLayerReadings([left,right]).facets.find(f=>f.key==='decadal-frame');assert.equal(row.status,'different');assert.ok(row.values.every(v=>v.fact.evidence.every(e=>e.source.startsWith('https://')&&e.roles.length&&e.sourceIdentity.url)));
});
test('大限版本缺项及坏标识不算一致，两个未登记版本的普通网页维持原已列比较范围',()=>{
 const left=layer(),right=structuredClone(left);right.candidateId='b';assert.equal(compareFeixingLayerReadings([left,right]).status,'same');const f=left.result.findings.find(f=>f.id.endsWith('decadal-frame')),url=left.result.evidence.find(e=>e.id===f.refs[0]).source.url;pin(left,url,'a'.repeat(64));const row=compareFeixingLayerReadings([left,right]).facets.find(f=>f.key==='decadal-frame');assert.equal(row.status,'held');assert.equal(row.hasDifferences,false);assert.ok(row.values[1].checks.some(c=>c.id.startsWith('source-version:')));
});
