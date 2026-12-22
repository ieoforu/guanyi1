import test from 'node:test';
import assert from 'node:assert/strict';
import {teachingSections,indexLiangFacts} from '../src/ziweiLiangCatalog.js';
import {buildLiangReference} from '../src/ziweiLiangAdapter.js';
import {birthDefaults} from '../src/ziweiHistory.js';

test('课件保留独立定位与两处争议，不补原著空白',()=>{
  assert.equal(teachingSections.length,118);
  assert.equal(new Set(teachingSections.map(s=>s.id)).size,118);
  for (const s of teachingSections) {
    const [row] = indexLiangFacts({status:'ready',facts:[{...s,star:'仅检验条目索引'}]});
    assert.equal(row.section,s);
    assert.ok(s.locator && s.source.url);
    assert.equal(row.bookStatus,'待核');
    if (s.status!=='reviewed') assert.ok(!row.reading && s.caveat);
  }
  assert.equal(teachingSections.filter(s=>!s.text).length,2);
});
test('单向、双向、自化和生年依据仅回指同盘实际边',()=>{
  const [ref] = buildLiangReference({...birthDefaults(),date:'1990-05-08',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101}).candidates;
  const list=indexLiangFacts(ref);
  assert.equal(list.length,52);
  assert.equal(list.filter(r=>r.type==='生年').length,4);
  for (const r of list) {
    assert.ok(r.toGroup);
    if(r.edge.self)assert.equal(r.type,'自化');
    if(!r.section)assert.equal(r.reading,null);
    for (const id of r.reverse) assert.ok(list.find(x=>x.edge.key===id).reverse.includes(r.edge.key));
  }
});
