import {loadView,scenario,renderMarkup} from './solid-harness.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

import { load } from 'cheerio';

test('公开命盘逐宫展示辅煞亮度和杂曜，未评亮度的星不补值', async t => {

  const Reader = (await loadView('/src/components/ZiweiReader.tsx')).default;
  let chart;
  const wrapper = {
    ...Reader,
    setup(props, context) {
      const state = Reader.setup(props, context);
      chart = state.chart.value;
      return state;
    },
  };
  const $ = load(await renderMarkup(scenario(wrapper)));
  assert.equal($('.zp-palace').length, 12);
  for (const palace of chart.palaces) {
    const cell = $('.zp-palace[data-branch-index="' + palace.branchIndex + '"]');
    assert.deepEqual(
      cell.find('.zr-star-name').toArray().map(el => $(el).text()),
      palace.supportStars.map(star => star.name + (star.brightness || '')),
    );
    assert.deepEqual(
      cell.find('.zp-adjectives > span').toArray().map(el => $(el).text()),
      palace.adjectiveStars.map(star => star.name + (star.brightness || '')),
    );
  }
  assert.equal($('.zp-minor small').length, 14);
  assert.equal($('.zp-adjectives > span').filter((_, el) => $(el).text() === '红鸾旺').length, 1);
  assert.equal($('.zp-adjectives > span').filter((_, el) => $(el).text() === '华盖平').length, 1);
});
