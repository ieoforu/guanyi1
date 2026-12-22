import test from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildLiangReference} from '../src/ziweiLiangAdapter.js';
import {liangTopics,readLiangTopic} from '../src/ziweiLiangTopics.js';
test('十二题均核正反向、未见与缺盘，同宫异星不合并',()=>{
  assert.equal(new Set(liangTopics.map(t=>t.name)).size,12);
  const seen=new Map(liangTopics.map(t=>[t.name,new Set()]));
  for(let i=1;i<=20;i++){
    const [ref]=buildLiangReference({...birthDefaults(),date:(1980+i)+'-05-'+String(i).padStart(2,'0'),time:String(i).padStart(2,'0')+':00',gender:'男',longitude:116.4074,province:110000,city:110101}).candidates;
    for(const t of liangTopics) {
      assert.equal(readLiangTopic({status:'held'},t.name).status,'held');
      const result=readLiangTopic(ref,t.name);
      assert.ok(t.limit && t.check && result.summary);
      assert.equal(new Set(result.rows.map(x=>x.edge.key)).size,result.rows.length);
      assert.ok(result.links.every(r=>r.edge.from!==r.edge.to));
      seen.get(t.name).add(result.status);
    }
  }
  for(const [name,states] of seen) assert.equal(states.size,2,name);
});
