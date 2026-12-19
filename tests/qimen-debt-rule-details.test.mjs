import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {debtRuleDetailLines} from '../src/qimenDebtRuleDetails.js';
import {qimenMarkdown} from '../src/qimenExport.js';
const base={asker:'前提说明核验',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'这笔借款至少部分实际收回'};
test('1080盘六条前提分解与既有判式匹配一致，不将未匹配反判为成功或失败',()=>{
 for(const f of fixtures.fixtures){
  const chart=castQimen(f.input),before=JSON.stringify(chart),s=buildModernStudy(chart,base),d=s.reading.debt.ruleDetails;
  assert.equal(d.items.length,6);
  for(const rule of d.items){assert.equal(rule.parts.length,2);assert.equal(rule.met,s.reading.items.some(i=>i.id===rule.id));assert.equal(rule.met,rule.parts.every(p=>p.met===true));}
  assert.equal(JSON.stringify(chart),before);assert(!Object.hasOwn(d,'outcome'));
 }
});
test('逐题前提只展示本题目标，旧档无此字段不补造，导出沿用快照',()=>{
 const questions=['这笔借款至少一部分能否追回？','这笔借款能否全额追回？'];
 const r=makeQimenReport(castQimen('2026-01-01T02:00'),{...base,questions:questions.join('\n'),questionCriteria:[{index:2,question:questions[1],success:'全部借款实际收回'}]});
 const first=r.questions[0].reasoning.debt.ruleDetails,second=r.questions[1].reasoning.debt.ruleDetails;
 assert.equal(first.items.length,5);assert.equal(second.items.length,3);assert(!first.items.some(d=>d.id==='DEBT-WEAK-GENERATE'));assert(!second.items.some(d=>d.id==='DEBT-RECOVER'));
 assert(first.items.every(d=>d.targets.length===1&&d.targets[0]==='recovery'));assert(second.items.every(d=>d.targets[0]==='amount'));
 const md=qimenMarkdown(r);for(const line of debtRuleDetailLines(first))assert(md.includes(line));
 const old=structuredClone(r);delete old.modernStudy.reading.debt.ruleDetails;for(const q of old.questions)delete q.reasoning.debt.ruleDetails;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-DEBT-RULE-DETAILS/);
 const label=first.items[0].parts[0].label;r.modernStudy.reading.debt.ruleDetails.items[0].parts[0].label='changed';assert.equal(first.items[0].parts[0].label,label);
});
