import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {analyzeRoleVoidTiming} from '../src/qimenRoleVoidTiming.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'应期对象核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',deadline:'2026-12-31',success:'只核条件，不作预测',questions:'何时取得这份工作？\n何时收到书面录用？\n能否取得这份工作？'};
test('原书191—192页：开门巽四辰巳空与本人坎一非空分开，不以值符宫代替工作宫',()=>{
 const c=castQimen('1996-02-09T18:00'),s=buildModernStudy(c,form),v=s.timing.roleVoid;
 assert.equal(c.voids,'辰巳');assert.equal(c.chief.starTarget,8);assert.equal(s.timing.chief.voidCoverage,'none');
 const work=v.groups.find(g=>g.roleIds.includes('work')),self=v.groups.find(g=>g.roleIds.includes('self'));
 assert.equal(work.palace,4);assert.equal(work.coverage,'full');assert.deepEqual(work.routes.map(r=>r.candidates),[['辰','巳'],['戌','亥']]);assert.equal(self.coverage,'none');assert.deepEqual(self.routes,[]);
 assert.equal(v.selectedRole,null);assert.equal(v.computedDate,null);assert(s.timing.gates.some(g=>g.id==='TIMING-ROLE-VOID-OBJECT'));
});
test('1080盘×三类取用：仅取各宫实际空支，部分支不扩大、候选不转日期或互相拼接',()=>{
 let partial=0,full=0,none=0;
 const opposite={子:'午',丑:'未',寅:'申',卯:'酉',辰:'戌',巳:'亥',午:'子',未:'丑',申:'寅',酉:'卯',戌:'辰',亥:'巳'};
 for(const f of external.fixtures)for(const [category,methodCase]of [['求职','civil-job-self'],['回款','debt-collection'],['合作','joint-business']]){
  const c=castQimen(f.input),before=JSON.stringify(c),s=buildModernStudy(c,{...form,category,methodCase}),v=s.timing.roleVoid;
  assert.equal(new Set(v.groups.map(g=>g.palace)).size,v.groups.length);assert.equal(v.computedDate,null);assert.equal(v.unit,null);assert.equal(v.selectedMethod,null);
  for(const g of v.groups){const expected=[...c.cells[g.palace].branches].filter(b=>c.voids.includes(b));assert.deepEqual(g.voidBranches,expected);if(g.coverage==='partial'){partial++;assert.equal(g.voidBranches.length,1);assert.equal(g.branches.length,2);}else if(g.coverage==='full')full++;else none++;
   assert.deepEqual(g.routes.length?g.routes[0].candidates:[],expected);if(expected.length)assert.deepEqual(g.routes[1].candidates,expected.map(b=>opposite[b]));assert(g.routes.every(r=>r.adopted===false));
  }
  assert.equal(JSON.stringify(c),before);
 }
 assert(partial&&full&&none);
});
test('同宫角色共享一组，改变判断期限不改变对象与条件候选，不把本命信息混作旬空',()=>{
 const c=castQimen('2026-01-02T06:00'),s=buildModernStudy(c,{...form,natalGz:'丙寅'}),v=s.timing.roleVoid;
 assert(v.groups.some(g=>g.roleIds.includes('self')&&g.roleIds.includes('natal')));
 const other=buildModernStudy(c,{...form,natalGz:'丙寅',deadline:'2027-12-31'}).timing.roleVoid;assert.deepEqual(v,other);
 assert.throws(()=>analyzeRoleVoidTiming(c,[{id:'invalid',palace:5}]),/明确外宫/);
});
test('逐题范围：纯时间保留对象核对，书面环节不套用，总体结果题不塞应期',()=>{
 const r=makeQimenReport(castQimen('1996-02-09T18:00'),form);assert(r.questions[0].reasoning.timing.roleVoid);assert(!r.questions[1].reasoning.timing.roleVoid);assert(!r.questions[2].reasoning.timing);
 assert(r.questions[0].plainAnswer.observations.some(o=>o.evidenceIds.includes('SQ-ROLE-VOID-TIMING')));assert.equal(r.questions[1].plainAnswer.observations.length,0);
 const stored=r.questions[0].reasoning.timing.roleVoid;r.modernStudy.timing.roleVoid.groups[0].fact='changed';assert.doesNotMatch(JSON.stringify(stored),/changed/);
});
test('原问对象条件可导出和封存；遮蔽包不带原候选，旧字段缺失不补算',async()=>{
 const r=makeQimenReport(castQimen('1996-02-09T18:00'),form),md=qimenMarkdown(r);assert.match(md,/SQ-ROLE-VOID-TIMING 正文147、148、192页/);assert.match(md,/若采用填实法：辰、巳/);assert.match(md,/若采用冲实法：戌、亥/);
 const old=structuredClone(r);delete old.modernStudy.timing.roleVoid;for(const q of old.questions)if(q.reasoning.timing)delete q.reasoning.timing.roleVoid;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-ROLE-VOID-TIMING-0.1/);
 const record=await sealQimenRecord({id:'role-void',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-ROLE-VOID-TIMING-0.1|"roleVoid"|"selectedRole"/);assert(packet.cases[0].chart.cells[4].voidBranches.length);
 record.report.questions[0].reasoning.timing.roleVoid.groups[0].coverage='full';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
