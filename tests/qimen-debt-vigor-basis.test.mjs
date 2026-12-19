import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {debtVigorLines} from '../src/qimenDebtVigorBasis.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'口径核对',category:'回款',methodCase:'debt-collection',purpose:'界面测试',questions:'这笔借款能否追回？',deadline:'2026-12-31',success:'这笔借款至少部分实际收回'};
test('1080盘采用口径公开为解释选择，星身份与四张状态分别对应，原有条件不变',()=>{
 let different=0;
 for(const f of fixtures.fixtures){
  const s=buildModernStudy(castQimen(f.input),form),b=s.reading.debt.vigorBasis,r=s.roles.find(r=>r.id==='debtor'),p=s.states.palaces.find(p=>p.number===r.palace),star=[p.star,p.companion].find(star=>star?.name===r.symbol);
  assert.equal(b.star,r.symbol);assert.equal(b.origin,'project-interpretation');assert.equal(b.selected.state,star.monthState);
  assert.equal(b.alternatives.starPalace,star.palaceState);assert.equal(b.alternatives.ordinaryStarMonth,star.elementMonthState);assert.equal(b.alternatives.palaceMonth,p.elementMonthState);
  if(b.selected.state!==b.alternatives.ordinaryStarMonth)different++;
  const rel=s.relations.find(r=>r.from==='collector'&&r.to==='debtor');
  assert.equal(s.reading.items.some(i=>i.id==='DEBT-STRONG-CONTROL'),['旺','相'].includes(b.selected.state)&&rel.kind==='controlled-by');
  assert.equal(s.reading.items.some(i=>i.id==='DEBT-WEAK-GENERATE'),['休','囚'].includes(b.selected.state)&&rel.kind==='generated-by');
 }
 assert(different>0);
});
test('导出只用报告保存口径，旧档不补算，也不改写底层状态',()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),form),b=r.modernStudy.reading.debt.vigorBasis,before=JSON.stringify(r);
 for(const line of debtVigorLines(b))assert(qimenMarkdown(r).includes(line));
 assert.match(qimenMarkdown(r),/追款专条只写旺相、休囚/);assert.equal(JSON.stringify(r),before);
 const old=structuredClone(r);delete old.modernStudy.reading.debt.vigorBasis;for(const q of old.questions)delete q.reasoning.debt.vigorBasis;
 assert.doesNotMatch(qimenMarkdown(old),/GY-QM-DEBT-VIGOR-BASIS/);
 const originalState=r.modernStudy.states.palaces.find(p=>p.number===b.palace).star.monthState;b.selected.state='changed';assert.equal(r.modernStudy.states.palaces.find(p=>p.number===b.palace).star.monthState,originalState);
});
