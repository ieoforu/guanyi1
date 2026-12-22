import test from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {adaptLiangCandidate, buildLiangReference} from '../src/ziweiLiangAdapter.js';

const input = { ...birthDefaults(),date:'1990-06-15',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101};
test('两种安星算法、十干和双表交替复算，候选、表与层分离',()=>{
  for(let i=0;i<10;i++){
    const form = {...input,date:(1990+i)+'-06-15',gender:i%2?'女':'男',algorithm:i%2?'default':'zhongzhou'};
    const a = buildLiangReference({...form,transformationTable:'software'}).candidates[0];
    const b = buildLiangReference({...form,transformationTable:'transcription'}).candidates[0];
    assert.equal(a.status,'ready',a.reason);
    assert.equal(b.status,'ready',b.reason);
    assert.deepEqual(a.graph.edges,b.graph.edges);
    assert.notEqual(a.key,b.key);
    assert.deepEqual([...new Set(b.graph.differences.map(d=>d.stem))].sort(),['戊','庚','壬'].sort());
    assert.equal(new Set(a.facts.map(x=>x.key)).size,52);
    assert.deepEqual(a,buildLiangReference({...form,transformationTable:'software'}).candidates[0]);
  }
});
test('星位矛盾、空洞、错表和借看冒充实坐暂停，原候选不被改写',()=>{
  const c=buildProfessionalChart(input).candidates[0], copy=JSON.stringify(c);
  for (const field of ['branch','branchIndex','palace','scope','type','name']){
    const bad=JSON.parse(copy);
    bad.chart.palaces.flatMap(p=>p.supportStars)[0][field]='错误';
    assert.equal(adaptLiangCandidate(bad).status,'held');
  }
  const bad=JSON.parse(copy);
  bad.options.config.mutagens.甲=Array(4);
  assert.equal(adaptLiangCandidate(bad).status,'held');
  assert.equal(adaptLiangCandidate(c).status,'ready');
  assert.equal(JSON.stringify(c),copy);
});
