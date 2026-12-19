import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {buildDebtIntegration} from '../src/qimenDebtIntegration.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'借贷分层核验',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'仅核条件与解释，不作预测',questions:'借款能否收回？\n借款能否全额收回？\n何时收回借款？\n工程款能否到账？'};
const report=date=>makeQimenReport(castQimen(date),form);
test('回收支持不扩大为全额；全额限制不扩大为追讨全部失败，局部快象不覆盖金额条件',()=>{
 const a=report('2026-01-01T02:00'),d=a.modernStudy.reading.debt;
 assert.equal(d.recovery.support[0].id,'DEBT-RECOVER');assert.equal(d.amount.status,'unmatched');
 assert.match(a.questions[1].plainAnswer.answer,/不足以确认全额/);assert.match(a.questions[1].plainAnswer.explanation,/不能反过来证明一定只能收回部分/);
 const b=report('2026-01-01T20:00'),e=b.modernStudy.reading.debt;
 assert(e.amount.constraints.some(x=>x.id==='DEBT-WEAK-GENERATE'));assert(!e.recovery.constraints.some(x=>x.id==='DEBT-WEAK-GENERATE'));
 assert(b.modernStudy.reading.items.some(x=>x.id==='DEBT-FAST'));assert.match(b.questions[1].plainAnswer.explanation,/不能被.*速度快/);
 assert.equal(b.questions[1].plainAnswer.outcome,null);assert.equal(b.questions[1].plainAnswer.confidence,null);
});
test('六条借贷条件分别保留原前提，同宫三方身份不合并、全额和时间分题隔离',()=>{
 const fixtures=[['2026-01-01T02:00','DEBT-RECOVER','recovery','support'],['2026-01-01T14:00','DEBT-BOTH-GENERATE','amount','support'],['2026-01-01T16:00','DEBT-STRONG-CONTROL','recovery','constraints'],['2026-01-01T20:00','DEBT-WEAK-GENERATE','amount','constraints'],['2026-01-03T04:00','DEBT-BLOCKED','recovery','constraints'],['2026-01-08T10:00','DEBT-BOTH-CONTROL','amount','constraints']];
 for(const [date,id,scope,kind]of fixtures){const r=report(date),d=r.modernStudy.reading.debt;assert(d[scope][kind].some(x=>x.id===id));assert(r.questions[0].reasoning.debt);assert(!r.questions[0].reasoning.debt.amount);assert(r.questions[1].reasoning.debt.amount);assert(!r.questions[2].reasoning.debt);assert(!r.questions[3].reasoning.debt);assert.equal(r.questions[3].plainAnswer.observations.length,0);}
 const g=report('2026-01-08T10:00').modernStudy.reading.debt.locations.find(g=>g.roles.some(r=>r.id==='collector'));
 assert(g.roles.some(r=>r.id==='debtor'));assert.equal(new Set(g.roles.map(r=>r.id)).size,g.roles.length);
});
test('相反支持与制约同时出现也不预设优先级，汇总不持有可变原分析引用',()=>{
 const s=report('2026-01-01T02:00').modernStudy,items=structuredClone(s.reading.items),base=structuredClone(items.find(x=>x.id==='DEBT-RECOVER'));
 items.push({...base,id:'DEBT-BLOCKED',title:'合成测试的相反条件'});
 const d=buildDebtIntegration(s,items,s.reading.checks);assert.equal(d.recovery.status,'support-and-constraints');assert.equal(d.recovery.outcome,null);
 items[0].facts.push('mutated');assert(!JSON.stringify(d).includes('mutated'));assert.match(d.unresolved.join(''),/优先级仍未核齐/);
});
test('1080盘借贷汇总不改盘、不捏造金额与成败；废不归为休囚，专业星态与一般季态分开',()=>{
 const seen=new Set();let waste=0,different=0;
 for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),s=buildModernStudy(c,form),d=s.reading.debt,r=s.roles.find(r=>r.id==='debtor'),p=s.states.palaces.find(p=>p.number===r.palace),star=[p.star,p.companion].find(x=>x?.name===r.symbol);
  assert.equal(JSON.stringify(c),before);assert.equal(d.recovery.outcome,null);assert.equal(d.amount.outcome,null);
  for(const e of [...d.recovery.support,...d.recovery.constraints,...d.amount.support,...d.amount.constraints])seen.add(e.id);
  const weak=d.checks.find(x=>x.id==='DEBT-WEAK-GENERATE');assert.equal(weak.met,['休','囚'].includes(star.monthState)&&s.relations.find(x=>x.from==='collector'&&x.to==='debtor').kind==='generated-by');
  if(star.monthState==='废'){waste++;assert.equal(weak.met,false);}
  assert(star.elementMonthState);if(star.monthState!==star.elementMonthState)different++;
 }
 assert.equal(seen.size,6);assert(waste>0&&different>0);
});
test('借贷分层快照导出可追源，旧档无字段不补造，遮蔽包不泄漏原解读，篡改可检出',async()=>{
 const r=report('2026-01-01T20:00'),md=qimenMarkdown(r);assert.match(md,/GY-QM-DEBT-INTEGRATION-0.4/);assert.match(md,/SQ-DEBT-INTEGRATION 正文204、225、226、227页/);
 const old=structuredClone(r);delete old.modernStudy.reading.debt;for(const q of old.questions)delete q.reasoning.debt;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-DEBT-INTEGRATION/);
 const record=await sealQimenRecord({id:'debt-integration',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-DEBT-INTEGRATION|debtIntegration|全额收回存在传统限制线索/);
 record.report.questions[1].reasoning.debt.amount.outcome='全额到账';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
