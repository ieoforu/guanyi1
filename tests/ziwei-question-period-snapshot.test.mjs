import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {buildZiweiQuestionPeriodReading} from '../src/ziweiQuestionPeriodReading.js';import {buildZiweiQuestionPeriodComparison} from '../src/ziweiQuestionPeriodComparison.js';
const fixtures=JSON.parse(readFileSync(new URL('./fixtures/ziwei-question-period-1.217.0.json',import.meta.url),'utf8')),fast={yieldControl:()=>Promise.resolve()},hash=r=>createHash('sha256').update(JSON.stringify(r)).digest('hex');
const prepare=(f=fixtures[0])=>({p:buildProfessionalChart(f.input),i:interpretZiweiQuestion(f),f});
const reading=({p,i,f},options={},index=0)=>buildZiweiQuestionPeriodReading(p.candidates[index],i,'career','promotion',f.year,f.timeIndex,f.date,{...fast,includeSourceMonths:f.includeSourceMonths,...options});
const comparison=({p,i,f},options={})=>buildZiweiQuestionPeriodComparison(p,i,'career','promotion',f.year,f.timeIndex,f.date,{...fast,includeSourceMonths:f.includeSourceMonths,...options});
function alterCandidate(c){c.options.config.algorithm='default';c.options.config.mutagens={...c.options.config.mutagens,甲:['bad']};c.chart.palaces.length=0;c.decades[0].ageRange[0]=999;c.time.policyLabel='changed';c.comparisonLabel='changed label';}
function alterQuestion(i){i.text='changed';i.inquiryText='changed';i.eventTimes.length=0;i.definitionReview.rows.length=0;i.time.sources.length=0;}

test('五组改动前的十五份完整结果保持一致，单盘、第二候选与共同段均保留来源及边界',async()=>{
 for(const f of fixtures){const args=prepare(f);assert.equal(hash(await reading(args)),f.readingSha256,f.name+' first');assert.equal(hash(await reading(args,{},1)),f.secondReadingSha256,f.name+' second');assert.equal(hash(await comparison(args)),f.comparisonSha256,f.name+' comparison');}
});
test('运行中重排、替换或清空提交候选列表，不改变本轮身份、顺序或完整结果',async()=>{
 for(const edit of [p=>p.candidates.reverse(),p=>p.candidates=[{id:'new'}],p=>p.candidates.length=0]){
  const args=prepare();let yields=0;const r=await comparison(args,{yieldControl:async()=>{if(++yields===1)edit(args.p);}});assert.equal(hash(r),args.f.comparisonSha256);assert.ok(yields>1);
 }
});
test('首批完成后改出生配置、原位、采用大限、标签及题意，不进入剩余日期或其他候选',async()=>{
 for(const f of [fixtures[0],fixtures[1]]){
  const args=prepare(f);let changed=false;const r=await comparison(args,{onProgress:()=>{if(changed)return;changed=true;args.p.candidates.forEach(alterCandidate);alterQuestion(args.i);}});assert.equal(changed,true);assert.equal(hash(r),f.comparisonSha256,f.name);
 }
});
test('单份期限阅读独立保留提交快照，返回后改原始资料也不改已完成结果',async()=>{
 const args=prepare(fixtures[1]);let changed=false;const r=await reading(args,{onProgress:p=>{if(p.done===1){changed=true;alterCandidate(args.p.candidates[0]);alterQuestion(args.i);}}});assert.equal(changed,true);assert.equal(hash(r),args.f.readingSha256);
 args.p.candidates[0].chart={};args.i.time={};assert.equal(hash(r),args.f.readingSha256);
});
test('跨过七日让出点后再编辑候选，也不会把一个期限分成两套出生规则',async()=>{
 const f={...fixtures[0],question:'2027年3月1日至2027年3月10日能正式晋升吗？',criterion:'2027年3月1日至2027年3月10日正式职级提高',includeSourceMonths:true};
 const expected=hash(await reading(prepare(f))),args=prepare(f);let yields=0;const r=await reading(args,{yieldControl:async()=>{if(++yields===2){alterCandidate(args.p.candidates[0]);alterQuestion(args.i);}}});assert.ok(yields>=2);assert.equal(hash(r),expected);assert.equal(r.requestedDays,10);
});
test('初始取消不读取候选盘面或问题，不在取消请求中构建快照、目标或部分日段',async()=>{
 const c={id:'one',get chart(){assert.fail('cancelled request read chart');}},i={get needsEventDefinition(){assert.fail('cancelled request read question');}},options={shouldCancel:()=>true,yieldControl:()=>{assert.fail('cancelled request yielded');}};
 assert.deepEqual(await buildZiweiQuestionPeriodReading(c,i,'career','promotion',2027,0,'2027-06-15',options),{status:'cancelled',segments:[]});assert.deepEqual(await buildZiweiQuestionPeriodComparison({candidates:[c,{id:'two'}]},i,'career','promotion',2027,0,'2027-06-15',options),{status:'cancelled',segments:[]});
});
test('进度、异步调度及取消回调抛错均中止本轮，不变成逐候选资料待核',async()=>{
 const boom=new Error('host callback failed');let reports=0;
 await assert.rejects(comparison(prepare(),{onProgress:()=>{reports++;throw boom;}}),e=>e===boom);assert.equal(reports,1);
 await assert.rejects(comparison(prepare(),{yieldControl:async()=>{throw boom;}}),e=>e===boom);
 let calls=0;await assert.rejects(comparison(prepare(),{shouldCancel:()=>{if(++calls===4)throw boom;return false;}}),e=>e===boom);assert.equal(calls,4);
 await assert.rejects(reading(prepare(),{onProgress:()=>{throw boom;}}),e=>e===boom);
});
test('真实缺项继续逐候选保留已知范围；取消仍丢弃完整请求的部分结果',async()=>{
 const args=prepare();args.p.candidates[1].options.config.algorithm='unavailable';const r=await comparison(args);assert.equal(r.status,'ready');assert.ok(r.segments.every(s=>s.status==='held'));assert.ok(r.segments.every(s=>s.facets.every(f=>f.values[0].status==='ready'&&f.values[1].status==='held')));
 let cancel=false;const cancelled=await comparison(prepare(),{onProgress:p=>{if(p.candidate===1&&p.done===1)cancel=true;},shouldCancel:()=>cancel});assert.deepEqual(cancelled,{status:'cancelled',segments:[]});
});
