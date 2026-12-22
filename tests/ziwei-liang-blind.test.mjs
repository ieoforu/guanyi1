import test from 'node:test';
import assert from 'node:assert/strict';
import {blindSheet,modes,score} from '../scripts/score-ziwei-liang.mjs';

function example(id,choice){
  return {id,event:'合成测试',criterion:'完成登记',start:'2026-01-01',end:'2026-01-31',locked:'2025-12-30',
    independent:true,predictions:Object.fromEntries(modes.map(m=>[m,m==='基准'?'不会':choice]))};
}
test('盲题清单不泄露选择，缺资料、弃判和过宽单列，按编号配对',()=>{
  const cases=['会','不会','会','不会','过宽','弃判','会'].map((choice,i)=>example('T'+i,choice));
  const sheet=blindSheet(cases);
  assert.ok(!JSON.stringify(sheet).includes('predictions'));
  const receipts=sheet.map((task,i)=>({...task,result:i===6?'缺资料':i%2?'未发生':'发生',reviewed:'2026-02-02'})).reverse();
  const out=score(cases,receipts);
  assert.equal(out.基准.miss,3);
  assert.equal(out.观易综合.abstain,1);
  assert.equal(out.观易综合.broad,1);
  assert.equal(out.观易综合.unknown,1);
  assert.equal(out.观易综合.judged,4);
  assert.throws(()=>score(cases,receipts.slice(1)));
  assert.throws(()=>score(cases,receipts.map(r=>({...r,event:'改题'}))));
  assert.throws(()=>score(cases,receipts.map(r=>({...r,reviewed:'2026-01-12'}))));
  assert.throws(()=>blindSheet([...cases,cases[0]]));
  assert.throws(()=>blindSheet([{...cases[0],independent:false}]));
});
test('误报漏报对称，不以零分母声称正确',()=>{
  const c=[example('A','会'),example('B','不会')];
  const r=blindSheet(c).map((q,i)=>({...q,reviewed:'2026-05-01',result:i?'发生':'未发生'}));
  assert.equal(score(c,r).中州参考.falseAlarm,1);
  assert.equal(score(c,r).中州参考.miss,1);
  assert.equal(score(c,r.map(q=>({...q,result:'缺资料'}))).中州参考.accuracy,null);
});
