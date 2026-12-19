import test from 'node:test';import assert from 'node:assert/strict';
import {buildZiweiComparisonContext as context} from '../src/ziweiComparisonContext.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
const input={date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'};

test('两种晚子时保持候选编号、同一采用时间和各自实际换日配置',()=>{
 const p=buildProfessionalChart(input),before=JSON.stringify(p),r=context(p,'2028-06-15',12);
 assert.equal(r.date,'2028-06-15');assert.equal(r.hour,'晚子时');assert.deepEqual(r.candidates.map(c=>c.candidateId),p.candidates.map(c=>c.id));
 assert.deepEqual(r.candidates.map(c=>c.label),['候选1','候选2']);assert.deepEqual(r.candidates.map(c=>c.policy),['0点换日','23点换日']);
 for(const c of r.candidates){assert.equal(c.calculationTime,'1990-06-15 23:30:00');assert.equal(c.recordRange,'1990-06-15 23:30:00');assert.equal(c.basis,'北京时间');assert.equal(c.hour,'晚子时');assert.equal(c.offset,'UTC+08:00');}
 assert.equal(JSON.stringify(p),before);
 // No live data remains in an index after a submission.
 p.candidates.reverse();p.candidates[0].time.calculationTime='2028-06-15T12:00:00';p.candidates[0].options.config.dayDivide='current';
 assert.equal(r.candidates[1].calculationTime,'1990-06-15 23:30:00');assert.equal(r.candidates[1].policy,'23点换日');
});
test('范围、太阳时跨日和不同UTC偏移分别展示，不由采用时间反推原钟表',()=>{
 const p=buildProfessionalChart({...input,time:'22:30',rangeEnd:'1990-06-16T01:15',longitude:150,calculationBasis:'mean-solar'}),r=context(p,'2028-06-15',0);
 assert.equal(r.hour,'早子时');assert.ok(r.candidates.some(c=>c.recordRange.includes(' 至 ')));
 for(let i=0;i<r.candidates.length;i++){
  const c=p.candidates[i],v=r.candidates[i];assert.equal(v.calculationTime,c.time.calculationTime.replace('T',' '));assert.equal(v.basis,'地方平太阳时');assert.equal(v.recordRange.startsWith(c.recordRangeStart.replace('T',' ')),true);
 }
 const clone=structuredClone({candidates:[{id:'rollback',recordRangeStart:'1990-06-15T23:30',recordRangeEnd:'1990-06-15T23:30',time:{recordOffset:'−04:00'}}]});assert.equal(context(clone,'2028-06-15',0).candidates[0].offset,'UTC−04:00');
});
test('缺失或未知元数据明确待核，不从默认值或其他字段补造口径',()=>{
 const r=context({candidates:[{id:'x',time:{policyLabel:'0点换日',calculationBasis:'toString',recordOffset:480},options:{timeIndex:13,config:{dayDivide:'toString'}}}]},'2028-02-30',-1);
 assert.equal(r.date,'资料待核');assert.equal(r.hour,'查询时辰待核');assert.deepEqual(r.candidates[0],{candidateId:'x',label:'候选1',recordRange:'资料待核',calculationTime:'资料待核',basis:'时间基准待核',hour:'出生时辰待核',policy:'换日口径待核',offset:'记录偏移待核'});
 assert.deepEqual(context(null,null,null).candidates,[]);
});
