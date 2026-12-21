import test from 'node:test';
import assert from 'node:assert/strict';
import { birthDefaults, birthRecord } from '../src/ziweiHistory.js';
import { supplementalBrightness } from '../src/data/ziweiSupplementalBrightness.js';
import { buildProfessionalChart, normalizeProfessionalChart, professionalPeriods } from '../src/ziweiProfessionalChart.js';
import { natalEngine } from '../src/ziweiEngine.js';
import { reviewReadingChart } from '../src/ziweiReadingLens.js';
import { palaceReading } from '../src/ziweiPlainReading.js';
import { chartSummary } from '../src/ziweiPrivateFacts.js';

const input = { ...birthDefaults(), date: '1990-06-15', time: '12:00', gender: '男', longitude: 116.4074 };
const build = form => buildProfessionalChart(form).candidates[0];

test('地支从子起。保留缺项、原值及闲地，重排不改动引擎数据', () => {
  assert.equal(supplementalBrightness('红鸾', 0), '庙');
  assert.equal(supplementalBrightness('左辅', 11), '闲');
  assert.equal(supplementalBrightness('地劫', 11), '陷');
  assert.equal(supplementalBrightness('华盖', 0), '');
  assert.equal(supplementalBrightness('年解', 8), '');
  assert.equal(supplementalBrightness('天马', -1), '');
  const raw = natalEngine(build(input).options).toJSON();
  const west = raw.palaces.find(p => p.earthlyBranch === '酉');
  west.adjectiveStars.find(s => s.name === '红鸾').brightness = '平';
  const snapshot = structuredClone(raw);
  const result = normalizeProfessionalChart(raw);
  assert.equal(result.palaces.find(p => p.branch === '酉').adjectiveStars.find(s => s.name === '红鸾').brightness, '平');
  assert.deepEqual(raw, snapshot);
  assert.throws(() => build({...input, brightnessTable: 'unknown'}), /亮度表/);
});

test('两种安星算法跨十二地支，补齐十四辅煞，不改主星、宫位、四化和运限', () => {
  for (let i = 0; i < 12; i++) {
    const form = {...input, date: (1980+i)+'-06-15', time: String(i*2).padStart(2,'0')+':15', algorithm:i%2?'default':'zhongzhou'};
    const base = build({...form, brightnessTable:'iztro'});
    const full = build(form);
    assert.deepEqual(full.chart.majorStars,base.chart.majorStars);
    assert.equal(base.chart.supportStars.filter(s=>s.brightness).length,6);
    assert.equal(full.chart.supportStars.filter(s=>s.brightness).length,14);
    const placement = c => c.chart.palaces.map(p => [p.ganzhi,p.name,...[...p.supportStars,...p.adjectiveStars].map(s=>[s.name,s.mutagen])]);
    assert.deepEqual(placement(full),placement(base));
    assert.deepEqual(professionalPeriods(base,'2027-07-01'),professionalPeriods(full,'2027-07-01'));
    for (const original of base.chart.supportStars.filter(s=>s.brightness)) {
      assert.deepEqual(full.chart.supportStars.find(s=>s.name===original.name),original);
    }
  }
});

test('口径随历史记录复原，盘面、本地阅读及 AI 摘要取同一份亮度', () => {
  for (const brightnessTable of ['extended','iztro']) {
    const form = {...input,brightnessTable};
    const c = build(birthRecord(form,build(form).id,'测试').form);
    assert.equal(c.chart.brightnessTable,brightnessTable);
    assert.equal(reviewReadingChart(c).status,'ready');
    const extended = brightnessTable==='extended';
    const p = c.chart.palaces.find(p=>p.branch==='申');
    const left = palaceReading(c.chart,p).stars.find(s=>s.name==='左辅');
    assert.equal(left.level||'',extended?'平':'');
    const {facts} = chartSummary(c,{},'palace','','general',p);
    for(const text of ['左辅（平）','天马（旺）','红鸾（旺）','华盖（平）','封诰（闲）']) {
      assert.equal(facts.includes(text),extended,text);
    }
    assert.ok(facts.includes('文昌（庙）'));
    assert.ok(!facts.includes('天厨（'));
  }
});
