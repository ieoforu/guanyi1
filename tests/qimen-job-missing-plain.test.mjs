import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {jobMissingPlain} from '../src/qimenJobMissingPlain.js';
test('原例的未匹配、方法待核及已满足分别解释，不将其他环节一起解释',()=>{
 const r=makeQimenReport(castQimen('1996-02-09T18:00'),{category:'求职',methodCase:'civil-job-self',purpose:'界面测试',success:'取得所问工作',deadline:'2027-12-31',questions:'能否取得这份工作？\n何时取得这份工作？\n能否收到书面录用？'});
 const missing=r.questions[0].plainAnswer.missing.join(' ');
 assert.match(missing,/方法尚待核定/);assert.match(missing,/本路径条件未满足/);assert.match(missing,/门类条件没有对应/);
 assert.doesNotMatch(missing,/辅助符号条件没有对应/);
 for(const q of r.questions.slice(1))assert(!q.plainAnswer.missing.some(s=>s.startsWith('本人主要观察方式')));
 const c=r.questions[0].reasoning.compounds;const before=JSON.stringify(c);jobMissingPlain(c);assert.equal(JSON.stringify(c),before);
 assert.deepEqual(jobMissingPlain(),[]);assert.deepEqual(jobMissingPlain([{...c[0],sharedWith:'self'}]),[]);
});
