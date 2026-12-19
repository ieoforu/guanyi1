import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const report=(date,full=false)=>makeQimenReport(castQimen(date),{asker:'依赖说明测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',questions:full?'这笔借款能否全额追回？':'这笔借款能否追回？',success:full?'全部借款实际收回':'这笔借款至少部分实际收回'});
test('仅旺衰依赖判式的已发倾向保存解释依赖，并在白话、专业导出说明',()=>{
 for(const [date,full]of [['2026-01-31T08:00',false],['2026-03-08T20:00',false],['2026-07-24T06:00',true]]){
  const r=report(date,full),q=r.questions[0],f=q.ruleAssessment.forecast;
  assert(q.ruleAssessment.issued);assert.equal(f.basisDependencies.length,1);assert.equal(f.basisDependencies[0].origin,'project-interpretation');
  assert(q.plainAnswer.missing.some(s=>s.includes('解释选择')));assert(qimenMarkdown(r).includes(f.interpretationNote));
  assert.equal(f.actualOutcome,null);assert.equal(f.confidence,null);
  const state=f.basisDependencies[0].selected.state;r.modernStudy.reading.debt.vigorBasis.selected.state='changed';assert.equal(f.basisDependencies[0].selected.state,state);
 }
});
test('直接三方关系判式不附加旺衰依赖，未发倾向也不补造预测字段',()=>{
 for(const [date,full]of [['2026-01-11T12:00',false],['2026-08-03T14:00',false],['2026-08-03T14:00',true]]){
  const q=report(date,full).questions[0];assert(q.ruleAssessment.issued);assert.deepEqual(q.ruleAssessment.forecast.basisDependencies,[]);assert(!q.ruleAssessment.forecast.interpretationNote);assert(!q.plainAnswer.missing.some(s=>s.includes('解释选择')));
 }
 assert.equal(report('2026-01-01T02:00').questions[0].ruleAssessment.forecast,null);
});
