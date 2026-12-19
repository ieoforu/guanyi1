import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {compareFeixingCareerCandidates} from '../src/ziweiFeixingCareerSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const c=()=>buildProfessionalChart(input).candidates[0];
const late=()=>buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'});
const facet=(r,key)=>r.facets.find(f=>f.key===key);

test('真实晚子时跨年候选逐份计算：路径和生年不同，源文待核不伪装成已完成解释',()=>{
 const p=late(),before=JSON.stringify(p),r=compareFeixingCareerCandidates(p);
 assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.equal(r.allComparable,false);
 assert.equal(facet(r,'path').status,'different');assert.equal(facet(r,'birth').status,'different');assert.equal(facet(r,'rule').status,'held');
 assert.deepEqual(facet(r,'path').values.map(v=>v.fact.edge.to),['交友','田宅']);assert.deepEqual(facet(r,'birth').values.map(v=>v.fact.edge.stem),['癸','甲']);
 assert.equal(facet(r,'rule').availableCount,1);assert.match(facet(r,'rule').values[1].text,/正文存在不一致/);assert.equal(JSON.stringify(p),before);
});

test('数组顺序和候选显示标识不冒充条件差异；比较用事实而非解释文字',()=>{
 const a=c(),b={...a,id:'same-facts',chart:{...a.chart,palaces:a.chart.palaces.slice().reverse()}};
 const r=compareFeixingCareerCandidates({candidates:[a,b]});assert.equal(r.status,'same');assert.equal(r.allComparable,true);assert.ok(r.facets.every(f=>f.status==='same'));
 assert.deepEqual(r.facets.map(f=>f.key),['path','rule','birth','coFacts']);assert.ok(r.facets.every(f=>f.values.every(v=>v.available&&v.fact)));
});

test('两份候选都落源文待核条件时，路径可相同，解释仍保持待核',()=>{
 const a=late().candidates[1],b={...a,id:'same-source-held'};const r=compareFeixingCareerCandidates({candidates:[a,b]});
 assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.equal(facet(r,'path').status,'same');assert.equal(facet(r,'rule').status,'held');assert.equal(facet(r,'rule').availableCount,0);
 assert.ok(facet(r,'rule').values.every(v=>!v.available&&v.fact===null));assert.match(r.summary,/不判为全部一致/);
});

test('生年资料缺失单列，已知宫干及课件条件不丢失；同样缺资料不是一致',()=>{
 const a=c(),without={...a,chart:{...a.chart,rawDates:{...a.chart.rawDates,chineseDate:{...a.chart.rawDates.chineseDate,yearly:[]}}}};
 const r=compareFeixingCareerCandidates({candidates:[{...without,id:'missing-a'},{...without,id:'missing-b'}]});
 assert.equal(r.status,'held');assert.equal(facet(r,'path').status,'same');assert.equal(facet(r,'rule').status,'same');
 assert.equal(facet(r,'birth').status,'held');assert.equal(facet(r,'coFacts').status,'held');assert.equal(facet(r,'birth').availableCount,0);
});

test('损坏关系资料、单候选及重复候选标识均不能形成一致结论',()=>{
 const a=c(),bad={...a,chart:{...a.chart,palaces:[]}};
 const r=compareFeixingCareerCandidates({candidates:[{...bad,id:'bad-a'},{...bad,id:'bad-b'}]});assert.equal(r.status,'held');assert.ok(r.facets.every(f=>f.status==='held'&&f.availableCount===0));
 assert.equal(compareFeixingCareerCandidates(null).status,'held');assert.equal(compareFeixingCareerCandidates({candidates:[a]}).status,'held');assert.equal(compareFeixingCareerCandidates({candidates:[a,a]}).status,'held');
});
