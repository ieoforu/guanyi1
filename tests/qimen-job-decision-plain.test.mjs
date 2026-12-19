import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {assessQimenRule} from '../src/qimenRuleAssessment.js';
import {jobLocationScope} from '../src/qimenJobLocationScope.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'求职制约说明合成核验',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问的文职工作',deadline:'2027-12-31'};
const report=date=>makeQimenReport(castQimen(date),form);
test('支持齐全而飞干格保留时，白话说明为何暂缓且事实只读导出',()=>{
 const r=report('2026-01-15T16:00'),q=r.questions[0],d=q.plainAnswer.jobReview.decision;
 assert.equal(q.ruleAssessment.issued,false);assert.equal(q.reasoning.synthesis.integration.status,'support-with-constraints');
 const item=d.items.find(i=>i.facts.some(f=>f.includes('飞干格')));assert(item);assert.match(item.explanation,/没有核定支持条件能否覆盖/);assert.match(item.explanation,/不能单独证明会落选/);assert.equal(d.outcome,null);
 const before=JSON.stringify(r),md=qimenMarkdown(r);for(const i of d.items){assert(md.includes(i.explanation));for(const f of i.facts)assert(md.includes(f));}assert.equal(JSON.stringify(r),before);
 const source=q.reasoning.synthesis.integration.conditions.find(g=>g.names.includes('飞干格'));source.facts.push('仅测试快照独立');assert(!JSON.stringify(d).includes('仅测试快照独立'));
});
test('同组例外不解除其他格名，旬空只说明对应角色且无解除日期',()=>{
 const mixed=report('2026-01-01T08:00').questions[0].plainAnswer.jobReview.decision;
 const item=mixed.items.find(i=>i.facts.some(f=>f.startsWith('悖格：'))&&i.facts.some(f=>f.startsWith('荧入太白：')));assert(item);assert.match(item.explanation,/不能把整组条件一起解除/);
 const q=report('2026-07-25T08:00').questions[0],scope=q.ruleAssessment.locationScope,d=q.plainAnswer.jobReview.decision;
 assert.equal(q.reasoning.synthesis.integration.status,'support-path-complete');assert.equal(q.ruleAssessment.issued,false);assert(scope.hasPending);assert(d.items.some(i=>i.id.startsWith('position:')));
 for(const g of scope.groups.filter(g=>g.facts.length))for(const f of g.facts)assert(d.items.some(i=>i.facts.includes(f.label)));
 assert(d.items.some(i=>i.explanation.includes('没有算出标记何时解除')));assert.equal(d.outcome,null);
});
test('缺失单宫位置或旬空资料须暂缓，未记录限制与缺资料分开；旧档不补新说明',()=>{
 const r=report('2024-12-24T22:00'),q=r.questions[0];assert(q.ruleAssessment.issued);assert(!q.ruleAssessment.locationScope.hasPending);assert(!q.plainAnswer.jobReview.decision);
 for(const field of ['patterns','void']){
  const study=structuredClone(r.modernStudy),palace=study.roles[0].palace;
  if(field==='patterns')study.patterns.palaces=study.patterns.palaces.filter(p=>p.number!==palace);
  else study.timing.roleVoid.groups=study.timing.roleVoid.groups.filter(g=>g.palace!==palace);
  const a=assessQimenRule({question:q.question,aspects:['事项结果'],study,reasoning:q.reasoning,caseInfo:r.caseInfo});
  assert.equal(a.issued,false);assert(a.gates.some(g=>g.id==='RELEVANT-LOCATION-PENDING'));assert(a.locationScope.groups.some(g=>g.missing.length));
 }
 const old=structuredClone(report('2026-07-25T08:00'));delete old.questions[0].plainAnswer.jobReview.decision;delete old.questions[0].ruleAssessment.locationScope;
 const before=JSON.stringify(old),md=qimenMarkdown(old);assert(!md.includes('支持之外，还卡在哪里'));assert.equal(JSON.stringify(old),before);
});
test('1080盘位置门槛保持既有完整输入结果，同宫事实不按角色重复',()=>{
 let pending=0,shared=0;
 for(const fixture of external.fixtures){
  const study=buildModernStudy(castQimen(fixture.input),form),before=JSON.stringify(study),s=jobLocationScope(study);
  const old=study.timing.roleVoid.groups.some(g=>g.voidBranches.length)||study.roles.some(r=>study.patterns.palaces.find(p=>p.number===r.palace).pressure);
  assert.equal(s.hasPending,old);assert.equal(new Set(s.groups.map(g=>g.palace)).size,s.groups.length);assert.equal(s.groups.flatMap(g=>g.roles).length,study.roles.length);assert.equal(JSON.stringify(study),before);
  if(s.hasPending)pending++;if(s.groups.some(g=>g.roles.length>1))shared++;
 }
 assert(pending>0&&shared>0);
});
