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
