import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'合伙分层核验',category:'合作',methodCase:'joint-business',purpose:'界面测试',deadline:'2026-12-31',success:'仅核双方利害与我方收益，不作预测',questions:'合伙经营对我方有利吗？\n这次经营能否让我获利？\n这次合伙经营如何？\n何时获利？\n合同能否签订？\n对方能获利吗？\n利润能有多少？\n双方都能赚钱吗？'};
const report=(date,questions=form.questions)=>makeQimenReport(castQimen(date),{...form,questions});
test('我方关系受制与收益支持同时保留，支持不抵消制约也不反推对方获利',()=>{
 const r=report('2026-01-03T10:00'),p=r.modernStudy.reading.partner;
 assert.equal(p.benefit.status,'self-constrained');assert.equal(p.profit.status,'support');assert.equal(p.outcome,null);
 assert.match(r.questions[2].plainAnswer.answer,/对你方不利.*经营收益这一项有支持/);assert.match(r.questions[2].plainAnswer.explanation,/不能用其中一项代答另一项/);assert.equal(r.questions[2].plainAnswer.outcome,null);
 assert.match(r.questions[0].plainAnswer.explanation,/不自动等于对方获利/);assert.doesNotMatch(r.questions[1].plainAnswer.answer,/双方关系/);
});
test('不利于合伙方不推出我方赚钱，比和不确认公平，未列收益关系不反推亏损',()=>{
 const constrained=report('2026-01-01T00:00').questions[0].plainAnswer;assert.match(constrained.answer,/对合伙方不利/);assert.match(constrained.explanation,/不等于对你方有利/);
 const balanced=report('2026-01-01T18:00');assert.equal(balanced.modernStudy.reading.partner.benefit.status,'balanced');assert.match(balanced.questions[0].plainAnswer.explanation,/不能确认.*分配一定公平/);assert.match(balanced.questions[1].plainAnswer.explanation,/不能从未匹配反推/);
});
test('完整主体吉格与相生的复合条件才登记支持完整，单有相生不补齐',()=>{
 const full=report('2026-01-01T12:00'),part=report('2026-01-03T02:00');assert.equal(full.modernStudy.reading.compounds[0].met,true);assert.equal(full.modernStudy.reading.partner.benefit.status,'support-complete');assert.equal(part.modernStudy.reading.partner.benefit.status,'support-incomplete');
 for(const r of [full,part]){assert.equal(r.questions[0].plainAnswer.outcome,null);assert.equal(r.questions[0].plainAnswer.confidence,null);}
});
test('逐题只带所问层次，纯时间、签约、对方利润、数额与双方总收益不套我方判式',()=>{
 const r=report('2026-01-03T10:00'),q=r.questions;
 assert(q[0].reasoning.partner.benefit&&!q[0].reasoning.partner.profit);assert(q[1].reasoning.partner.profit&&!q[1].reasoning.partner.benefit);assert(q[2].reasoning.partner.benefit&&q[2].reasoning.partner.profit);
 assert(!q[0].reasoning.evidence.some(e=>e.id==='PROFIT-RELATION'));assert(q[1].reasoning.evidence.every(e=>e.id==='PROFIT-RELATION'||['ROLE-ADVERSE-self','ROLE-ADVERSE-profit'].includes(e.id)));assert.equal(q[1].reasoning.compounds.length,0);
 for(const i of [3,4,5,6,7])assert(!q[i].reasoning.partner);
 for(const i of [4,5,6,7]){assert.equal(q[i].plainAnswer.observations.length,0);assert.equal(q[i].reasoning.compounds.length,0);}
 assert.match(q[5].plainAnswer.explanation,/不能把你方收益线索转给对方/);assert.match(q[6].plainAnswer.explanation,/能赚多少钱/);assert.match(q[7].plainAnswer.explanation,/不能分别判断双方/);
 const everyday=report('2026-01-03T10:00','月底能不能赚到钱？').questions[0];assert(everyday.aspects.includes('事项结果'));assert(everyday.aspects.includes('时间'));assert.equal(everyday.reasoning.partner.focus,'profit');
});
test('1080盘覆盖六种双方关系采用与三种收益状态，真实甲、寄干、例外不越过组成门槛',()=>{
 const benefits=new Set(),profits=new Set();let exceptions=0,shared=0;
 for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),s=buildModernStudy(c,form),p=s.reading.partner;
  benefits.add(p.benefit.status);profits.add(p.profit.status);assert.equal(JSON.stringify(c),before);assert.equal(p.outcome,null);assert.equal(p.benefit.outcome,null);assert.equal(p.profit.outcome,null);assert.equal(p.method,'day-hour-heaven');assert.equal(p.benefit.compoundComplete,s.reading.compounds.some(x=>x.id==='PARTNER-GOOD-PATTERN'&&x.met===true));
  assert.equal(new Set(p.conditions.map(g=>g.id)).size,p.conditions.length);
  for(const g of p.conditions){if(g.roleIds.length>1)shared++;for(const r of g.rules)if(r.exceptions.length){exceptions++;assert.equal(r.name,'悖格');assert(r.exceptions.every(e=>e.includes('不可一概论凶')));}}
 }
 assert.equal(benefits.size,6);assert.equal(profits.size,3);assert(exceptions>0&&shared>0);
});
test('合伙白话与专业快照导出封存，旧档不补新判断，遮蔽包无本次原分析',async()=>{
 const r=report('2026-01-03T10:00'),md=qimenMarkdown(r);assert.match(md,/GY-QM-PARTNER-SYNTHESIS-0.1/);assert.match(md,/SQ-PARTNER-SYNTHESIS 正文129、132、203页/);
 const old=structuredClone(r);delete old.modernStudy.reading.partner;for(const q of old.questions)delete q.reasoning.partner;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-PARTNER-SYNTHESIS/);
 const record=await sealQimenRecord({id:'partner-synthesis',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-PARTNER-SYNTHESIS|self-constrained|support-complete/);
 record.report.questions[0].reasoning.partner.benefit.status='support-complete';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
