import test from 'node:test';import assert from 'node:assert/strict';
import {buildZiweiNatalStarChanges as changes} from '../src/ziweiNatalStarChanges.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildZiweiNatalPairComparison as compare} from '../src/ziweiNatalPairComparison.js';
const star=(name,brightness='',mutagen='',type='major')=>({name,brightness,mutagen,type});
const values=(a,b)=>[{candidateId:'left',available:true,fact:{value:a}},{candidateId:'right',available:true,fact:{value:b}}];
const input={date:'2000-01-01',time:'10:59',rangeEnd:'2000-01-01T13:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};

test('同名星的标记变化单列，未变化的星不混进差异，合法空清单与单侧列有分别表达',()=>{
 const a=[star('太阳','平'),star('天梁','得','科'),star('武曲','旺')],b=[star('太阳','庙','禄'),star('天府','庙'),star('武曲','旺')],v=values(a,b),before=JSON.stringify(v),r=changes(v);
 assert.equal(r.status,'ready');assert.equal(r.rows.length,3);assert.equal(r.rows.some(r=>r.name==='武曲'),false);
 const sun=r.rows.find(r=>r.name==='太阳');assert.equal(sun.kind,'markers');assert.deepEqual(sun.changedFields.map(f=>f.key),['brightness','mutagen']);assert.deepEqual(sun.values.map(v=>v.text),['太阳〔平〕','太阳〔庙〕生年化禄']);assert.equal(sun.values[0].markers.mutagen,'');
 const beam=r.rows.find(r=>r.name==='天梁');assert.equal(beam.kind,'left-only');assert.deepEqual(beam.values.map(v=>v.present),[true,false]);assert.equal(beam.values[1].markers,null);assert.match(beam.values[1].text,/已核清单未列/);
 assert.equal(r.rows.find(r=>r.name==='天府').kind,'right-only');assert.deepEqual(changes(values([],[])),{status:'ready',rows:[]});assert.equal(changes(values([],[star('天府')])).rows[0].kind,'right-only');assert.equal(JSON.stringify(v),before);
});

test('调换两侧与清单顺序不会新增差异，庙旺与四化各有独立标记',()=>{
 const a=[star('太阳','平'),star('天梁','得','科')],b=[star('太阳','庙'),star('天梁','得','禄')],r=changes(values(a,b)),swapped=changes(values(b,a));
 assert.deepEqual(changes(values([...a].reverse(),[...b].reverse())),r);
 for(const row of r.rows){const other=swapped.rows.find(r=>r.name===row.name);assert.deepEqual(row.changedFields,other.changedFields);assert.deepEqual(row.values.map(v=>v.text),other.values.map(v=>v.text).reverse());}
 assert.deepEqual(r.rows.find(r=>r.name==='太阳').changedFields.map(f=>f.key),['brightness']);assert.deepEqual(r.rows.find(r=>r.name==='天梁').changedFields.map(f=>f.key),['mutagen']);
});

test('待核、重复、缺失及非法标记不生成单侧缺席结论',()=>{
 const good=values([star('太阳')],[]);
 const bad=[null,[],new Array(2),[good[0]],values([star('太阳'),star('太阳')],[]),values([star('太阳','平','未知')],[]),values([null],[]),values([{}],[])];
 for(const edit of [v=>v[0].available=false,v=>delete v[0].fact,v=>v[0].fact.value=null,v=>v[1].candidateId='left',v=>delete v[0].fact.value[0].brightness,v=>v[0].fact.value=new Array(1)]){const v=structuredClone(good);edit(v);bad.push(v);}
 for(const v of bad)assert.deepEqual(changes(v),{status:'held',rows:[]});
});

test('实际同宫名与同地支对照的逐星明细只取各侧已核原清单，缺项不抹除另一类明细',()=>{
 const p=buildProfessionalChart(input),left=p.candidates[2],right=p.candidates[1],before=JSON.stringify(p);
 for(const mode of ['branch','palace']){const r=compare(p,left.id,right.id,mode);for(const row of r.rows)for(const f of row.facets.filter(f=>f.starChanges)){
  assert.equal(f.starChanges.status,'ready');const lists=row.locations.map((loc,i)=>p.candidates[i?1:2].chart.palaces.find(p=>p.branchIndex===loc.branchIndex)[f.key]);
  for(const change of f.starChanges.rows)for(let i=0;i<2;i++)assert.equal(change.values[i].present,lists[i].some(s=>s.name===change.name));
  const same=f.values[0].fact.value.filter(a=>f.values[1].fact.value.some(b=>JSON.stringify(a)===JSON.stringify(b)));assert.ok(same.every(s=>!f.starChanges.rows.some(c=>c.name===s.name)));
 }}
 assert.equal(JSON.stringify(p),before);
 delete left.chart.palaces.find(p=>p.name==='官禄').adjectiveStars;const row=compare(p,left.id,right.id,'palace').rows.find(r=>r.palaceName==='官禄');assert.deepEqual(row.facets.find(f=>f.key==='adjectiveStars').starChanges,{status:'held',rows:[]});assert.ok(row.facets.find(f=>f.key==='majorStars').starChanges.rows.length);
});

test('两份各自有效的四化表对照把同一星的化曜差异保留为标记，不误报单侧缺星',()=>{
 const candidates=['software','transcription'].map(transformationTable=>buildProfessionalChart({...input,date:'1988-06-15',time:'12:00',rangeEnd:'',transformationTable}).candidates[0]);candidates[1].id='annotation:'+candidates[1].id;
 const r=compare({candidates},...candidates.map(c=>c.id)),rows=r.rows.flatMap(r=>r.facets.flatMap(f=>f.starChanges?.rows||[]));assert.ok(rows.length);assert.ok(rows.every(c=>c.kind==='markers'&&c.changedFields.every(f=>f.key==='mutagen')&&c.values.every(v=>v.present)));
});
