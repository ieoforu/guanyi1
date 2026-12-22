import {test} from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {careerFlightFacts} from '../src/ziweiFeixingCareerFacts.js';
import {chartSummary} from '../src/ziweiPrivateFacts.js';

function candidate(date, transformationTable = 'transcription') {
  return buildProfessionalChart({...birthDefaults(),date,time:'12:00',gender:'男',
    longitude:116.4074,province:110000,city:110101,transformationTable}).candidates[0];
}

test('同一张盘按职责和工作报酬给出不同的直接关系', () => {
  const board = candidate('1990-06-15');
  const facts = careerFlightFacts(board);
  assert.match(facts, /职责｜官禄宫（巳）辛干 → 太阳化权 → 命宫（丑）/);
  assert.match(facts, /报酬｜官禄宫（巳）辛干 → 文曲化科 → 财帛宫（酉）/);
  assert.match(facts, /职责｜课件释义：专业实践与自我信心相联系。/);
  assert.ok(chartSummary(board,{},'natal','').facts.endsWith(facts));
});

test('保留方向、重合、缺少直接路径和课件暂缓条件', () => {
  const facts = day => careerFlightFacts(candidate('1990-05-'+day));
  assert.match(facts('01'), /报酬｜财帛宫（申）甲干 → 破军化权 → 官禄宫（辰）/);
  assert.match(facts('02'), /田宅宫（卯）/);
  assert.match(facts('02'), /文字有分歧/);
  assert.doesNotMatch(facts('02'), /课件释义/);
  assert.equal(facts('03').match(/武曲化权 → 财帛宫/g).length, 1);
  assert.match(facts('03'), /职责\+报酬｜/);
  assert.match(facts('04'), /未见直接/);
});

test('自化与两种四化表分别保留，重复承化星使整组参考暂缓', () => {
  const board = candidate('1990-05-08');
  assert.match(careerFlightFacts(board), /本宫自化/);
  assert.match(careerFlightFacts(board), /教学表取太阴在子女宫（酉），当前排盘表取天府在财帛宫（申）。仅当前排盘表此项直接连通官财/);
  const owner = board.chart.palaces.find(p => p.majorStars.some(s => s.name === '太阳'));
  owner.majorStars = [...owner.majorStars, {name:'太阳'}];
  assert.equal(careerFlightFacts(board), '');
});

test('官财双向与同向多条完整列出，化科差异和未见提示都说明表别',()=>{
  const sample=(date,time)=>careerFlightFacts(buildProfessionalChart({
    date,time,gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',
    dayBoundary:'midnight',transformationTable:'transcription',
  }).candidates[0]);
  const rows=sample('1989-06-07','14:00');
  assert.match(rows,/财帛宫（未）辛干 → 巨门化禄 → 官禄宫（卯）/);
  assert.match(rows,/财帛宫（未）辛干 → 文昌化忌 → 官禄宫（卯）/);
  assert.match(sample('1989-06-19','08:00'),/按张世贤教学表，官禄与财帛之间未见直接.*\n.*\n.*仅当前排盘表/);
  assert.match(careerFlightFacts(candidate('1990-06-15')), /报酬｜财帛宫（酉）乙干 → 天梁化权 → 官禄宫（巳）/);
});
