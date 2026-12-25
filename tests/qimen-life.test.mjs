import test from 'node:test';
import assert from 'node:assert/strict';
import {lifeTopics} from '../src/data/qimenLife.js';
import {lifeCase} from '../src/qimenLife.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord,appendQimenFeedback} from '../src/qimenAudit.js';
import {buildResultMaskedPacket,prepareQimenImport,reviewReadiness} from '../src/qimenValidation.js';
import {qimenEventFingerprint} from '../src/qimenQuestionCriteria.js';

const form = (topic='job', step='offer', evidence='unknown') => ({
  ...lifeCase(topic,step,'事项 A','记录原话',evidence),deadline:'2027-05-01'
});
const build = (input=form(),date='2026-05-02T16:20') => makeQimenReport(castQimen(date),input);

test('逐场景覆盖，问题、标准、行动和检查点能从原报告直接导出，生活解读不登记预测',()=>{
  const questions=new Set();
  for (const t of lifeTopics) for (const s of t.steps) {
    const r=build(form(t.id,s.id)),q=r.questions[0],md=qimenMarkdown(r);
    assert.equal(questions.has(q.question),false);
    questions.add(q.question);
    assert.equal(q.successCriterion,s.success);
    assert.equal(q.ruleAssessment.issued,false);
    assert.equal(q.plainAnswer.confidence,null);
    assert.equal(q.plainAnswer.outcome,null);
    assert.equal(r.life.actions.length,3);
    for(const text of [r.life.checkpoint,r.life.reading.lens,r.life.reading.meaning,...r.life.reading.prompts,r.life.evidenceNote,s.success,s.action,s.message,s.fallback]){
      assert.ok(text && md.includes(text),s.id);
    }
  }
  assert.ok(questions.size>=21);
});

test('同盘不同阶段不混用建议，改变答复证据不改盘面、原目标或事件身份',()=>{
  const a=build(form('job','offer','verbal')),b=build(form('job','offer','written')),c=build(form('job','start'));
  assert.deepEqual(a.chart,b.chart);
  assert.equal(qimenEventFingerprint(a.caseInfo),qimenEventFingerprint(b.caseInfo));
  assert.notEqual(qimenEventFingerprint(a.caseInfo),qimenEventFingerprint(c.caseInfo));
  assert.match(a.life.evidenceNote,/口头/);
  assert.match(b.life.evidenceNote,/书面/);
  assert.match(c.life.checkpoint,/报到/);
  assert.doesNotMatch(JSON.stringify(c.life),/面试评价/);
  assert.throws(()=>build({...form(),questions:'他还会联系我吗？'}),/不一致/);
  assert.throws(()=>build({...form(),success:'收到口头意向'}),/不一致/);
  assert.throws(()=>build({...form(),purpose:'前瞻观察'}),/不一致/);
  assert.throws(()=>lifeCase('job','deposit','A'),/重新选择/);
  assert.throws(()=>lifeCase('job','offer','  '),/代称/);
  assert.throws(()=>form('job','offer','x'),/答复/);
});

test('真实盘面逐一核对八门、六种生克方向、甲遁、寄干、门迫、旬空与伏反吟',()=>{
  const doors=new Set(),meanings=new Set(),seen=new Set();
  for(let i=0;i<120;i++){
    const date=new Date(Date.UTC(2026,0,1,i*2)).toISOString().slice(0,16);
    const r=build(form(),date),v=r.life.reading,c=r.chart.cells[v.hourPalace];
    assert.equal(v.dayPalace,r.selection.dayPalaces[0]);
    assert.equal(v.hourPalace,r.selection.hourPalaces[0]);
    assert.equal(v.relation,r.relation);
    assert.ok(v.lens.includes(c.door+'门'));
    assert.equal(v.notes.some(n=>n.includes('门迫')),c.flags.includes('门迫'));
    assert.equal(v.notes.some(n=>n.includes('旬空')),!!c.voidBranches.length);
    assert.equal(v.notes.some(n=>n.includes('伏吟')),r.chart.doorFuyin);
    assert.equal(v.notes.some(n=>n.includes('反吟')),r.chart.doorFanyin);
    if(c.heavenExtra===r.selection.hourStem){assert.match(v.hour,/随禽寄干/);seen.add('寄');}
    if(r.chart.hourGz[0]==='甲'){assert.ok(v.hour.includes('甲遁'+r.chart.hidden));seen.add('甲');}
    doors.add(c.door);meanings.add(v.meaning);
  }
  assert.equal(doors.size,8);assert.equal(meanings.size,6);assert.equal(seen.size,2);
});

test('交节分钟不选边，不展示暂定盘象意；已知秒数可以解读',()=>{
  const r=build(form(),'1997-08-23T10:19');
  assert.match(r.life.reading.paused,/交节/);
  assert.equal(r.life.reading.lens,undefined);
  assert.equal(r.life.reading.first,undefined);
  assert.match(qimenMarkdown(r),/暂不解读/);
  assert.ok(build(form(),'1997-08-23T10:19:00').life.reading.lens);
});

test('生活解读封存、回访、重导入与遮蔽，旧格式不补写',async()=>{
  const report=build(form('rent','deposit'));
  const record=await sealQimenRecord({id:'life',report});
  const next=await appendQimenFeedback(record,{result:'未到期',timing:'未核实',actual:'已经补交资料'});
  const {records:[saved]}=await prepareQimenImport(JSON.stringify({schema:3,records:[next]}));
  assert.equal((await verifyQimenRecord(saved)).status,'valid');
  assert.deepEqual(saved.report.life,record.report.life);
  assert.equal(reviewReadiness(saved).predictionCount,0);
  const masked=JSON.stringify(await buildResultMaskedPacket([saved]));
  assert.ok(!masked.includes(report.life.reading.lens)&&!masked.includes('已经补交资料'));
  saved.report.life.reading.lens='篡改';
  assert.equal((await verifyQimenRecord(saved)).status,'invalid');
  const {life,...old}=form();
  const legacy=build(old);
  assert.equal(legacy.life,undefined);
  assert.doesNotMatch(qimenMarkdown(legacy),/GY-QM-LIFE/);
});
