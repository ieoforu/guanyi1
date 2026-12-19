import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {groupZiweiArgumentSensitivity} from '../src/ziweiArgumentSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const date='2027-06-15',input={date:'1990-06-15',time:'08:59',rangeEnd:'1990-06-15T09:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},opts={yieldControl:()=>Promise.resolve()};
const packet=()=>buildProfessionalChart(input);
const synth=(c,topic='career')=>{const h=professionalPeriods(c,date);return synthesizeZiweiTopic(buildTopicReading(c,topic,h,{date,timeIndex:0}),analyzeZiweiLayers(c,topic,h,fixtureLayerQuery(h)));};
const compare=async(topic='career')=>compareZiweiSynthesis(packet(),topic,date,0,opts);

test('真实时辰交界的候选差异归入全盘、主题与运限，原始逐项依据不丢失',async()=>{
 const p=packet(),before=JSON.stringify(p),r=await compareZiweiSynthesis(p,'career',date,0,opts);assert.deepEqual(r.argumentSteps.map(s=>s.id),['background','theme','time']);
 for(const step of r.argumentSteps){assert.equal(step.status,'different');assert.equal(step.hasDifferences,true);assert.equal(step.identityValid,true);assert.deepEqual(step.missing,[]);assert.ok(step.rowIds.length);assert.ok(step.rowIds.every(id=>r.rows.some(row=>row.id===id)));}
 const assigned=r.argumentSteps.flatMap(s=>s.rowIds);assert.equal(new Set(assigned).size,assigned.length);assert.ok(r.rows.every(row=>assigned.includes(row.id)));assert.equal(JSON.stringify(p),before);assert.equal(r.score,undefined);assert.equal(r.probability,undefined);
});

test('同一完整依据的独立身份可核对相合，显示文字不同不改变步骤状态',()=>{
 const s=synth(packet().candidates[0]),b=structuredClone(s);b.findings.forEach(f=>f.text='仅修改展示文字');const rows=compareSynthesizedReadings([{id:'a|b',result:s},{id:'c',result:b}]),before=JSON.stringify(rows),steps=groupZiweiArgumentSensitivity(rows,'career');
 assert.ok(steps.every(s=>s.status==='same'));assert.ok(steps.every(s=>!s.hasDifferences));assert.equal(JSON.stringify(rows),before);
});

test('一条资料待核不会抹去其他条目或已知原位的真实差异',()=>{
 const [a,b]=packet().candidates.map(c=>synth(c));a.findings.find(f=>f.id==='source:career:power').status='held';const rows=compareSynthesizedReadings([{id:'a',result:a},{id:'b',result:b}]),theme=groupZiweiArgumentSensitivity(rows,'career').find(s=>s.id==='theme');assert.equal(theme.status,'held');assert.equal(theme.hasDifferences,true);assert.match(theme.summary,/已知依据确有差异/);assert.ok(rows.find(row=>row.id==='source:career:power').knownDifferences.length);
});

test('相同缺前提不计整步一致，其他完整步骤继续可核对',()=>{
 const s=synth(packet().candidates[0],'money'),rows=compareSynthesizedReadings([{id:'a',result:s},{id:'b',result:structuredClone(s)}]),steps=groupZiweiArgumentSensitivity(rows,'money');assert.equal(steps.find(s=>s.id==='theme').status,'held');assert.equal(steps.find(s=>s.id==='theme').hasDifferences,false);assert.equal(steps.find(s=>s.id==='background').status,'same');assert.equal(steps.find(s=>s.id==='time').status,'same');
});

test('嵌套前提待核时逐项与整步均待核，位置可查不解除必要前提',()=>{
 const s=synth(packet().candidates[0]);s.findings.find(f=>f.id==='source:career:lu').condition.requirements=[{id:'unresolved-prerequisite',status:'held',text:'示例附加前提仍待核'}];const rows=compareSynthesizedReadings([{id:'a',result:s},{id:'b',result:structuredClone(s)}]),step=groupZiweiArgumentSensitivity(rows,'career').find(s=>s.id==='theme');assert.equal(rows.find(r=>r.id==='source:career:lu').status,'held');assert.ok(rows.find(r=>r.id==='source:career:lu').values.every(v=>!v.available&&v.pending.some(p=>p.id==='unresolved-prerequisite')));assert.equal(step.status,'held');assert.equal(step.hasDifferences,false);assert.match(step.summary,/仍有待核项/);
});

test('缺基础条目、候选重复或不同条目漏掉候选时，不能概括为整步通过',async()=>{
 const r=await compare(),missing=groupZiweiArgumentSensitivity(r.rows.filter(row=>row.id!=='anchor'),'career').find(s=>s.id==='theme');assert.equal(missing.status,'held');assert.deepEqual(missing.missing,['anchor']);
 for(const mutate of [rows=>rows.find(r=>r.id==='anchor').values.pop(),rows=>{const values=rows.find(r=>r.id==='anchor').values;values[1].candidateId=values[0].candidateId;}]){const rows=structuredClone(r.rows);mutate(rows);const step=groupZiweiArgumentSensitivity(rows,'career').find(s=>s.id==='theme');assert.equal(step.status,'held');assert.equal(step.identityValid,false);}
 const duplicate=groupZiweiArgumentSensitivity([...r.rows,r.rows.find(row=>row.id==='anchor')],'career').find(s=>s.id==='theme');assert.equal(duplicate.identityValid,false);
});

test('候选身份包含分隔符时不碰撞，互不对应的候选集合继续暂停',async()=>{
 const r=await compare(),themeRows=r.rows.filter(row=>row.id==='anchor'||row.id==='balance'||row.id==='layer:origin');themeRows.forEach(row=>row.values.forEach((v,i)=>v.candidateId=['a|b','c'][i]));themeRows.find(row=>row.id==='anchor').values.forEach((v,i)=>v.candidateId=['a','b|c'][i]);assert.equal(groupZiweiArgumentSensitivity(themeRows,'career').find(s=>s.id==='theme').identityValid,false);
});

test('十四主题沿同一论证分组，跨层并存关系进入时间步骤，取消不留下完成结果',async()=>{
 const p=packet();for(const t of PROFESSIONAL_TOPICS){const r=await compareZiweiSynthesis(p,t.id,date,0,opts);assert.equal(r.argumentSteps.length,3);assert.ok(r.argumentSteps.every(s=>s.identityValid));const assigned=r.argumentSteps.flatMap(s=>s.rowIds);assert.ok(r.rows.every(row=>assigned.includes(row.id)),t.id);for(const row of r.rows.filter(r=>r.id.startsWith('interaction:')))assert.ok(r.argumentSteps.find(s=>s.id==='time').rowIds.includes(row.id));}
 const r=await compareZiweiSynthesis(p,'career',date,0,{...opts,shouldCancel:()=>true});assert.equal(r.status,'cancelled');assert.deepEqual(r.rows,[]);assert.equal(r.argumentSteps,undefined);
});

test('事件论证仍只解释所选候选，候选相合不用于排除出生口径或现实结果',()=>{
 const s=synth(packet().candidates[0]),interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升',referenceDate:'2026-12-02'}),r=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date,candidateCount:2}),a=r.events[0].argument;assert.equal(a.candidateScope,'current-only');assert.match(a.candidateNote,/全盘背景、主题条件和时间层次/);assert.match(a.candidateNote,/不替代出生资料确认/);assert.equal(a.outcomeStatus,'unresolved');
});
