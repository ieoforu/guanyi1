import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewZiweiCandidateMutagens as review} from '../src/ziweiCandidateMutagens.js';
const c=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
test('五层实际承化与全表逐项对应，错表、缺项及重复均不当作可过滤的完整清单',()=>{
 const a=c(),h=professionalPeriods(a,'2028-06-15');
 for(const key of ['decadal','yearly','monthly','daily','hourly']){
  const p=h[key],r=review(a,p);assert.equal(r.status,'ready');assert.deepEqual(r.rows.map(r=>r.star),p.mutagen);
  for(const mutagen of [[],p.mutagen.slice(1),[...p.mutagen.slice(0,3),p.mutagen[0]],p.mutagen.map((n,i)=>i===2?'不存在的承化星':n)]){const bad=review(a,{...p,mutagen});assert.equal(bad.status,'held');assert.deepEqual(bad.rows,[]);}
 }
});
test('错误宫序、错宫位和不完整配置不借其他表或其他星单补齐',()=>{
 const a=c(),p=professionalPeriods(a,'2028-06-15').yearly;
 for(const changed of [{...p,index:12},{...p,palaceNames:[]},{...p,palaceNames:Array(12).fill('命宫')},{...p,heavenlyStem:'未知'}])assert.equal(review(a,changed).status,'held');
 const a2=c();a2.chart.palaces[0].branch='子';assert.equal(review(a2,p).status,'held');
 const a3=c();a3.options.config.mutagens={};assert.equal(review(a3,p).status,'held');
});
