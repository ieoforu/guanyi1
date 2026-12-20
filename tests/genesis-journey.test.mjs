import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleJourney,chapters,cycleSeconds} from '../src/three/genesisTimeline.js';
import {hexagramPose,journeyRadius,sparkState} from '../src/three/genesisMotion.js';

test('开场独立，第二屏每四十秒完成七段演化，章节按钮落在本段内',()=>{
  assert.equal(cycleSeconds,40);
  assert.deepEqual(chapters.map(c=>c.name),['灵光','两仪','太极','四象','八卦','六十四卦','万象']);
  for(const [i,c] of chapters.entries()){
    assert.deepEqual(sampleJourney(c.at),{index:i,progress:c.p});
    assert.equal(sampleJourney(c.seek).index,i);
    assert.deepEqual(sampleJourney(c.at+cycleSeconds*3),sampleJourney(c.at));
    assert.equal(sampleJourney(c.at+.001).index,i);
  }
  assert.equal(sampleJourney(39.999).index,6);
  assert.deepEqual(sampleJourney(40),sampleJourney(0));
});

test('时间轴单调连续，收束前全部卦象缩回中心，首尾光点一致',()=>{
  let last=0;
  for(let i=0;i<4000;i++){
    const {progress:p}=sampleJourney(i/100);
    if(i)assert.ok(p>=last && p-last<.001);
    assert.ok(journeyRadius(p)>2);
    last=p;
  }
  const end=sparkState(1), start=sparkState(sampleJourney(0).progress);
  assert.ok(Math.abs(journeyRadius(1)-journeyRadius(sampleJourney(0).progress))<1e-10);
  for(const key of Object.keys(start))assert.ok(Math.abs(end[key]-start[key])<1e-10);
  for(let i=0;i<64;i++){
    const {x,y,z,scale,depth}=hexagramPose(i,1,40);
    assert.ok(Math.hypot(x,y,z,scale,depth)<1e-10);
  }
});

test('六十四卦在可选择时段完整排成不重叠的圆环，之后才散开',()=>{
  for(const t of [29,30,32,32.99]){
    const {index,progress}=sampleJourney(t);
    assert.equal(index,5);
    const points=new Set();
    for(let i=0;i<64;i++){
      const pose=hexagramPose(i,progress,t);
      assert.ok(Math.abs(Math.hypot(pose.x,pose.y)-4.6)<1e-6);
      assert.equal(pose.scale,1);
      assert.equal(pose.fly,0);
      points.add([pose.x.toFixed(3),pose.y.toFixed(3)].join());
    }
    assert.equal(points.size,64);
  }
  assert.ok(hexagramPose(0,sampleJourney(35).progress,35).fly>0);
});
