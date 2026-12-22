import test from 'node:test';
import assert from 'node:assert/strict';
import {liangTopics,lifeStages,modernReading} from '../src/ziweiReadingPreferences.js';
test('情境切换不修改盘面，无资料不猜年龄，儿童和退休避开成人在职前提',()=>{
  const [health,work]=[liangTopics[9],liangTopics[1]];
  assert.equal(Object.keys(lifeStages).length,8);
  for(const s of Object.keys(lifeStages)) {
    assert.equal(modernReading(health,s),health.check+health.limit);
    assert.ok(modernReading(work,s));
  }
  assert.doesNotMatch(modernReading(work,'儿童'),/签字/);
  assert.doesNotMatch(modernReading(work,'退休人士'),/签字/);
  assert.equal(modernReading(work,'不指定'),work.check+work.limit);
  assert.equal(modernReading(work,'foo'),null);
});
