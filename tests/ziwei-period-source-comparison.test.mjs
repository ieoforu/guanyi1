import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';
import {buildZiweiQuestionPeriodComparison,compareZiweiQuestionPeriodRecords} from '../src/ziweiQuestionPeriodComparison.js';
const input={date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'},date='2027-06-15',fast={includeSourceMonths:true,yieldControl:()=>Promise.resolve()},packet=()=>buildProfessionalChart(input);
const ask=range=>interpretZiweiQuestion({question:range+'能正式晋升吗？',criterion:range+'正式职级提高',referenceDate:'2026-12-03'});
const run=(p=packet(),range='2027年3月1日至2027年3月3日',options=fast)=>buildZiweiQuestionPeriodComparison(p,ask(range),'career','promotion',Number(range.slice(0,4)),0,date,options);
const individual=(c,range='2027年3月1日至2027年3月3日')=>buildZiweiQuestionPeriodReading(c,ask(range),'career','promotion',Number(range.slice(0,4)),0,date,fast);
const facet=(s,id)=>s.facets.find(f=>f.key==='source-month:'+id);
test('同一来源只跨候选比较，软件四化差异不污染已相同的三种流月定位',async()=>{
 const p=packet(),before=JSON.stringify(p),r=await run(p),s=r.segments[0];assert.equal(r.includeSourceMonths,true);assert.equal(s.facets.length,7);assert.equal(s.facets.find(f=>f.key==='monthly').status,'different');for(const id of ['software','wang-reference','zhang-reference'])assert.equal(facet(s,id).status,'same');assert.equal(JSON.stringify(p),before);assert.match(r.boundary,/同一来源只与其他候选的同一来源比较/);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});
test('不同出生时辰分别改变来源原位，显示各自公式与出处',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01',dayBoundary:'midnight'}),r=await run(p);assert.equal(p.candidates.length,2);assert.ok(r.segments.every(s=>facet(s,'wang-reference').status==='different'));for(const s of r.segments)for(const f of s.facets.filter(f=>f.key.startsWith('source-month:')))for(const v of f.values){assert.equal(v.monthSource.id,f.key.slice(13));assert.ok(v.monthSource.rule);assert.ok(v.monthSource.source.url);assert.equal(v.status,'ready');}
});
test('闰月入口来源状态参与共同分段，相同待核不算相同公式',async()=>{
 const r=await run(packet(),'2023年3月21日至2023年3月23日');assert.equal(r.segments.length,2);assert.equal(r.segments[1].start,'2023-03-22');const s=r.segments[1];assert.equal(facet(s,'zhang-reference').status,'held');assert.equal(s.status,'held');assert.ok(facet(s,'zhang-reference').values.every(v=>v.status==='held'));assert.equal(facet(s,'wang-reference').status,'same');assert.equal(facet(s,'software').status,'same');
});
test('第三份来源不足时保留前两份已知差异，不改作多数决定',async()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01',dayBoundary:'midnight'}),a=await individual(p.candidates[0]),b=await individual(p.candidates[1]),r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b},{id:'missing',reason:'本候选资料不足'}]),f=facet(r.segments[0],'wang-reference');assert.equal(f.status,'held');assert.equal(f.hasDifferences,true);assert.equal(f.values[0].status,'ready');assert.equal(f.values[1].status,'ready');assert.equal(f.values[2].status,'held');assert.equal(r.segments[0].status,'held');
});
test('缺原位、重复来源身份及坏表项均停在本来源，不借其他来源补齐',async()=>{
 const a=await individual(packet().candidates[0]);for(const modify of [b=>{b.segments[0].sourceMonth.values.find(v=>v.id==='wang-reference').position=null;},b=>{b.segments[0].sourceMonth.values.push(b.segments[0].sourceMonth.values.find(v=>v.id==='wang-reference'));},b=>{b.segments[0].sourceMonth.values='坏表项';}]){const b=structuredClone(a);modify(b);const r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b}]);assert.equal(facet(r.segments[0],'wang-reference').status,'held');assert.equal(r.segments[0].facets.find(f=>f.key==='monthly').status,'same');}
});
test('未运行来源模式的候选不补成已核，软件比较模式也不沿用旧来源结果',async()=>{
 const p=packet(),a=await individual(p.candidates[0]),b=structuredClone(a);b.includeSourceMonths=false;delete b.segments[0].sourceMonth;let r=compareZiweiQuestionPeriodRecords([{id:'a',result:a},{id:'b',result:b}]);assert.equal(facet(r.segments[0],'software').status,'held');r=await run(p,undefined,{...fast,includeSourceMonths:false});assert.ok(r.segments.every(s=>s.facets.length===4));assert.equal(r.includeSourceMonths,false);
});
test('取消来源候选核对不返回半份结果，非法模式拒绝',async()=>{
 let cancel=false;const r=await run(packet(),undefined,{...fast,onProgress:p=>{if(p.done===1)cancel=true;},shouldCancel:()=>cancel});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);await assert.rejects(run(packet(),undefined,{...fast,includeSourceMonths:'yes'}),/请明确/);
});
