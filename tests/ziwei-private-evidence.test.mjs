import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample, scenarios } from './fixtures/ziwei-private-evidence.mjs';
import { birthDefaults } from '../src/ziweiHistory.js';
import { buildProfessionalChart, professionalPeriods } from '../src/ziweiProfessionalChart.js';
import { chartSummary } from '../src/ziweiPrivateFacts.js';

const facts = scenarios.map(profile => sample(profile).facts);

test('七张合成盘各自保留有效依据，摘要不含原始出生记录', () => {
  assert.equal(new Set(facts).size, 7);
  facts.forEach((text, i) => {
    assert.ok(text.startsWith('十二宫') && Buffer.byteLength(text) <= 18000);
    assert.ok(!text.includes(scenarios[i][0]) && !text.includes(scenarios[i][1]));
    assert.doesNotMatch(text, /110101|116\.4074|undefined|NaN|宫宫|不化禄/);
  });
});

test('双星兼看各自的亮度，机月同梁受制与未成的三奇分列', () => {
  assert.match(facts[0], /实坐 天同（旺）、天梁（陷）。提供照顾也需要边界/);
  assert.match(facts[0], /机月同梁会照（成形有制）.*财帛的地劫.*财帛的陀罗/);
  assert.match(facts[0], /禄权科会照未成.*文昌在子女/);
  assert.doesNotMatch(facts[0], /禄权科会照（位置成立）/);
});

test('空宫借看廉贪仍在迁移，本宫文曲忌和陀罗只制约本宫会照', () => {
  assert.match(facts[1], /命宫（巳）无主星。仅借看对宫本命迁移宫（亥）/);
  assert.match(facts[1], /迁移宫（亥）实坐 廉贞（陷）、贪狼（陷）/);
  assert.doesNotMatch(facts[1], /命宫（巳）实坐/);
  assert.match(facts[1], /昌曲会照（成形有制）.*命宫的文曲化忌.*命宫的陀罗/);
});

test('区分同宫、三合和夹宫，羊陀夹宫保留独立制约', () => {
  assert.match(facts[2], /实坐 紫微（庙）、破军（旺）/);
  assert.match(facts[2], /辅弼夹宫（成形有制）.*左右邻宫.*地空.*陀罗/);
  assert.match(facts[2], /杀破狼三合（位置成立）.*三颗星分居本宫与两处三合/);
  assert.match(facts[3], /禄存天马同宫与羊陀夹宫同时出现/);
  assert.match(facts[3], /羊陀夹宫（成形有制）.*子女的太阳化忌/);
  assert.doesNotMatch(facts[3], /制约为.*的擎羊|制约为.*的陀罗/);
});

test('同星跨层保留中间变化，缺一层不填，首尾相同仍逐段解释', () => {
  assert.match(facts[4], /天同（寅） 生年化禄 → 大限化忌 → 流年化权 · 本命交友宫／大限福德宫／流年疾厄宫/);
  assert.match(facts[4], /天同（寅） 生年禄到大限忌.*大限忌到流年权/);
  assert.match(facts[4], /天机（午） 生年权到流年科/);
  assert.doesNotMatch(facts[4], /天机（午）.*大限化/);
  assert.match(facts[5], /贪狼（戌） 生年禄到大限忌.*大限忌到流年禄/);
  assert.match(facts[5], /太阴（酉） 生年权到大限科.*大限科到流年权/);
});

test('同地支异星按当层宫名解释，不能把同一层的禄忌写成先后', () => {
  assert.match(facts[6], /异星同层 · 大限财帛宫（寅） 太阴化权与天机化忌并见，不分先后/);
  assert.match(facts[6], /异星同层 · 流年子女宫（寅） 天机化禄与太阴化忌并见，不分先后/);
  assert.match(facts[6], /太阴（寅） 生年科到大限权.*大限权到流年忌/);
});

test('四化星齐全但次序错误或原位失配时停止生成摘要', () => {
  const [date,time,gender] = scenarios[0];
  const c = buildProfessionalChart({...birthDefaults(), date, time, gender, longitude:116.4074, province:110000, city:110101}).candidates[0];
  const day = '2027-07-01';
  const periods = professionalPeriods(c,day);
  for (const scope of ['decadal','yearly']) {
    const wrong = {...periods[scope], mutagen:[...periods[scope].mutagen].reverse()};
    assert.equal(chartSummary(c,{periods:{...periods,[scope]:wrong}},'yearly',day),null);
  }
  const star = c.chart.palaces.flatMap(p => p.majorStars).find(s => s.mutagen);
  star.branch = '错误位置';
  assert.equal(chartSummary(c,{},'natal'),null);
});

test('主星实坐与借看资格贯穿本命和运限，不能因宫名变化而重借', () => {
  assert.match(facts[1], /命宫（巳） · 无主星，仅借看对宫亥的廉贞（陷）、贪狼（陷）/);
  assert.match(facts[6], /丑 · 流年财帛宫 · 大限疾厄宫 · 本命田宅宫 · 实坐 天府（庙），不借星/);
  assert.match(facts[6], /未 · 流年福德宫 · 大限父母宫 · 本命子女宫 · 实坐 廉贞（利）、七杀（庙），不借星/);
  assert.match(facts[6], /丑 · 流年财帛宫 .*对宫未为流年福德宫／大限父母宫／本命子女宫/);
  for (const text of facts.slice(4)) {
    const lines = text.split('【同一地支的宫位与运限星曜】\n')[1].split('【四化按原星归位】')[0].trim().split('\n');
    assert.equal(lines.length, 12);
    for (const row of lines) {
      const [branch, , , palace, placement, opposite] = row.split(' · ');
      const branches = '子丑寅卯辰巳午未申酉戌亥';
      const other = branches[(branches.indexOf(branch)+6)%12];
      const roles = lines.find(s=>s.startsWith(other+' · ')).split(' · ').slice(1,4);
      assert.equal(opposite, '对宫'+other+'为'+roles.join('／'));
      assert.ok(text.includes(palace.slice(2)+'（'+branch+'） · '+placement) ||
        text.includes(palace.slice(2)+'（'+branch+'）〔身宫〕 · '+placement));
      assert.ok(placement.startsWith('实坐 ') !== placement.startsWith('无主星，仅借看对宫'));
    }
  }
});
