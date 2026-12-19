// Quantify implementation coverage, never infer accuracy or recommend deleting gates.
import assert from 'node:assert/strict';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
const questions=['这笔借款能否追回？','这笔借款能否全额追回？'];
const form={asker:'程序覆盖审计',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2027-12-31',
 questions:questions.join('\n'),success:'这笔借款至少部分实际收回',questionCriteria:[{index:2,question:questions[1],success:'全部借款实际收回'}]};
const inc=(bag,key)=>bag[key]=(bag[key]||0)+1;
const create=()=>({questions:0,issued:0,completeMainPath:0,gates:{},gateCombinations:{},soleRemainingGate:{},completePathLocations:{},completePathAdverseNames:{},examples:{}});
const result={schema:'GY-QM-DEBT-COVERAGE-1',reportVersion:null,plates:0,anyRecovery:create(),fullRecovery:create(),accuracy:null};
for(const f of fixtures.fixtures){
 const chart=castQimen(f.input),before=JSON.stringify(chart),r=makeQimenReport(chart,form);
 assert.equal(JSON.stringify(chart),before);result.plates++;result.reportVersion=r.reportVersion;
 for(const [i,key] of ['anyRecovery','fullRecovery'].entries()){
  const q=r.questions[i],a=q.ruleAssessment,b=result[key],ids=[...new Set(a.gates.map(g=>g.id))].sort();
  assert.equal(q.question,questions[i]);assert.equal(a.issued,ids.length===0);
  assert(!ids.some(id=>['EVENT-DEFINITION','SUCCESS-TARGET-MISMATCH','TIME-BOUND-TARGET'].includes(id)),'审计题目本身必须定义清晰');
  b.questions++;if(a.issued)b.issued++;
  for(const id of ids)inc(b.gates,id);
  const signature=ids.join(' + ')||'issued';inc(b.gateCombinations,signature);b.examples[signature]??=f.input;
  if(ids.length===1)inc(b.soleRemainingGate,ids[0]);
  if(!ids.includes('DEBT-PATH-INCOMPLETE')){
   b.completeMainPath++;
   // Each kind or named adverse condition counts at most once per question,
   // even when shared palaces, aliases or several roles repeat the evidence.
   const kinds=new Set(a.locationScope.groups.flatMap(g=>g.facts.map(f=>f.kind)));
   for(const kind of kinds)inc(b.completePathLocations,kind);
   const names=new Set(r.modernStudy.reading.debt.adverseScope.groups.flatMap(g=>g.rules.filter(rule=>rule.status==='retained-context').map(rule=>rule.name)));
   for(const name of names)inc(b.completePathAdverseNames,name);
  }
  assert.equal(a.forecast?.actualOutcome??null,null);
 }
}
assert.equal(result.plates,1080);
for(const key of ['anyRecovery','fullRecovery']){
 const b=result[key];assert.equal(b.questions,result.plates);
 assert.equal(Object.values(b.gateCombinations).reduce((a,n)=>a+n,0),b.questions);
 assert.equal(b.completeMainPath,b.questions-(b.gates['DEBT-PATH-INCOMPLETE']||0));
}
result.boundary='固定1080日期盘的两类合成问题，不是2160宗真实债务。完整主判式不等于最终结论；门槛及位置种类可同时出现，各项数量不可相加解释为独立样本或原因占比。仅剩一个门槛也不表示应删除它，例子日期仅用于定位程序状态。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
