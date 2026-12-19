import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS,periodTransformations} from '../src/ziweiProfessional.js';
import {reviewWangReading} from '../src/ziweiWangReading.js';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0];
const p=professionalPeriods(c,'2026-11-28');

test('文献观察顺序包含家庭背景、命福并看及全部主题，位置不变且不生成事件判断',()=>{
 const before=JSON.stringify(c);
 for(const topic of PROFESSIONAL_TOPICS){
  const r=reviewWangReading(c,topic,p);
  assert.equal(r.status,'ready');assert.deepEqual(r.steps.map(s=>s.id),['context','paired','focus','layers']);
  assert.deepEqual(r.context.map(t=>t.name),['父母','田宅']);assert.deepEqual(r.paired.map(t=>t.name),['命宫','福德']);
  for(const group of [...r.paired,r.focus]){
   assert.equal(group.palaces.length,4);
   const base=group.palaces[0].branchIndex;
   assert.deepEqual(group.palaces.map(t=>t.branchIndex),[0,4,8,6].map(o=>(base+o)%12));
  }
  assert.equal(r.focus.palaces[0].name,topic.palaces[0]);assert.equal(r.eventPrediction,undefined);assert.match(r.boundary,/未实现/);
 }
 assert.equal(JSON.stringify(c),before);
});

test('大限流年按原软件寅起index定位，本命子起branchIndex不会混用；四化严格限制在对应四正',()=>{
 const r=reviewWangReading(c,PROFESSIONAL_TOPICS.find(t=>t.id==='marriage'),p);
 for(const layer of r.layers){
  assert.equal(layer.status,'ready');assert.equal(layer.transformsComplete,true);
  const period=p[layer.key];
  for(const target of layer.targets){
   assert.equal(period.palaceNames[target.landing.index],target.name);
   assert.equal(c.chart.palaces.find(t=>t.branchIndex===target.landing.branchIndex).name,target.landing.name);
   const branches=target.surrounding.map(t=>t.branch);
   const expected=periodTransformations(c,period).filter(t=>branches.includes(t.branch));
   assert.deepEqual(target.transforms.map(t=>t.star+'化'+t.kind),expected.map(t=>t.star+'化'+t.kind));
  }
 }
});

test('缺运限仅暂停该层，损坏或重复宫位资料不补猜；四化缺失明确标记',()=>{
 const topic=PROFESSIONAL_TOPICS[1];
 const r=reviewWangReading(c,topic,null);assert.equal(r.status,'ready');assert.ok(r.layers.every(l=>l.status==='held'));
 const bad={...c,chart:{...c.chart,palaces:c.chart.palaces.map(t=>({...t}))}};bad.chart.palaces[1].branchIndex=bad.chart.palaces[0].branchIndex;
 assert.equal(reviewWangReading(bad,topic,p).status,'held');
 assert.equal(reviewWangReading(c,{palaces:['不存在']},p).status,'held');
 const periods={...p,yearly:{...p.yearly,palaceNames:[...p.yearly.palaceNames],mutagen:[]}};
 assert.equal(reviewWangReading(c,topic,periods).layers[1].transformsComplete,false);
 periods.yearly.palaceNames[1]=periods.yearly.palaceNames[0];
 assert.equal(reviewWangReading(c,topic,periods).layers[1].status,'held');
});
