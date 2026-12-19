import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {readZiweiPalace} from '../src/ziweiPalaceReading.js';
import {buildZiweiLifeReading,buildZiweiPalaceLifeReading} from '../src/ziweiLifeReading.js';

const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',
  calculationBasis:'standard-beijing',dayBoundary:'midnight'};

test('两个实际出生候选按各自财帛与夫妻宫出文字，空宫只取对宫参照',()=>{
  for(const time of ['12:00','18:00']){
    const chart=buildProfessionalChart({...input,time}).candidates[0].chart;
    const content=buildZiweiLifeReading(chart);
    assert.equal(content.length,7);
    for(const title of ['收入、储备与财务压力','伴侣与亲密关系']){
      const reading=content.find(row=>row.title===title);
      const palace=chart.palaces.find(p=>p.name===(title.startsWith('收入')?'财帛':'夫妻'));
      assert.equal(reading.branchIndex,palace.branchIndex);
      for(const star of palace.majorStars)assert.ok(reading.headline.includes(star.name));
      if(!palace.majorStars.length){
        assert.match(reading.intro,/对宫.*单列为参照/);
        assert.match(reading.headline,/无十四主星/);
      }
    }
    for(const palace of chart.palaces){
      const details=buildZiweiPalaceLifeReading(readZiweiPalace(chart,palace.branchIndex));
      const tagged=[...palace.majorStars,...palace.supportStars].filter(star=>star.mutagen);
      assert.deepEqual(details.changes.map(star=>[star.name,star.mutagen]),tagged.map(star=>[star.name,star.mutagen]));
      for(const star of details.stars.filter(s=>s.brightness))assert.ok(star.brightnessReading);
    }
  }
});
