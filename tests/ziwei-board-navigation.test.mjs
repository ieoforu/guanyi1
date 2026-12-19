import test from 'node:test';import assert from 'node:assert/strict';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {buildZiweiBoardNavigation as build,resolveZiweiBoardNavigation as resolve} from '../src/ziweiBoardNavigation.js';import {reviewZiweiBoardLayer} from '../src/ziweiBoardLayer.js';
const make=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
test('十二宫按地支列出当前层与本命双重身份和实际主星，不改盘面位置或候选',()=>{
 const c=make(),before=JSON.stringify(c),periods=professionalPeriods(c,'2027-06-15');for(const scope of ['origin','decadal','age','yearly','monthly','daily','hourly']){const layer=reviewZiweiBoardLayer(scope,periods),model=build(c,layer);assert.equal(model.status,'ready');assert.deepEqual(model.rows.map(r=>r.branchIndex),Array.from({length:12},(_,i)=>i));for(const row of model.rows){const palace=c.chart.palaces.find(p=>p.branchIndex===row.branchIndex);assert.equal(resolve(c,model,row),palace);assert.ok(row.context.includes('本命'+palace.name));if(layer.status==='ready')assert.ok(row.context.startsWith(layer.label+layer.palaceNames[palace.index]+'／'));assert.equal(row.stars,palace.majorStars.map(s=>s.name).join('、')||'无十四主星');}}assert.equal(JSON.stringify(c),before);
});
test('待核或尚未进入的盘面层仍可读本命原位，陈旧本命框架则暂停宫位选择',()=>{
 const c=make();for(const layer of [reviewZiweiBoardLayer('monthly',null),{status:'not-started',label:'大限',palaceNames:null}]){const model=build(c,layer);assert.equal(model.status,'ready');assert.ok(model.rows.every(r=>r.context.startsWith('本命')));}
 c.options.timeIndex=7;const held=build(c,reviewZiweiBoardLayer('origin',null));assert.equal(held.status,'held');assert.ok(held.rows.every(r=>r.status==='held'));assert.equal(resolve(c,held,held.rows[0]),null);assert.equal(build(null,null).rows.length,0);
});
test('复制、过期行和损坏宫位不接受定位，缺星清单不伪装为空宫，其他已知行保留',()=>{
 const c=make(),layer=reviewZiweiBoardLayer('origin',null),m=build(c,layer),r=m.rows[0];assert.equal(resolve(c,m,{...r}),null);assert.equal(resolve(c,build(c,layer),r),null);assert.equal(resolve({...c},m,r),null);const p=c.chart.palaces.find(p=>p.branchIndex===r.branchIndex);p.ganzhi='坏干支';assert.equal(resolve(c,m,r),null);
 const d=make();d.chart.palaces[0].majorStars=null;const partial=build(d,layer);assert.equal(partial.rows.filter(r=>r.status==='held').length,1);assert.match(partial.rows.find(r=>r.status==='held').stars,/待核/);assert.equal(partial.rows.filter(r=>r.status==='ready').length,11);
});
