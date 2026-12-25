import {scenario,renderMarkup,loadView} from './solid-harness.mjs';
import test,{before} from 'node:test';
import assert from 'node:assert/strict';

import {load} from 'cheerio';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewZiweiTransformationScopes} from '../src/ziweiTransformationScopes.js';
let Component;
before(async()=>{Component=(await loadView('/src/components/ZiweiTransformationScopes.tsx')).default;});

const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'zi-start'}).candidates[0];
const date='2028-06-15';
test('实际模板标明晚子、采用日、日时查表边界与各表出处，旧流时不显示陈旧星位',async()=>{
 for(const stale of [false,true]){
  const review=reviewZiweiTransformationScopes(c,professionalPeriods(c,date,stale?0:12),{date,timeIndex:12});
  const $=load(await renderMarkup(scenario(Component,{review})));
  assert.match($('.zts>p').text(),/查询日 2028-06-15 · 晚子时；采用日 2028-06-16/);
  for(const key of ['流日','流时']){
   const section=$(`details[aria-label="${key}的四化查表"]`);assert.equal(section.length,1);
   assert.match(section.children('.zts-note').text(),/不代表该文献的流日、流时公式已经核定/);
   if(stale){assert.match(section.children('p').text(),/重新计算/);assert.equal(section.find('a').length,0);}
   else {assert.equal(section.find('article').length,4);assert.equal(section.find('a').length,12);assert.match(section.text(),/本命/);assert.match(section.text(),/第50页/);}
  }
 }
});
