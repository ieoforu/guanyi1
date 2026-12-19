import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {QIMEN_NATAL_GANZHI} from '../src/qimenNatal.js';
import {jobPlainReview} from '../src/qimenJobPlainReview.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
const form={asker:'求职逐项白话测试',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问文职工作',deadline:'2027-12-31'};
const report=(date='2026-01-02T06:00',extra={})=>makeQimenReport(castQimen(date),{...form,...extra});

test('1080盘各观察方式的三条路径逐项翻译已保存条件，待核不取反，共用身份不重复列项',()=>{
 const seen=new Set();let shared=0;
 for(const [i,f] of fixtures.fixtures.entries()){
  const q=report(f.input,{natalGz:QIMEN_NATAL_GANZHI[i%60]}).questions[0],review=q.plainAnswer.jobReview;
  assert(review);assert.equal(review.outcome,null);
  for(const path of review.paths){
   const saved=q.reasoning.synthesis.paths.find(p=>p.roleId===path.roleId);
   if(saved.sharedWith){assert.equal(path.sharedWith,'self');assert.deepEqual(path.routes,[]);shared++;continue;}
   assert.equal(path.routes.length,3);
   for(const route of path.routes){
    const original=saved.routes.find(r=>r.id===route.id);assert.equal(route.met,original.met);
    for(const item of route.items){
     const p=original.parts.find(p=>p.id===item.id);assert.equal(item.met,p.met);seen.add(String(item.met));
     assert.deepEqual(item.facts,p.facts);assert.notEqual(item.facts,p.facts);
     if(item.met===null)assert.equal(item.status,'尚待核定');
     assert.doesNotMatch(item.label+item.explanation,/旺相|日干|年命|旬空|天乙|门迫|十二长生/);
    }
    if(route.id==='adverse')assert.equal(route.items.find(p=>p.id==='own-unfavourable').met,null);
   }
  }
 }
 assert.deepEqual([...seen].sort(),['false','null','true']);assert(shared>0);
 const issued=report('2024-12-24T22:00').questions[0];assert.equal(issued.ruleAssessment.issued,true);
 assert(issued.plainAnswer.jobReview.paths[0].routes.find(r=>r.id==='smooth').items.every(i=>i.met===true));
});

test('缺旧字段、重复或未知条件不补造；按条件身份读取而非依靠数组顺序',()=>{
 const reasoning=report().questions[0].reasoning,baseline=jobPlainReview(reasoning),before=JSON.stringify(reasoning);
 const reordered=structuredClone(reasoning);reordered.synthesis.paths[0].routes.reverse();for(const r of reordered.synthesis.paths[0].routes)r.parts.reverse();
 assert.deepEqual(jobPlainReview(reordered),baseline);assert.equal(JSON.stringify(reasoning),before);
 for(const mutate of [r=>delete r.synthesis,r=>r.synthesis.paths[0].routes.pop(),r=>{r.synthesis.paths[0].routes[0].parts[0].met=undefined;},r=>{r.synthesis.paths[0].routes[0].parts[1].id='identity';},r=>r.synthesis.paths.push(structuredClone(r.synthesis.paths[0]))]){
  const r=structuredClone(reasoning);mutate(r);assert.equal(jobPlainReview(r),null);
 }
});

test('具体环节、成功标准冲突、相反目标、时间和已知结果不混入总体求职条件说明',()=>{
 const stage='能否收到书面录用？';const r=report(undefined,{questions:form.questions+'\n'+stage});
 assert(r.questions[0].plainAnswer.jobReview);assert(!r.questions[1].plainAnswer.jobReview);
 for(const extra of [{success:'取得其他工作'},{success:'月底前取得所问工作'},{success:'收到书面录用通知'},{situation:'已经收到录用通知'},{questions:'何时取得这份工作？'},{questions:'会不会不被录用？'}])assert(!report(undefined,extra).questions[0].plainAnswer.jobReview,JSON.stringify(extra));
 const second='能否取得这个岗位？',split=report(undefined,{questions:form.questions+'\n'+second,questionCriteria:[{index:2,question:second,success:'收到书面录用通知'}]});
 assert(split.questions[0].plainAnswer.jobReview);assert(!split.questions[1].plainAnswer.jobReview);
});

test('白话逐项说明独立保存并参与封存，导出只读快照，旧档和遮蔽包不补造说明',async()=>{
 const r=report(),review=structuredClone(r.questions[0].plainAnswer.jobReview);
 r.questions[0].reasoning.synthesis.paths[0].routes[0].parts[0].facts[0]='changed';assert.deepEqual(r.questions[0].plainAnswer.jobReview,review);
 let md=qimenMarkdown(r);assert(md.includes(review.title));for(const p of review.paths)for(const t of p.routes)for(const i of t.items)assert(md.includes(i.explanation));
 const old=structuredClone(r);delete old.questions[0].plainAnswer.jobReview;const before=JSON.stringify(old);assert(!qimenMarkdown(old).includes(review.title));assert.equal(JSON.stringify(old),before);
 const sealed=await sealQimenRecord({id:'job-plain-review',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}});
 assert.equal((await verifyQimenRecord(sealed)).status,'valid');assert.doesNotMatch(JSON.stringify(await buildResultMaskedPacket([sealed])),/jobReview|GY-QM-JOB-PLAIN-REVIEW|逐项看判断条件/);
 sealed.report.questions[0].plainAnswer.jobReview.paths[0].routes[0].items[0].met=false;assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
