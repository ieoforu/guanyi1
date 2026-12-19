import test from 'node:test';import assert from 'node:assert/strict';
import {filterZiweiSynthesisRows as filter} from '../src/ziweiSynthesisFilters.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const rows=[{id:'same',methodId:'shared',status:'same',hasDifferences:false},{id:'partial',methodId:'wang-reference',status:'held',hasDifferences:true},{id:'pending',methodId:'zhang-reference',status:'held',hasDifferences:false},{id:'different',methodId:'shared',status:'different',hasDifferences:true},{id:'unknown',status:'unknown'}],result={rows};
test('已有差异与仍待核可以重叠，不能把待核差异丢进单一状态分类',()=>{
 assert.deepEqual(filter(result,{state:'different'}).rows.map(r=>r.id),['partial','different']);assert.deepEqual(filter(result,{state:'pending'}).rows.map(r=>r.id),['partial','pending','unknown']);assert.deepEqual(filter(result,{state:'same'}).rows.map(r=>r.id),['same']);
});
test('资料视图与状态共同筛选，缺身份独立列待核而非默认为共同盘面',()=>{
 assert.deepEqual(filter(result,{method:'wang-reference',state:'pending'}).rows,[rows[1]]);assert.deepEqual(filter(result,{method:'unclassified'}).rows,[rows[4]]);assert.equal(filter(result,{method:'shared',state:'pending'}).shown,0);assert.equal(filter(result).total,5);
 assert.equal(filter(result,{method:'invalid',state:'invalid'}).shown,5);
});
test('筛选保留原对象与顺序，不重写论证步骤、阅读身份或出处',()=>{
 const step={status:'held',rowIds:['same','partial']},r={rows,argumentSteps:[step]},before=JSON.stringify(r),v=filter(r,{state:'same'});assert.equal(v.rows[0],rows[0]);assert.equal(r.argumentSteps[0],step);assert.equal(r.argumentSteps[0].status,'held');assert.equal(JSON.stringify(r),before);
 const inconsistent=filter({rows:[{status:'same',hasDifferences:true}]},{state:'same'});assert.equal(inconsistent.shown,0);
});
test('真实候选综合结果的所有筛选仅选择现有行，产品整理和引用身份不变',async()=>{
 const p=buildProfessionalChart({date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'}),r=await compareZiweiSynthesis(p,'career','2028-06-15',12,{yieldControl:()=>Promise.resolve()}),before=JSON.stringify(r);
 for(const method of ['all','shared','wang-reference','zhang-reference','unclassified'])for(const state of ['all','different','pending','same']){const v=filter(r,{method,state});assert.ok(v.rows.every(row=>r.rows.includes(row)));assert.equal(v.total,r.rows.length);}
 const organization=r.rows.find(row=>row.hasProductOrganization);assert.ok(organization);assert.ok(filter(r,{method:organization.methodId}).rows.includes(organization));assert.equal(JSON.stringify(r),before);
});
