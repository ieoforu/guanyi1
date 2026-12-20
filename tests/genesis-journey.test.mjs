import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleJourney,chapters,cycleSeconds,turnSeconds,stations,verses} from '../src/three/genesisTimeline.js';
import {trigrams,hexagrams} from '../src/engine.js';

test('八段演化共 68 秒，跳转停在对应画面，末尾回到开场',()=>{
  assert.equal(cycleSeconds,68);
  assert.deepEqual(chapters.map(c=>c.at),[0,4,10,15,47,55,59,64]);
  for(const [i,c] of chapters.entries()){
    assert.equal(sampleJourney(c.at).index,i);
    assert.equal(sampleJourney(c.seek).index,i);
    assert.deepEqual(sampleJourney(c.at+cycleSeconds*3),sampleJourney(c.at));
  }
  assert.equal(sampleJourney(67.999).index,7);
  assert.deepEqual(sampleJourney(68),sampleJourney(0));
});

test('八卦每四秒出现一卦，依次归入先天方位',()=>{
  assert.equal(trigrams.map(g=>g.name).join(''),'乾兑离震巽坎艮坤');
  assert.equal(verses.length,8);
  const wheel=[];
  for(const [i,slot] of stations.entries()){
    wheel[slot]=trigrams[i].name;
    const start=15+4*i;
    assert.equal(sampleJourney(start).sign,i);
    assert.equal(sampleJourney(start).phase,0);
    assert.equal(sampleJourney(chapters[3].seek+4*i).arrived,i);
    assert.equal(sampleJourney(start+3.7).arrived,i+1);
  }
  assert.equal(wheel.join(''),'乾巽坎艮坤震离兑');
  assert.equal(sampleJourney(47).sign,-1);
  assert.equal(sampleJourney(47).arrived,8);
});

test('外圈按周易卦序逐卦出现，内圈消散和巡盘时保持完整',()=>{
  const seen=new Set();
  for(let tick=4699;tick<=6400;tick++){
    const s=sampleJourney(tick/100);
    if(s.count)seen.add(hexagrams[s.count-1].number);
    if(s.t>=54.8)assert.equal(s.count,64);
    if(s.t<=55)assert.equal(s.disperse,0);
    if(s.t>=59)assert.equal(s.disperse,1);
    if(s.t<=59)assert.equal(s.sweep,0);
    assert.equal(s.fold,0);
  }
  assert.deepEqual([...seen],Array.from({length:64},(_,i)=>i+1));
  assert.equal(sampleJourney(61.5).sweep,.5);
  assert.equal(sampleJourney(64).sweep,1);
  assert.equal(sampleJourney(66.25).fold,1);
});

test('太极转盘顺时针快进、逆时针回退，跨过角度分界时仍按短弧计算',()=>{
  for(const direction of [1,-1]){
    let previous=0,seconds=0;
    for(let step=1;step<=64;step++){
      const angle=direction*step*Math.PI/32;
      const next=Math.atan2(Math.sin(angle),Math.cos(angle));
      seconds+=turnSeconds(previous,next);
      assert.ok(Math.abs(seconds-direction*cycleSeconds*step/64)<1e-8);
      previous=next;
    }
  }
});
