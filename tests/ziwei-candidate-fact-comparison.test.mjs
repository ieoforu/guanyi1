import test from 'node:test';import assert from 'node:assert/strict';
import {reviewZiweiCandidateFacts as review} from '../src/ziweiCandidateFactComparison.js';
const value=(candidateId,fact,available=true)=>({candidateId,fact,available});

test('部分已核差异只关联实际不同且独立的候选，不让第三份未知参与',()=>{
 const values=[value('a',{star:'天府'}),value('b',{star:'太阴'}),value('c',null,false),value('d',{star:'天府'})],before=JSON.stringify(values),r=review(values);
 assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.deepEqual(r.differencePairs,[{leftId:'a',rightId:'b'},{leftId:'b',rightId:'d'}]);assert.equal(JSON.stringify(values),before);
});
test('完整一致、完整差异与部分资料不足分别保留，对象字段排列不构成差异',()=>{
 assert.equal(review([value('a',{star:'天府',kind:'科'}),value('b',{kind:'科',star:'天府'})]).status,'same');
 assert.equal(review([value('a',[]),value('b',[])]).status,'same');
 assert.equal(review([value('a',{state:'not-started'}),value('b',{state:'not-started'})]).status,'same');
 assert.equal(review([value('a',{state:'not-started'}),value('b',{state:'ready'})]).status,'different');
 const r=review([value('a',{star:'天府'}),value('b',null,false)]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.deepEqual(r.differencePairs,[]);
});
test('身份缺失、重复、单份或空组不能计作候选间一致或差异',()=>{
 for(const values of [[],[value('a',[])],[value('',[]),value('b',[1])],[value('a',[]),value('a',[1])],[value(' ',[]),value('b',[1])]]){const r=review(values);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.deepEqual(r.differencePairs,[]);}
});
test('空对象、非结构事实、非布尔可用标记与嵌套待核不变成已知事实',()=>{
 const cyclic={};cyclic.self=cyclic;
 for(const fact of [{},'same',undefined,{n:NaN},{n:undefined},{state:'held'},{part:{positionStatus:'held'}},cyclic,new Date()]){const r=review([value('a',fact),value('b',{star:'天府'})]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);}
 assert.equal(review([value('a',[], 'true'),value('b',[])]).status,'held');
});
