import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {MODERN_CASES} from '../src/data/qimenModernStudy.js';
import {inspectLoanApplication,loanApplicationProtocol} from '../scripts/research/qimen-loan-application.mjs';
import {auditLoanSourceCases} from '../scripts/research/qimen-loan-source-cases.mjs';

test('两篇贷款原例关键字段对应，支持与空亡并存及同宫补充分别保留，不计预测命中',()=>{
 const a=auditLoanSourceCases();assert(a.cases.every(c=>c.chartFieldsMatch));assert.equal(a.independentCases,0);assert.equal(a.accuracy,null);
 const [negative,positive]=a.cases;assert.equal(negative.sourceDirection,'不成');
 assert.equal(negative.inspection.checks.find(c=>c.met).id,'LOAN-BORROWER-CONTROLS');
 assert.deepEqual(negative.inspection.roles.map(r=>r.voidCoverage),['full','partial']);assert.deepEqual(negative.inspection.roles[1].voidBranches,['丑']);
 assert.equal(negative.inspection.coexistence.relationSupport,true);assert.equal(negative.inspection.coexistence.voidOverlap,true);assert.equal(negative.inspection.coexistence.combinedDecision,null);
 assert(positive.inspection.checks.every(c=>c.met===false));assert.equal(positive.inspection.samePalaceExample.met,true);assert.equal(positive.inspection.samePalaceExample.adopted,false);
 assert(positive.observations.every(o=>o.cashReceived===null));assert.deepEqual(positive.observations.map(o=>o.date),['1998-12-01','1999-01']);
 assert(a.cases.every(c=>c.validatedHit===null&&c.outcomeKnown&&!c.sourceIndependent));
});

test('1080盘分类角色不借天乙伤门替换，同宫和比和不补通则，空支逐支保留，未生成结果',()=>{
 const seen=new Set();let coexist=0;
 for(const f of fixtures.fixtures){
  const chart=castQimen(f.input),before=JSON.stringify(chart),a=inspectLoanApplication(chart);seen.add(a.relation.kind);
  assert.equal(a.roles[0].palace,chart.chief.starTarget);assert.equal(a.roles[1].palace,chart.chief.doorTarget);
  assert.equal(a.roles[0].symbol,chart.chief.star);assert.equal(a.roles[1].symbol,chart.chief.door);
  for(const r of a.roles)assert.deepEqual(r.voidBranches,chart.cells[r.palace].voidBranches);
  assert.equal(a.checks.filter(c=>c.met).length,['same-palace','same-element'].includes(a.relation.kind)?0:1);
  if(a.coexistence.relationSupport&&a.voids.anyOverlap)coexist++;
  assert.equal(a.outcome,null);assert.equal(a.accuracy,null);assert.equal(a.adopted,false);assert.equal(JSON.stringify(chart),before);
 }
 assert.equal(seen.size,6);assert(coexist>0);
 const a=inspectLoanApplication(castQimen('1997-09-03T09:30'));a.roles[1].voidBranches.push('寅');assert.deepEqual(inspectLoanApplication(castQimen('1997-09-03T09:30')).roles[1].voidBranches,['丑']);
 for(const mutate of [c=>c.chief.doorTarget=1,c=>c.cells[8].voidBranches=['午'],c=>c.cells[8].voidBranches=['丑','丑']]){const c=castQimen('1997-09-03T09:30');mutate(c);assert.throws(()=>inspectLoanApplication(c));}
 const p=loanApplicationProtocol();p.clauses[0].source.printedPages[0]=999;assert.equal(loanApplicationProtocol().clauses[0].source.printedPages[0],203);
});

test('贷款研究没有进入正式方法、报告或生产导入，已有讨债方法继续隔离贷款审批',async()=>{
 assert(!MODERN_CASES.some(c=>c.id==='loan-application'));
 const r=makeQimenReport(castQimen('1998-08-04T20:54'),{asker:'研究隔离测试',purpose:'界面测试',category:'回款',methodCase:'debt-collection',questions:'这笔贷款审批能否通过？',success:'全部借款实际收回',deadline:'2027-12-31'});
 assert.equal(r.questions[0].ruleAssessment.issued,false);assert(r.questions[0].ruleAssessment.gates.some(g=>g.id==='EVENT-SCOPE'));
 assert.doesNotMatch(JSON.stringify(r),/GY-QM-LOAN-APPLICATION-RESEARCH|LOAN-BORROWER-CONTROLS/);
 const files=(await readdir(new URL('../src/',import.meta.url))).filter(n=>/\.(js|tsx)$/.test(n));
 for(const name of files)assert.doesNotMatch(await readFile(new URL('../src/'+name,import.meta.url),'utf8'),/scripts\/research\/qimen-loan|qimen-loan-application/);
});
