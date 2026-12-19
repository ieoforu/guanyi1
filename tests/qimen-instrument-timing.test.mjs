import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {analyzeQimenTiming} from '../src/qimenTiming.js';
import {analyzeInstrumentTiming} from '../src/qimenInstrumentTiming.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const timing=(date,deadline='2026-12-31')=>analyzeQimenTiming(castQimen(date),[],deadline);
const form={asker:'六仪后续核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',deadline:'2026-12-31',success:'只核取法条件，不作预测',questions:'何时取得这份工作？\n何时收到书面录用？\n能否取得这份工作？'};
test('逢合取的是所带支的冲支，不误取宫支的冲支；逢冲取本仪合支',()=>{
 const clear=timing('2026-01-01T02:00').instrumentTiming,g=clear.objects.find(o=>o.instrument==='癸');assert.equal(clear.prerequisite.met,true);assert.equal(g.branch,'寅');assert.equal(g.palace,6);assert.deepEqual(g.checks.find(c=>c.kind==='combine').relatedBranches,['亥']);assert.deepEqual(g.checks.find(c=>c.kind==='combine').candidates,['申']);assert.notDeepEqual(g.checks.find(c=>c.kind==='combine').candidates,['巳']);
 const p=timing('2026-01-01T20:00').instrumentTiming,w=p.objects.find(o=>o.instrument==='戊'),r=p.objects.find(o=>o.instrument==='壬');assert.equal(w.palace,8);assert.deepEqual(w.checks.find(c=>c.kind==='combine').relatedBranches,['丑']);assert.deepEqual(w.checks.find(c=>c.kind==='combine').candidates,['午']);assert.deepEqual(r.checks.find(c=>c.kind==='clash').relatedBranches,['戌']);assert.deepEqual(r.checks.find(c=>c.kind==='clash').candidates,['酉']);
});
test('首层触发阻止后续采用，部分空不作为无空；寄干独立保留身份与待核前提',()=>{
 const blocked=timing('2026-01-01T00:00').instrumentTiming;assert.equal(blocked.prerequisite.met,false);assert(blocked.objects.every(o=>o.prerequisiteMet===false&&!o.adopted));
 const partial=timing('2026-01-01T20:00').instrumentTiming;assert.equal(partial.prerequisite.status,'partial-void-pending');assert.equal(partial.prerequisite.met,null);assert(partial.objects.every(o=>o.prerequisiteMet===null));assert(partial.objects.some(o=>o.hosted&&o.instrument==='己'&&o.palace===4));
 const clear=timing('2026-01-01T02:00').instrumentTiming,hosted=clear.objects.find(o=>o.hosted);assert.equal(hosted.instrument,'己');assert.equal(hosted.prerequisiteMet,null);assert(clear.objects.filter(o=>!o.hosted).every(o=>o.prerequisiteMet===true));
});
test('星门后续条件逐仪核对，不因另一仪有冲合就统一关闭或开启',()=>{
 const t=timing('2026-01-01T02:00').instrumentTiming,g=t.objects.find(o=>o.instrument==='癸'),w=t.objects.find(o=>o.instrument==='戊');assert.equal(g.starDoor.localPrerequisiteMet,false);assert.equal(w.starDoor.localPrerequisiteMet,true);assert(t.objects.every(o=>!o.starDoor.adopted&&!o.adopted));assert.equal(t.selectedInstrument,null);assert.equal(t.selectedObject,null);assert.equal(t.computedDate,null);assert.equal(t.unit,null);
});
test('1080实际日期盘：六甲主寄唯一、前后取法三态、两种冲合分支均覆盖且不改盘',()=>{
 const identities={戊:'甲子',己:'甲戌',庚:'甲申',辛:'甲午',壬:'甲辰',癸:'甲寅'},counts={};let clash=0,combine=0,hosted=0;
 for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),t=analyzeQimenTiming(c,[],'2026-12-31'),v=t.instrumentTiming;assert.equal(JSON.stringify(c),before);assert.equal(v.objects.length,6);assert.equal(new Set(v.objects.map(o=>o.instrument)).size,6);counts[v.prerequisite.status]=(counts[v.prerequisite.status]||0)+1;
  for(const o of v.objects){assert.equal(o.xun,identities[o.instrument]);assert.equal(o.branch,o.xun[1]);assert.equal(c.cells[o.palace][o.hosted?'heavenExtra':'heaven'],o.instrument);assert.deepEqual(o.branches,[...c.cells[o.palace].branches]);if(o.hosted)hosted++;for(const x of o.checks)if(x.met){if(x.kind==='clash')clash++;else combine++;assert(x.relatedBranches.every(b=>o.branches.includes(b)));}assert.equal(o.starDoor.localPrerequisiteMet,o.checks.every(x=>!x.met));assert.equal(o.adopted,false);}
  assert.equal(t.selectedMethod,null);assert.equal(t.computedDate,null);
 }
 assert.deepEqual(counts,{'chief-route-present':380,'chief-checks-clear':620,'partial-void-pending':80});assert(clash>0&&combine>0&&hosted>0);
});
test('期限不影响仪身份、关系或前序条件；缺首层核对或六仪位置不唯一停止而非猜测',()=>{
 const a=timing('2026-01-01T02:00','2026-02-01'),b=timing('2026-01-01T02:00','2027-12-31');assert.deepEqual(a.instrumentTiming,b.instrumentTiming);
 assert.throws(()=>analyzeInstrumentTiming(castQimen('2026-01-01T02:00'),[]),/缺少值符/);
 const c=castQimen('2026-01-01T02:00');c.cells[1].heaven=c.cells[3].heaven;assert.throws(()=>analyzeInstrumentTiming(c,a.checks),/不能唯一确定/);
});
test('只有范围已核的时间题带本栏，快照独立封存导出，旧档不补与遮蔽包不泄露',async()=>{
 const r=makeQimenReport(castQimen('2026-01-01T02:00'),form),v=r.modernStudy.timing.instrumentTiming;assert.equal(r.reportVersion,'GY-QM-REPORT-0.2.68');assert(r.questions[0].reasoning.timing.instrumentTiming);assert(!r.questions[1].reasoning.timing.instrumentTiming);assert(!r.questions[2].reasoning.timing);assert.notEqual(r.questions[0].reasoning.timing.instrumentTiming,v);assert.match(qimenMarkdown(r),/SQ-INSTRUMENT-TIMING 正文146、147、148页/);
 const old=structuredClone(r);delete old.modernStudy.timing.instrumentTiming;delete old.questions[0].reasoning.timing.instrumentTiming;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-INSTRUMENT-TIMING/);
 const record=await sealQimenRecord({id:'instrument-timing',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-INSTRUMENT-TIMING|chief-checks-clear|partial-void-pending/);
 record.report.questions[0].reasoning.timing.instrumentTiming.selectedInstrument='癸';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
