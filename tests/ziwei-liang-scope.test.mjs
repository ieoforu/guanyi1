import test from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildLiangReference} from '../src/ziweiLiangAdapter.js';
import {selectLiangScope} from '../src/ziweiLiangScope.js';
test('同一个田宅，家道、置产与后天财产分别选宫，授权不套成就配置',()=>{
  const [ref]=buildLiangReference({...birthDefaults(),date:'1990-06-15',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101}).candidates;
  const read=q=>selectLiangScope(ref,q);
  const family=read('家道背景'),funds=read('置产资金'),wealth=read('后天财产');
  assert.equal(family.profile.body,funds.profile.body);
  assert.notDeepEqual(family.profile.uses,funds.profile.uses);
  assert.notDeepEqual(family.profile.bridges,wealth.profile.bridges);
  assert.ok(funds.direct.every(r=>['兄弟','财帛'].includes(r.edge.from==='田宅'?r.edge.to:r.edge.from)));
  assert.equal(read('岗位授权').status,'held');
  assert.equal(read('事业成就').profile.body,'兄弟');
});
