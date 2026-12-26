import test from 'node:test';
import assert from 'node:assert/strict';
import {lifeTopics} from '../src/data/qimenLife.js';
import {lifeChoices} from '../src/data/qimenLifeChoices.js';
import {lifeCase,lifeLines} from '../src/qimenLife.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {qimenEventFingerprint} from '../src/qimenQuestionCriteria.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {prepareQimenImport,buildResultMaskedPacket} from '../src/qimenValidation.js';

const form = (topic,step,condition,evidence='written') => ({
  ...lifeCase(topic,step,'代称','个人备注',evidence,{condition,originalQuestion:' 我的原问题？ '}),
  deadline:'2027-05-01'
});
const build = (input,date='2026-05-02T16:20') => makeQimenReport(castQimen(date),input);

test('每个生活节点可分别选择两种已知情况或暂不选择，事实决定行动，不改变盘面和核对标准',()=>{
  const ids=lifeTopics.flatMap(t=>t.steps.map(s=>s.id));
  assert.ok(ids.length>=25);
  assert.deepEqual(ids.sort(),Object.keys(lifeChoices).sort());
  for(const t of lifeTopics) for(const s of t.steps){
    const fork=lifeChoices[s.id];
    const reference=build(form(t.id,s.id,'unknown'));
    assert.equal(reference.life.actions[0].text,s.action);
    assert.ok(reference.life.decision.review.question);
    assert.equal(new Set(reference.life.decision.review.labels).size,5);
    assert.equal(reference.life.decision.review.labels[4],'目前无法核实');
    assert.equal(reference.life.decision.alternatives.length,2);
    assert.notEqual(fork.yes.action,fork.no.action);
    assert.notEqual(fork.yes.message,fork.no.message);
    for(const condition of ['yes','no']) {
      const r=build(form(t.id,s.id,condition));
      const {actions,decision}=r.life;
      const text=qimenMarkdown(r),selected=fork[condition];
      assert.equal(r.caseInfo.life.originalQuestion,'我的原问题？');
      assert.equal(r.caseInfo.success,s.success);
      assert.equal(qimenEventFingerprint(r.caseInfo),qimenEventFingerprint(reference.caseInfo));
      assert.deepEqual(r.chart,reference.chart);
      assert.equal(actions[0].text,selected.action);
      assert.equal(actions[1].text,selected.message);
      assert.equal(decision.answer,selected.label);
      assert.equal(decision.revisit,fork.revisit);
      assert.equal(r.questions[0].ruleAssessment.issued,false);
      assert.equal(r.questions[0].plainAnswer.outcome,null);
      for(const needle of ['我的原问题？',fork.question,selected.action,selected.message,fork.revisit]){
        assert.ok(text.includes(needle),s.id+': '+needle);
      }
      if(!r.life.reading.paused) {
        assert.equal(decision.alternatives.length,1);
        assert.equal(decision.alternatives[0].action,fork[condition==='yes'?'no':'yes'].action);
        assert.ok(r.life.reading.bridge.includes(s.focus));
      }
    }
  }
});

test('同一问题与条件的现实核对不随盘改变，盘面提示引用实际宫门与限制，跨交节分钟暂停',()=>{
  const data=form('rent','deposit','yes');
  const a=build(data),b=build(data,'2026-04-01T01:11'),c=build(data,'1997-08-23T10:19');
  assert.deepEqual(a.life.actions,b.life.actions);
  assert.deepEqual(a.life.decision,c.life.decision);
  assert.match(a.life.reading.bridge,/同在艮八宫，临杜门.*交接记录与扣款依据.*门迫/);
  assert.match(b.life.reading.bridge,/时干在兑七宫，临景门.*门迫/);
  assert.match(b.life.reading.notes.join(''),/酉支逢时旬空/);
  assert.equal(c.life.reading.bridge,undefined);
  assert.match(c.life.reading.paused,/交节/);
  assert.throws(()=>form('job','offer','invalid'),/具体情况/);
  assert.throws(()=>lifeCase('job','offer','甲','','unknown',{originalQuestion:'一'.repeat(801)}),/800/);
  assert.throws(()=>build({...data,life:{...data.life,condition:'no'}}),/不一致/);
});

test('明确拒绝联系、未达成共识和设备危险时，保留安全路径，暂停象意和相反建议',()=>{
  for(const step of ['talk','agree']){
    const r=build(form('relation',step,'no','verbal')).life;
    assert.match(r.actions[0].text,/暂停/);
    assert.equal(r.actions[1].label,'先问自己');
    assert.equal(r.decision.alternatives.length,0);
    assert.match(r.reading.paused,/尊重/);
    assert.equal(r.reading.bridge,undefined);
    assert.doesNotMatch(JSON.stringify(r),/请对方确认/);
  }
  const r=build(form('life','repair','yes')).life;
  assert.equal(r.decision.alternatives.length,0);
  assert.match(r.actions[0].text,/停止使用/);
  assert.match(r.reading.paused,/专业人员/);
  assert.equal(r.reading.first,undefined);
});

test('问题原话与分支一同封存，遮蔽包不带建议与原话，回看旧报告不补写新内容',async()=>{
  const report=build(form('work','mentor','no'));
  const record=await sealQimenRecord({id:'life-choices',report});
  const {records:[saved]}=await prepareQimenImport(JSON.stringify({schema:3,records:[record]}));
  assert.equal((await verifyQimenRecord(saved)).status,'valid');
  assert.deepEqual(saved.report.life,record.report.life);
  const masked=JSON.stringify(await buildResultMaskedPacket([saved]));
  assert.ok(!masked.includes(report.life.decision.revisit)&&!masked.includes('我的原问题？'));
  saved.report.caseInfo.life.originalQuestion='修改';
  assert.equal((await verifyQimenRecord(saved)).status,'invalid');
  delete report.caseInfo.life.originalQuestion;
  delete report.life.decision;
  delete report.life.reading.bridge;
  const archived=lifeLines(report).join('\n');
  assert.ok(archived.includes(report.life.reading.lens));
  assert.doesNotMatch(archived,/换一种情况|原问题 · |undefined/);
});

test('休门本可留意答复，已有书面证据时优先读原文；门迫和旬空并见时保留两种限制',()=>{
  const wait=build(form('job','offer','unknown','pending'),'2026-05-01T16:20');
  const recorded=build(form('job','offer','unknown','written'),'2026-05-01T16:20');
  assert.deepEqual(wait.chart,recorded.chart);
  assert.equal(wait.life.reading.first,'message');
  assert.equal(recorded.life.reading.first,'action');
  assert.match(recorded.life.reading.bridge,/休门.*已有可查记录，先读原文/);
  const limits=build(form('rent','deposit','yes'),'2026-04-01T01:11');
  assert.match(limits.life.reading.bridge,/门迫.*酉支逢时旬空/);
});
