import {test} from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {chartSummary} from '../src/ziweiPrivateFacts.js';

const birth={...birthDefaults(),date:'1990-06-15',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101};
const c=buildProfessionalChart(birth).candidates[0];
const date='2027-07-01';
const query={periods:professionalPeriods(c,date)};

test('私人解盘按白名单抽取十二宫、格局和所选运限，不传原始出生资料',()=>{
  for(const tab of ['palace','natal','decadal','yearly']){
    const result=chartSummary({...c,note:'私密备注'},query,tab,date,'general',c.chart.palaces[0]);
    assert.deepEqual(Object.keys(result),['title','facts']);
    assert.match(result.facts,/^十二宫/);
    assert.doesNotMatch(result.facts,/1990-06-15|12:00|116\.4074|110101|私密备注|undefined|NaN/);
    assert.ok(Buffer.byteLength(result.facts)<18000);
    if(tab==='yearly'){
      assert.match(result.title,/2027/);
      assert.match(result.facts,/流年.*大限.*本命/);
    }
  }
});
test('运限不完整及成长阶段不产生成人流年请求',()=>{
  assert.equal(chartSummary(c,{},'yearly',date),null);
  const day='1999-07-01';
  assert.equal(chartSummary(c,{periods:professionalPeriods(c,day)},'yearly',day),null);
});

test('自定义问题也保留解读中心，空宫借星只在原宫标注',()=>{
  const summaries=c.chart.palaces.map(p=>chartSummary(c,query,'palace',date,'general',p));
  assert.equal(new Set(summaries.map(s=>s.facts)).size,12);
  const {facts}=summaries.find(s=>s.title==='本命 · 迁移宫');
  assert.match(facts,/^十二宫 · 本命单宫\n解读中心 迁移宫（未）/);
  assert.match(facts,/迁移宫（未） · 无主星，仅借看对宫丑的太阳（不）、太阴（庙） .*三合 夫妻宫（亥）、福德宫（卯） · 对宫 命宫（丑）/);
  assert.match(facts,/命宫（丑） · 实坐 太阳（不）、太阴（庙），不借星/);
  assert.match(facts,/夫妻宫（亥）〔身宫〕 · 实坐 天同（庙），不借星/);
  assert.match(facts,/太阴（丑） 生年化科/);
  assert.doesNotMatch(facts,/太阴（未）|流年化|大限化/);
  assert.equal(chartSummary(c,query,'palace',date),null);
  const natal=chartSummary(c,query,'natal',date);
  assert.match(natal.facts,/^十二宫 · 本命格局\n解读中心 命宫（丑）/);
  assert.ok(summaries.every(s=>s.facts!==natal.facts));
});

test('流年保留同地支三层宫位与同星四化，按时间范围隔离参考情景',()=>{
  const {facts}=chartSummary(c,query,'yearly',date,'independent');
  const [board,notes]=facts.split('【本地规则参考，非盘面事实或实际经历】');
  assert.match(board,/大限 · 2025–2034 · 庚辰\n公历查询年 2027 · 所选流年 丁未/);
  assert.match(board,/自营与接单/);
  assert.match(board,/丑 · 流年迁移宫 · 大限子女宫 · 本命命宫/);
  assert.match(board,/太阴（丑） 生年化科 → 大限化科 → 流年化禄/);
  assert.match(board,/天同（亥） 生年化忌 → 大限化忌 → 流年化权/);
  assert.doesNotMatch(board,/参考情景|成形有制/);
  assert.match(notes,/流年 · 禄权科会照（成形有制）.*巨门化忌/);
  assert.match(notes,/流年参考情景/);
  const decade=chartSummary(c,query,'decadal',date);
  assert.match(decade.facts,/太阴（丑） 生年化科 → 大限化科/);
  assert.doesNotMatch(decade.facts,/流年|2027|丁未/);
  assert.equal(chartSummary(c,{periods:{...query.periods,decadal:null}},'yearly',date),null);
});

test('四化遵循所选排盘口径，避免把默认表覆盖到另一张盘',()=>{
  const other=buildProfessionalChart({...birth,transformationTable:'transcription'}).candidates[0];
  const {facts}=chartSummary(other,{periods:professionalPeriods(other,date)},'yearly',date);
  assert.match(facts,/天府（子） 生年化科 → 大限化科/);
  assert.match(facts,/太阴（丑） 流年化禄/);
  assert.doesNotMatch(facts,/太阴（丑） 生年化科/);
});

test('同一流年换日可复用，跨年界不按公历年误合并',()=>{
  const at=day=>chartSummary(c,{periods:professionalPeriods(c,day)},'yearly',day).facts;
  assert.equal(at('2027-07-01'),at('2027-12-05'));
  assert.match(at('2027-01-01'),/公历查询年 2027 · 所选流年 丙午/);
  const bad={...query.periods.yearly,mutagen:['太阴','太阴','天机','巨门']};
  assert.equal(chartSummary(c,{periods:{...query.periods,yearly:bad}},'yearly',date),null);
});
