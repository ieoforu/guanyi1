import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewZiweiRangeCoverage,reviewZiweiTimeBasisCoverage} from '../src/ziweiRangeCoverage.js';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
const input={date:'1991-04-14',time:'02:30',rangeEnd:'1991-04-14T03:15',gender:'女',recordBasis:'legal-clock',calculationBasis:'standard-beijing',dayBoundary:'compare'};
const coverage=()=>buildProfessionalChart(input).rangeCoverage;
const immediate={yieldControl:async()=>{}};

test('有效分钟与秒级末端均覆盖原采样网格，不改变输入',()=>{
 const c=coverage(),before=structuredClone(c),r=reviewZiweiRangeCoverage(c);
 assert.equal(r.status,'ready');assert.deepEqual(r.counts,{single:16,multiple:0,gap:30});assert.deepEqual(c,before);
 for(const [time,end,samples] of [['10:59:30','2000-01-01T11:00:40',3],['12:00','2000-01-01T12:00',1],['00:00','2000-01-02T00:00',1441]]){
  const p=buildProfessionalChart({...input,date:'2000-01-01',time,rangeEnd:end});assert.equal(p.rangeCoverage.samples,samples);assert.equal(reviewZiweiRangeCoverage(p.rangeCoverage).status,'ready');
 }
});
test('计数相同仍须发现漏点、重叠、乱序、伪造端点与错误总数',()=>{
 const mutations=[c=>c.clockSegments[0].end='1991-04-14T02:58:00',c=>c.clockSegments[1].start='1991-04-14T02:59:00',c=>c.clockSegments.reverse(),c=>{c.clockSegments[0].start=c.clockSegments[0].end;},c=>c.samples++,c=>c.invalidSamples--,c=>c.clockSegments[1].samples--,c=>c.end='1991-04-15T03:15:01'];
 for(const mutate of mutations){const c=coverage();mutate(c);assert.equal(reviewZiweiRangeCoverage(c).status,'held');}
 assert.equal(reviewZiweiRangeCoverage(coverage(),{start:'1991-04-14T02:29',end:input.rangeEnd}).status,'held');
 assert.equal(reviewZiweiRangeCoverage(coverage(),{start:'1991-04-14T02:30',end:input.rangeEnd}).status,'ready');
});
test('单一、重复和空缺的偏移数量必须匹配，重复偏移和坏格式保持待核',()=>{
 const mutations=[c=>c.clockSegments[0].recordOffsets.push('+08:00'),c=>c.clockSegments[1].recordOffsets=[],c=>c.clockSegments[1].recordOffsets=['+99:00'],c=>{c.clockSegments[1].kind='multiple';c.clockSegments[1].recordOffsets=['+08:00','+08:00'];},c=>{c.clockSegments[1].kind='multiple';c.clockSegments[1].recordOffsets=['+00:00','−00:00'];},c=>{c.clockSegments[1].kind='multiple';c.clockSegments[1].recordOffsets=['+08:00','+09:00','+10:00'];}];
 for(const mutate of mutations){const c=coverage();mutate(c);assert.equal(reviewZiweiRangeCoverage(c).status,'held');}
 for(const c of [null,{}, {start:14,end:[],clockSegments:[null]}])assert.equal(reviewZiweiRangeCoverage(c).status,'held');
});
test('等价的偏移顺序与相邻分段不造成虚假覆盖冲突',()=>{
 const c=coverage(),split=structuredClone(c);split.clockSegments.splice(1,1,{...c.clockSegments[1],end:'1991-04-14T03:09:00',samples:10},{...c.clockSegments[1],start:'1991-04-14T03:10:00',samples:6});
 assert.equal(reviewZiweiRangeCoverage(c).signature,reviewZiweiRangeCoverage(split).signature);
 const p=buildProfessionalChart({...input,date:'1991-09-15',time:'01:30',rangeEnd:'1991-09-15T01:31'}).rangeCoverage,reverse=structuredClone(p);reverse.clockSegments[0].recordOffsets.reverse();
 assert.equal(reviewZiweiRangeCoverage(p).signature,reviewZiweiRangeCoverage(reverse).signature);
 const western=structuredClone(p);western.clockSegments[0].recordOffsets=['−04:00','−05:00'];const ascii=structuredClone(western);ascii.clockSegments[0].recordOffsets=['-05:00','-04:00'];assert.equal(reviewZiweiRangeCoverage(western).signature,reviewZiweiRangeCoverage(ascii).signature);
});
test('全部钟表空缺仍有四份共同覆盖，不以候选数否定已核采样',async()=>{
 const submitted={...input,rangeEnd:'1991-04-14T02:59'},result=await compareZiweiTimeBases(submitted,immediate),r=reviewZiweiTimeBasisCoverage(submitted,result.groups);
 assert.equal(result.status,'held');assert.equal(result.packet.candidates.length,0);assert.equal(r.status,'ready');assert.equal(r.coverage.invalidSamples,30);assert.equal(r.rows.length,4);
});
test('太阳时缺经度与钟表空缺分开，只合并实际取得的覆盖',async()=>{
 const result=await compareZiweiTimeBases(input,immediate),r=reviewZiweiTimeBasisCoverage(input,result.groups);
 assert.equal(r.status,'partial');assert.equal(r.coverage.invalidSamples,30);
 assert.deepEqual(r.rows.filter(r=>r.status==='ready').map(r=>r.basis),['standard-beijing','local-clock']);
 assert.ok(r.rows.filter(r=>r.status==='held').every(r=>/经度/.test(r.reason)));
});
test('同一记录的有效偏移互相冲突不得合并；陈旧范围与损坏明细各自暂停',async()=>{
 const result=await compareZiweiTimeBases({...input,longitude:120},immediate),groups=result.groups;
 groups[3].rangeCoverage.clockSegments[1].recordOffsets=['+08:00'];const conflict=reviewZiweiTimeBasisCoverage(input,groups);assert.equal(conflict.status,'held');assert.equal(conflict.conflict,true);assert.equal(conflict.coverage,null);
 groups[3].rangeCoverage=coverage();groups[2].rangeCoverage.clockSegments.reverse();const partial=reviewZiweiTimeBasisCoverage(input,groups);assert.equal(partial.status,'partial');assert.equal(partial.rows[2].status,'held');
 const stale=reviewZiweiTimeBasisCoverage({...input,date:'1992-04-14',rangeEnd:'1992-04-14T03:15'},groups);assert.equal(stale.status,'held');assert.equal(stale.coverage,null);
});
test('未知口径、缺基准、重复基准与无范围均不补造共同覆盖',async()=>{
 const groups=(await compareZiweiTimeBases(input,immediate)).groups;
 for(const bad of [groups.slice(1),[groups[0],groups[0],groups[2],groups[3]],null])assert.equal(reviewZiweiTimeBasisCoverage(input,bad).status,'held');
 const unknown=reviewZiweiTimeBasisCoverage({...input,recordBasis:'unknown'},groups);assert.equal(unknown.status,'held');assert.equal(unknown.coverage,null);
 assert.equal(reviewZiweiTimeBasisCoverage({...input,rangeEnd:''},groups).status,'not-requested');
});
