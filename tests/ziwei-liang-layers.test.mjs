import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {projectLiangLayers} from '../src/ziweiLiangLayers.js';

test('一条原位可由多层引用，晚子进日一次，闰月只停月日时，残缺软件表不能冒充一致',()=>{
  const c=buildProfessionalChart({date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'zi-start'}).candidates[0];
  const date='2024-02-09',p=professionalPeriods(c,date,12);
  const read=()=>projectLiangLayers(c,date,12,p,'官禄');
  const r=read();
  assert.equal(r.effective,'2024-02-10');
  assert.equal(new Set(r.layers.flatMap(l=>l.rows.map(x=>x.key))).size,12);
  assert.equal(new Set(r.layers.flatMap(l=>l.rows.map(x=>x.edge.key))).size,r.origins.size);
  delete p.yearly.mutagen[1];
  delete p.decadal.mutagen[2];
  const bad=read();
  for(const l of bad.layers.slice(1)){
    assert.equal(l.comparison,'held');
    assert.equal(l.rows.length,4);
  }
  const leap=projectLiangLayers(c,'2023-03-25',0,professionalPeriods(c,'2023-03-25',0),'命宫');
  assert.equal(leap.timing.length,3);
  assert.ok(leap.timing.every(r=>r.referenceStatus==='held'));
});
