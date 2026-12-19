import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {assessQimenRule} from '../src/qimenRuleAssessment.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'全额程序测试',purpose:'前瞻观察',category:'回款',methodCase:'debt-collection',questions:'这笔借款能否全额追回？',success:'全部借款实际到账',deadline:'2026-12-31'};
const report=(date='2026-08-03T14:00',extra={})=>makeQimenReport(castQimen(date),{...form,...extra});
test('完整全额支持才发全额倾向，原题和明确全额标准绑定；自然问法也按结果问题核对',()=>{
 for(const questions of ['这笔借款能否全额追回？','这笔借款能全额收回吗？','这笔借款能否追回？']){const q=report(undefined,{questions}).questions[0],f=q.ruleAssessment.forecast;assert.equal(q.ruleAssessment.issued,true,questions);assert.equal(f.target,'full-recovery');assert.equal(f.outcome,'达成');assert.equal(f.ruleClauses[0].id,'DEBT-BOTH-GENERATE');assert.match(f.eventDefinition,/仅部分收回不算/);assert.match(q.plainAnswer.answer,/倾向能全额收回.*待验证/);assert.equal(f.confidence,null);assert.equal(q.plainAnswer.outcome,null);assert.equal(f.timing.status,'未判断');}
});
test('九星休且欠债方宫生讨债方宫只给全额限制，不扩大为完全无法追回',()=>{
 const r=report('2026-07-24T06:00'),q=r.questions[0],f=q.ruleAssessment.forecast;assert.equal(q.ruleAssessment.issued,true);assert.equal(f.outcome,'不达成');assert.equal(f.target,'full-recovery');assert.equal(f.ruleClauses[0].id,'DEBT-WEAK-GENERATE');assert(f.ruleClauses[0].facts.some(x=>x.includes('九星月令休')));assert.match(q.plainAnswer.answer,/难以全额.*不等于完全收不回/);assert.match(q.plainAnswer.explanation,/不能计算具体/);assert.equal(f.actualOutcome,null);
 const basic=report('2026-07-24T06:00',{questions:'这笔借款能否追回？',success:'这笔借款至少有一部分实际收回'}).questions[0];assert.equal(basic.ruleAssessment.issued,false);assert(basic.ruleAssessment.gates.some(g=>g.id==='DEBT-PATH-INCOMPLETE'));
});
test('一般受阻不直接变成全额判断；目标冲突、数额、成分、日期和否定标准不扩大',()=>{
 for(const date of ['2026-01-11T12:00','2026-01-31T08:00'])assert.equal(report(date).questions[0].ruleAssessment.issued,false);
 for(const extra of [{success:'这笔借款至少有一部分实际收回'},{questions:'这笔借款能否至少追回一部分？'},{success:'全部借款至少有一部分实际收回'},{success:'不要求全额追回借款'},{success:'全额本金实际收回'},{success:'全部利息实际收回'},{questions:'能否追回这笔借款的五成？'},{questions:'月底能否全额追回这笔借款？'},{questions:'全额追回借款要多久？'},{questions:'能否追回这笔借款100万元？'},{questions:'对方愿意全额归还借款吗？'}])assert.equal(report(undefined,extra).questions[0].ruleAssessment.issued,false,JSON.stringify(extra));
});
test('合成的全额相反条件、其他回收制约与角色旬空保留；不因支持路径完整就跳过',()=>{
 const r=report(),negative=report('2026-07-24T06:00');for(const mutate of [x=>x.questions[0].reasoning.debt.amount.constraints.push(negative.questions[0].ruleAssessment.forecast.ruleClauses[0]),x=>x.questions[0].reasoning.debt.recovery.constraints.push({id:'TEST-OPPOSITE'}),x=>x.modernStudy.timing.roleVoid.groups[0].voidBranches.push('子')]){const c=structuredClone(r);mutate(c);const q=c.questions[0],a=assessQimenRule({question:q.question,aspects:q.aspects,study:c.modernStudy,reasoning:q.reasoning,caseInfo:c.caseInfo});assert.equal(a.issued,false);assert.equal(a.forecast,null);}
});
test('1080日期盘全额正反覆盖独立于基本回收覆盖，不把日期例当实际命中',()=>{
 const counts={达成:0,不达成:0};for(const f of external.fixtures){const r=report(f.input),q=r.questions[0];if(!q.ruleAssessment.issued)continue;const a=q.ruleAssessment.forecast;counts[a.outcome]++;assert.equal(a.target,'full-recovery');assert(a.ruleClauses.every(e=>['DEBT-BOTH-GENERATE','DEBT-BOTH-CONTROL','DEBT-WEAK-GENERATE'].includes(e.id)));assert.equal(a.confidence,null);assert.equal(a.actualOutcome,null);assert(r.modernStudy.timing.roleVoid.groups.every(g=>!g.voidBranches.length));}assert.deepEqual(counts,{达成:1,不达成:1});
});
