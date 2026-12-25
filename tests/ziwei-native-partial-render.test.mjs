import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {reviewZiweiCandidateFacts} from '../src/ziweiCandidateFactComparison.js';
let Component;
before(async()=>{Component=(await loadView('/src/components/ZiweiCandidateFacet.tsx')).default;});
test('实际候选展开模板保留待核与明确差异，并只列已核差异双方',async()=>{
 const values=[{candidateId:'a',available:true,fact:{star:'太阴'},text:'太阴化科在命宫'},{candidateId:'b',available:true,fact:{star:'天府'},text:'天府化科在父母'},{candidateId:'c',available:false,fact:null,text:'查询日期早于出生'}];
 for(const same of [false,true]){
  if(same)values[1].fact={star:'太阴'};
  const facet={key:'yearly',name:'流年主题宫位及四化',values,...reviewZiweiCandidateFacts(values)},before=JSON.stringify(facet),$=load(await renderMarkup(scenario(Component,{facet,palaceName:'官禄'})));
  assert.equal($('[aria-label="官禄流年主题宫位及四化的候选比较"]').length,1);
  assert.match($('.zcf>summary').text(),same?/资料不足/:/部分待核，已核事实有差异/);
  assert.match($('.zcf>p').last().text(),/候选3：查询日期早于出生/);
  if(!same){assert.equal($('.zcf-pairs li').length,1);assert.match($('.zcf-pairs li').text(),/候选1与候选2/);assert.ok(!$('.zcf-pairs li').text().includes('候选3'));}
  else assert.equal($('.zcf-pairs').length,0);
  assert.equal(JSON.stringify(facet),before);
 }
});
