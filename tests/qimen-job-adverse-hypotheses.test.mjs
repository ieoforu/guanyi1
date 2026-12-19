import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {jobAdverseHypothesisProtocol,compareJobAdverseHypotheses} from '../scripts/research/qimen-job-adverse-hypotheses.mjs';
const form={asker:'候选定义隔离核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',questions:'能否取得这份文职工作？',success:'取得所问的文职工作',deadline:'2027-12-31'};
const study=date=>buildModernStudy(castQimen(date),form);

test('候选对主辅相反保留分歧，不把未齐支持项取反成负向原文',()=>{
 const s=study('2026-01-01T20:00'),before=JSON.stringify(s),r=compareJobAdverseHypotheses(s);
 assert.equal(r.eligible,true);assert.equal(r.facts.star.monthState,'废');
 assert.equal(r.facts.vigor.palaceGroup,'weak');assert.equal(r.facts.vigor.monthGroup,'strong');
 assert.deepEqual(r.candidates.map(c=>c.ownProxy),[null,true]);
 assert.deepEqual(r.candidates.map(c=>c.proxyAndConflict),[null,true]);
 assert.equal(r.facts.productionOwnPremise,null);assert.equal(JSON.stringify(s),before);
 const other=compareJobAdverseHypotheses(study('2026-01-02T10:00'));
 assert.deepEqual(other.candidates.map(c=>c.ownProxy),[null,false]);
 assert(other.candidates.every(c=>c.adopted===false));
});

test('甲、寄干、共用路径及缺失旧字段均不借宫星或完整新版资料补齐',()=>{
 const ready=study('2026-01-02T04:00');assert(compareJobAdverseHypotheses(ready).candidates.every(c=>c.proxyAndConflict===true));
 const modifications=[
  s=>{s.roles.find(r=>r.id==='self').realStem='甲';},
  s=>{const r=s.roles.find(r=>r.id==='self');s.patterns.palaces.find(p=>p.number===r.palace).stemConditions.find(h=>h.stem===r.positionStem).hosted=true;},
  s=>{s.reading.synthesis.paths.find(p=>p.roleId==='self').sharedWith='natal';},
  s=>{delete s.reading.compounds.find(c=>c.roleId==='self').stateBasis.vigor;},
  s=>{const r=s.roles.find(r=>r.id==='self');delete s.states.palaces.find(p=>p.number===r.palace).star.monthState;}
 ];
 for(const change of modifications){const s=structuredClone(ready);change(s);const before=JSON.stringify(s),r=compareJobAdverseHypotheses(s);
  assert.equal(r.eligible,false);assert(r.reasons.length>0);assert(r.candidates.every(c=>c.ownProxy===null&&c.proxyAndConflict===null));assert.equal(JSON.stringify(s),before);
 }
 const missingConflict=structuredClone(ready);
 delete missingConflict.reading.synthesis.paths[0].routes.find(r=>r.id==='adverse').parts.find(p=>p.id==='work-opposes-self').met;
 const r=compareJobAdverseHypotheses(missingConflict);
 assert.equal(r.eligible,true);assert(r.candidates.every(c=>c.ownProxy===true&&c.proxyAndConflict===null));
 assert.throws(()=>compareJobAdverseHypotheses(ready,'work'),/只接受/);
});

test('同宫主星与天禽不互换，返回的状态与协议不是原报告的可变引用',()=>{
 const s=study('2026-01-02T00:00'),r=compareJobAdverseHypotheses(s),role=s.roles.find(r=>r.id==='self');
 const p=s.states.palaces.find(p=>p.number===role.palace),before=JSON.stringify(s);
 assert.equal(r.facts.star.name,p.star.name);
 assert.equal(r.facts.star.name,'天芮');assert.equal(p.companion.name,'天禽');
 r.facts.star.name='改写';r.facts.vigor.branchGroups[0].state='改写';
 assert.equal(JSON.stringify(s),before);
 const protocol=jobAdverseHypothesisProtocol();protocol.sourceRefs[0].printedPages[0]=999;
 assert.equal(jobAdverseHypothesisProtocol().sourceRefs[0].printedPages[0],146);
});

test('候选即使同时对应冲克也不改变正式报告、原文前提或导出',()=>{
 const report=makeQimenReport(castQimen('2026-01-02T04:00'),form),before=JSON.stringify(report),md=qimenMarkdown(report);
 const r=compareJobAdverseHypotheses(report.modernStudy);
 assert(r.candidates.every(c=>c.proxyAndConflict===true));
 assert.equal(JSON.stringify(report),before);assert.equal(qimenMarkdown(report),md);
 for(const s of [report.modernStudy.reading.synthesis,report.questions[0].reasoning.synthesis])assert.equal(s.paths[0].routes.find(r=>r.id==='adverse').parts[0].met,null);
 assert.equal(report.questions[0].ruleAssessment.issued,false);
 assert.equal(report.questions[0].plainAnswer.outcome,null);
 assert.doesNotMatch(JSON.stringify(report)+md,/GY-QM-JOB-ADVERSE-HYPOTHESES|H1-CONCORDANT|H2-PRIMARY/);
 assert.equal(r.authorEndorsed,false);assert.equal(r.accuracy,null);assert.equal(r.actualOutcome,null);
});
