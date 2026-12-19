import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'路径核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',deadline:'2026-12-31',questions:'能否取得这份工作？\n何时取得这份工作？\n能否收到书面录用？',success:'仅核逻辑前提，不作预测'};
const route=(s,id,role='self')=>s.reading.synthesis.paths.find(p=>p.roleId===role).routes.find(r=>r.id===id);
test('1080日期盘：支持路径失败不倒推本人不利，冲与克的分项分别核对',()=>{
 let controls=0,effort=0,failed=0;
 for(const f of external.fixtures){const chart=castQimen(f.input),before=JSON.stringify(chart),s=buildModernStudy(chart,form),rel=s.relations[0],a=route(s,'adverse'),e=route(s,'effort');
  const conflict=rel.kind==='controls'||rel.opposition.adopted===true?true:rel.opposition.adopted===false?false:null;
  assert.equal(a.met,conflict===false?false:null);assert.equal(a.parts[0].met,null);assert.equal(a.parts[1].met,conflict);
  if(rel.kind==='controls')controls++;if(rel.kind==='controlled-by')effort++;
  assert.equal(e.parts[0].met,rel.kind==='controlled-by');assert.equal(e.parts[1].met,null);assert.equal(e.met,rel.kind==='controlled-by'?null:false);
  assert.equal(!!e.conditionalReading,rel.kind==='controlled-by');
  assert.equal(e.parts[1].conditionKind,'real-world-condition');
  if(e.conditionalReading){assert.equal(e.conditionalReading.conditionFulfilled,null);assert.equal(e.conditionalReading.eventOutcome,null);assert.match(e.note,/努力充分程度/);}
  if(route(s,'smooth').met===false)failed++;
  assert.equal(s.reading.synthesis.outcome,null);assert.equal(s.reading.synthesis.prediction,false);assert.equal(JSON.stringify(chart),before);
 }
 assert(controls&&effort&&failed,'Fixture sweep must include both control directions and incomplete support');
});
test('同干同宫的年命不重复列三条路径；不同位置分别保留且不投票',()=>{
 const same=buildModernStudy(castQimen('2026-01-02T06:00'),{...form,natalGz:'丙寅'}).reading.synthesis;
 assert.equal(same.paths[1].sharedWith,'self');assert.deepEqual(same.paths[1].routes,[]);
 const different=buildModernStudy(castQimen('2026-01-02T06:00'),{...form,natalGz:'甲寅'}).reading.synthesis;
 assert(different.paths.every(p=>p.routes.length===3));assert.match(different.boundary,/不计票/);
});
test('悖格例外和门迫随路径保留，不由正项抵消；纯应期和书面环节不套用三条路径',()=>{
 const r=makeQimenReport(castQimen('2026-01-05T04:00'),{...form,natalGz:'甲子'});
 assert(r.questions[0].reasoning.synthesis);assert(!r.questions[1].reasoning.synthesis);assert(!r.questions[2].reasoning.synthesis);
 const cautions=r.modernStudy.reading.synthesis.paths.flatMap(p=>p.cautions||[]).join('；');assert.match(cautions,/原书例外/);
 const pressured=buildModernStudy(castQimen('2026-01-02T06:00'),form);assert.match(pressured.reading.synthesis.paths[0].cautions.join('；'),/门迫/);
 r.modernStudy.reading.synthesis.paths[0].routes[0].parts[0].facts[0]='changed';assert.doesNotMatch(JSON.stringify(r.questions[0].reasoning.synthesis),/changed/);
 assert.match(qimenMarkdown(r),/工作宫克本人宫和本条方位对冲均未对应|本局已对应工作宫克本人观察宫/);
});
test('封存覆盖新路径；遮蔽包不泄露综合信息；旧报告不补造路径',async()=>{
 const r=makeQimenReport(castQimen('2026-01-02T06:00'),form),old=structuredClone(r);
 delete old.modernStudy.reading.synthesis;for(const q of old.questions)delete q.reasoning.synthesis;
 assert.doesNotMatch(qimenMarkdown(old),/GY-QM-JOB-SYNTHESIS/);
 const record=await sealQimenRecord({id:'job-paths',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}});
 assert.equal((await verifyQimenRecord(record)).status,'valid');
 const packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-JOB-SYNTHESIS|own-unfavourable|self-controls-work/);
 record.report.questions[0].reasoning.synthesis.paths[0].routes[2].parts[0].met=true;
 assert.equal((await verifyQimenRecord(record)).status,'invalid');
});

