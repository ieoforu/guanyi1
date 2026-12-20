import test from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {natalReading,palaceReading,periodReading,decadeTimeline} from '../src/ziweiPlainReading.js';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';
import {support} from '../src/data/ziweiPlainStars.js';
import {domains,supportScenes,combinations,changeScenes} from '../src/data/ziweiReadingScenes.js';

const form={...birthDefaults(),date:'1990-06-15',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101};
const c=buildProfessionalChart(form).candidates[0];
const q=professionalPeriods(c,'2026-07-01');
const palace=name=>c.chart.palaces.find(p=>p.name===name);

test('分宫场景、主星配对和本盘采用的四化表都有独立文字',()=>{
  const scenes=Object.keys(support).flatMap(s=>ZIWEI_PALACE_NAMES.map(n=>supportScenes[s][n]));
  assert.ok(scenes.every(line=>line?.length>=8));
  assert.equal(new Set(scenes).size,168);
  assert.ok(ZIWEI_PALACE_NAMES.every(n=>domains[n]?.length===2));
  assert.equal(Object.keys(combinations).length,24);
  for(const key in combinations)assert.equal(key,[key.slice(0,2),key.slice(2)].sort().join(''));
  for(const stars of Object.values(c.options.config.mutagens)){
    stars.forEach((s,i)=>assert.ok(changeScenes[s+'禄权科忌'[i]],s));
  }
});

test('庙与不得地同读，主辅煞与借星分开，三方组合带出限制',()=>{
  const me=palaceReading(c.chart,palace('命宫'));
  assert.deepEqual(me.stars.map(s=>s.category),['主星','主星','辅星']);
  assert.match(me.blend.join(''),/太阴（庙）化科.*太阳（不）化禄/);
  assert.ok(me.blend.includes(combinations.太阳太阴));
  const money=palaceReading(c.chart,palace('财帛'));
  assert.deepEqual(money.stars.map(s=>s.category),['辅星','煞星']);
  assert.equal(money.reference.length,2);
  assert.match(money.reference.join(''),/天机.*巨门/);
  assert.match(money.stars[1].everyday,/分账/);
  assert.equal(money.stars[0].change,'');
  const life=natalReading(c.chart);
  assert.equal(life.shifts.length,4);
  assert.match(life.body,/夫妻宫/);
  assert.deepEqual(life.patterns.map(p=>p.id),['changqu','kuiyue']);
  assert.ok(life.patterns.every(p=>p.limits.length&&p.story.length>45));
});

test('夫妻大限按实际所在宫读星，并列单身与已有关系的变化',()=>{
  const b=buildProfessionalChart({...form,gender:'女'}).candidates[0];
  const r=periodReading(b,professionalPeriods(b,'2019-07-01'),'decadal');
  assert.equal(r.decade.years,'2015–2024');
  assert.equal(r.source,'夫妻宫 · 天同（庙）');
  assert.match(r.turning,/单身.*已有稳定关系/);
  assert.match(r.pivot,/让步/);
  assert.equal(r.rows[0].placement,'大限命宫 · 本命夫妻宫');
  assert.equal(r.rows.length,12);
});

test('叠宫保留三层身份，不能把同一条四化重复当作两次支持',()=>{
  const before=JSON.stringify(c.chart);
  const y=periodReading(c,q,'yearly');
  assert.equal(y.events[2].placement,'流年兄弟宫 · 大限父母宫 · 本命官禄宫');
  const job=y.stories.find(s=>s.signals.includes('文昌化科'));
  assert.match(job.story,/同事.*正式升职/);
  assert.doesNotMatch(job.signals,/流年官禄宫/);
  assert.equal(y.stories.find(s=>s.signals.includes('天同化禄')).signals.match(/天同化禄/g).length,1);
  assert.match(y.events[0].reason,/生年化忌、大限化忌/);
  assert.ok(y.patterns.some(p=>p.id==='shapolang'));
  const next=periodReading(c,professionalPeriods(c,'2027-07-01'),'yearly');
  const pattern=next.patterns.find(p=>p.id==='sanqi');
  assert.match(pattern.facts,/太阴.*化禄.*天同.*化权.*天机.*化科/);
  assert.ok(next.stories.some(s=>s.title.includes('破财')));
  assert.ok(!next.stories.some(s=>s.title.includes('对象')));
  assert.equal(JSON.stringify(c.chart),before);
});

test('逐年入口与实际流年一致，去掉同干支年初重复入口，不跨大限',()=>{
  const rows=decadeTimeline(c,'2026-07-01',0,q);
  assert.deepEqual(rows.map(r=>r.year),Array.from({length:10},(_,i)=>2025+i));
  assert.equal(new Set(rows.map(r=>r.name)).size,10);
  for(const r of rows){
    assert.equal(r.index,q.decadal.index);
    assert.ok(r.line.length>15);
    assert.ok(!r.periods);
  }
  assert.equal(rows[1].date,'2026-07-01');
  assert.equal(rows[1].name,'丙午');
  assert.deepEqual(decadeTimeline(c,'1991-02-01',0,professionalPeriods(c,'1991-02-01')),[]);
});
