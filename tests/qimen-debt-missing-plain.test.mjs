import test from 'node:test';
import assert from 'node:assert/strict';
import {debtMissingPlain} from '../src/qimenDebtMissingPlain.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
test('追款未判断原因只解释实际保存门槛，不补造冲突、动机或旧档依据',()=>{
 const a={issued:false,gates:[{id:'CONSTRAINTS-PRESENT'},{id:'CONSTRAINTS-PRESENT'},{id:'unknown'}]},before=JSON.stringify(a);
 const lines=debtMissingPlain(a);assert.equal(lines.length,1);assert.match(lines[0],/不表示主判式本身互相矛盾/);assert.equal(JSON.stringify(a),before);
 assert.deepEqual(debtMissingPlain(),[]);assert.deepEqual(debtMissingPlain({...a,issued:true}),[]);
 assert.match(debtMissingPlain({gates:[{id:'DEBT-PATH-INCOMPLETE'}]})[0],/缺少某条条件，不表示钱一定收不回来/);
});
test('真实排盘未发出倾向时解释具体门槛，时间问题不套用结果门槛说明',()=>{
 const r=makeQimenReport(castQimen('2026-01-01T02:00'),{asker:'测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',success:'这笔借款至少部分实际收回',questions:'这笔借款能否收回？\n何时收回这笔借款？'});
 const q=r.questions[0];assert.equal(q.plainAnswer.version,'GY-QM-PLAIN-ANSWER-0.31');
 assert(q.plainAnswer.missing.some(x=>/主要追款关系之外|所处的位置/.test(x)));
 assert(!r.questions[1].plainAnswer.missing.some(x=>/主要追款关系之外|所处的位置/.test(x)));
 assert.equal(q.plainAnswer.outcome,null);assert.equal(q.plainAnswer.confidence,null);
});
