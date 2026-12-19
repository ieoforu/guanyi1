import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {groupZiweiArgumentSensitivity} from '../src/ziweiArgumentSensitivity.js';

const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15';
const data=['software','transcription'].map(transformationTable=>{
 const c=buildProfessionalChart({...input,transformationTable}).candidates[0],h=professionalPeriods(c,date);
 return {report:buildTopicReading(c,'health',h,{date,timeIndex:0}),layers:analyzeZiweiLayers(c,'health',h,{date,timeIndex:0})};
});
function record(i,{missing=true,id=String(i)}={}){
 const {report,layers}=structuredClone(data[i]);
 if(missing)report.sourceReview.evidence=report.sourceReview.evidence.filter(e=>e.id!=='wang:star:1:大耗');
 return {id,label:'候选'+id,result:synthesizeZiweiTopic(report,layers)};
}
const anchor=records=>compareSynthesizedReadings(records).find(r=>r.id==='anchor');

test('真实两张四化表的空宫阅读均待核时，仍保留太阴有科与无科的已核差异',()=>{
 const records=[record(0),record(1)],before=JSON.stringify(records),r=anchor(records);
 assert.equal(r.status,'held');assert.ok(r.values.every(v=>!v.available));assert.equal(r.hasDifferences,true);
 const d=r.knownDifferences.find(d=>d.left.fact.name==='太阴');assert.ok(d);assert.equal(d.left.fact.scope,'natal-source-review');assert.equal(d.left.fact.mutagen,'科');assert.equal(d.right.fact.mutagen,'');
 assert.equal(d.left.evidenceId,'wang:star:1:太阴');assert.equal(d.right.evidenceId,'wang:star:1:太阴');assert.ok(r.values.every(v=>v.knownDifferenceIds.includes('wang:star:1:太阴')));
 assert.equal(JSON.stringify(records),before);assert.equal(r.score,undefined);
});

test('完整阅读与部分阅读并列时只核共同事实，不解除缺大耗引用的待核',()=>{
 const r=anchor([record(0,{missing:false}),record(1)]);assert.equal(r.status,'held');assert.equal(r.values.filter(v=>v.available).length,1);assert.equal(r.hasDifferences,true);
 assert.ok(r.knownDifferences.some(d=>d.left.fact.name==='太阴'));assert.ok(!r.knownDifferences.some(d=>[d.left,d.right].some(e=>e.fact.name==='大耗')));
 assert.ok(r.values[1].evidence.length);assert.equal(r.values[1].state,'held');
});

test('相同部分阅读和仅缺引用的阅读不制造差异，文字变化也不算依据变化',()=>{
 const a=record(0),b=record(0,{id:'b'});b.result.findings.find(f=>f.id==='anchor').text='另一段待核说明';
 let r=anchor([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.deepEqual(r.knownDifferences,[]);
 r=anchor([record(0,{missing:false}),a]);assert.equal(r.hasDifferences,false);assert.deepEqual(r.knownDifferences,[]);
});

test('原始事实按同一星曜对应，地支身份与本条角色分别保留，不按所在宫位误配另一星',()=>{
 const a=record(0),b=record(0,{id:'b'}),e=b.result.evidence.find(e=>e.id==='wang:star:1:太阴'),f=b.result.findings.find(f=>f.id==='anchor');
 // A counterpart may move across birth candidates; its physical identity stays native.
 const old=e.id;e.id='wang:star:3:太阴';e.fact={...e.fact,branchIndex:3,palace:'田宅',ganzhi:'己卯'};e.text='太阴原位田宅（己卯）';f.refs=f.refs.map(id=>id===old?e.id:id);f.referenceRoles[e.id]=f.referenceRoles[old];delete f.referenceRoles[old];
 const r=anchor([a,b]),d=r.knownDifferences.find(d=>d.left.fact.name==='太阴');assert.ok(d);assert.equal(d.left.evidenceId,old);assert.equal(d.right.evidenceId,e.id);assert.equal(d.right.fact.branchIndex,3);assert.equal(d.left.fact.branchIndex,1);assert.equal(d.left.fact.name,d.right.fact.name);
});

test('重复对应、未知原位或明确待核事实不任选一个当成已核差异',()=>{
 for(const change of [
  (b,e,f)=>{const alias=structuredClone(e);alias.id='wang:star:3:太阴';alias.fact={...alias.fact,branchIndex:3,palace:'田宅',ganzhi:'己卯'};b.result.evidence.push(alias);f.refs.push(alias.id);f.referenceRoles[alias.id]=[...f.referenceRoles[e.id]];},
  (_b,e)=>{e.fact.branchIndex=null;},(_b,e)=>{e.fact.ganzhi='己卯';},(_b,e)=>{e.fact.status='held';},(_b,e,f)=>{f.referenceRoles[e.id]=[];},
 ]){
  const a=record(0),b=record(1),e=b.result.evidence.find(e=>e.id==='wang:star:1:太阴'),f=b.result.findings.find(f=>f.id==='anchor');change(b,e,f);
  const r=anchor([a,b]);assert.equal(r.status,'held');assert.ok(!r.knownDifferences.some(d=>d.left.fact.name==='太阴'));
 }
});

test('数组顺序与其他条目的全局角色不污染空宫本条的已核差异',()=>{
 const a=record(0),b=record(1),before=anchor([a,b]);b.result.evidence.reverse();b.result.findings.reverse();for(const e of b.result.evidence)e.roles.push('别处的引用用途');
 const after=anchor([a,b]);assert.deepEqual(after.knownDifferences,before.knownDifferences);assert.deepEqual(after.values.map(v=>v.knownDifferenceIds),before.values.map(v=>v.knownDifferenceIds));
});

test('论证步骤继续标为待核，同时保留主宫已有差异，不据此选定出生资料',()=>{
 const rows=compareSynthesizedReadings([record(0),record(1)]),theme=groupZiweiArgumentSensitivity(rows,'health').find(s=>s.id==='theme');
 assert.equal(theme.status,'held');assert.equal(theme.hasDifferences,true);assert.match(theme.summary,/已知依据确有差异/);assert.match(theme.boundary,/不以多数/);assert.equal(theme.score,undefined);
});
