import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangRelationshipPairs,buildWangRelationshipPairSynthesis,WANG_RELATIONSHIP_PAIR_SOURCE} from '../src/ziweiWangRelationshipPairs.js';
import {reviewWangBorrowing} from '../src/ziweiWangBorrowing.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0},id='source:wang:relationship-pairs';
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],read=(c,name='夫妻')=>reviewWangRelationshipPairs(c.chart,c.chart.palaces.find(p=>p.name===name).branchIndex),finding=r=>r.findings.find(f=>f.id===id);
function remove(chart,name){for(const p of chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars'])p[k]=p[k].filter(s=>s.name!==name);}
function move(chart,name,branch){const s=chart.palaces.flatMap(p=>p.supportStars).find(s=>s.name===name);remove(chart,name);const p=chart.palaces.find(p=>p.branchIndex===branch);p.supportStars.push({...s,branchIndex:p.branchIndex,branch:p.branch,palace:p.name});}

test('实际夫妻四正明确区分辅弼单见、魁钺未进入与昌曲齐见，不推关系结果',()=>{
 const c=candidate(),before=JSON.stringify(c),r=read(c);assert.equal(r.status,'ready');assert.equal(r.sourceRuleComplete,false);assert.deepEqual(r.rows.map(r=>r.status),['single','outside-scope','paired']);
 const single=r.rows[0];assert.deepEqual(single.seen,['右弼']);assert.deepEqual(single.outside,['左辅']);assert.equal(single.missingStars.length,0);assert.ok(single.members.every(s=>Number.isInteger(s.sourceBranchIndex)));assert.match(single.reason,/不表示原盘缺少/);assert.match(r.boundary,/不移用例题/);assert.ok(WANG_RELATIONSHIP_PAIR_SOURCE.pages.includes(134)&&WANG_RELATIONSHIP_PAIR_SOURCE.pages.includes(136));assert.equal(JSON.stringify(c),before);assert.equal(r.score,undefined);
});

test('空宫借星与本有两条路径仍是一颗，不把右弼两次进入算成辅弼齐见',()=>{
 const c=candidate({date:'1990-06-01',time:'00:30'}),parent=c.chart.palaces.find(p=>p.name==='父母');assert.equal(parent.majorStars.length,0);
 const b=reviewWangBorrowing(c.chart,parent.branchIndex),origins=new Set(b.evidence.map(s=>s.sourceBranchIndex)),outside=c.chart.palaces.find(p=>!origins.has(p.branchIndex));assert.ok(outside);
 move(c.chart,'右弼',(parent.branchIndex+6)%12);move(c.chart,'左辅',outside.branchIndex);const r=read(c,'父母'),row=r.rows[0],right=row.members.find(s=>s.name==='右弼');
 assert.equal(r.status,'ready');assert.equal(row.status,'single');assert.deepEqual(row.seen,['右弼']);assert.ok(right.routes.some(r=>r.kind==='own'));assert.ok(right.routes.some(r=>r.kind==='opposite-reference'));assert.equal(right.sourceBranchIndex,(parent.branchIndex+6)%12);assert.equal(row.members.filter(s=>s.inScope).length,1);
});

test('缺少或重复成员只暂停该对，其他已核对星仍保留，资料不足不称单见',()=>{
 for(const duplicate of [false,true]){const c=candidate();if(duplicate)c.chart.palaces[0].adjectiveStars.push({name:'左辅'});else remove(c.chart,'左辅');const r=read(c),row=r.rows[0];
  assert.equal(r.status,'partial');assert.equal(row.status,'held');assert.ok((duplicate?row.duplicateStars:row.missingStars).includes('左辅'));assert.ok(row.members.some(s=>s.name==='右弼'));assert.equal(r.rows[2].status,'paired');assert.ok(!row.label.includes('只见'));
 }
});

test('十四主星不齐与错宫名地支暂停，清单未知不补出空宫或未见',()=>{
 for(const change of [c=>c.chart.palaces.find(p=>p.majorStars.length).majorStars.pop(),c=>c.chart.palaces[0].ganzhi='己卯',c=>c.chart.palaces[0].name='未知',c=>c.chart.palaces[0].adjectiveStars=undefined]){const c=candidate();change(c);const r=reviewWangRelationshipPairs(c.chart,10);assert.equal(r.status,'held');assert.equal(r.rows.length,0);}
 const c=candidate();assert.equal(read(c,'官禄').status,'not-applicable');assert.equal(reviewWangRelationshipPairs(null,0).status,'held');
});

test('只处理三组明确对星及已接主题，缺少无关杂曜不把本项已知条件一并抹除',()=>{
 const c=candidate();remove(c.chart,'天福');assert.equal(read(c).status,'ready');
 assert.deepEqual(read(c).rows.map(r=>r.id),['左辅-右弼','天魁-天钺','文昌-文曲']);
 for(const t of PROFESSIONAL_TOPICS){const r=buildWangRelationshipPairSynthesis(c,t.id);assert.equal(r.findings.length,['career','family','romance','marriage'].includes(t.id)?1:0);}
 const r=buildWangRelationshipPairSynthesis(c,'career');assert.deepEqual(finding(r).condition.palaces.map(p=>p.name),['父母','兄弟']);assert.match(finding(r).text,/实际关系身份仍须核实/);
});

test('主题依据共用物理星原位，出现条件另列，引用用途不被全局角色污染',()=>{
 const c=candidate(),h=professionalPeriods(c,date),report=buildTopicReading(c,'romance',h,q),s=synthesizeZiweiTopic(report,analyzeZiweiLayers(c,'romance',h,q)),f=finding(s),es=evidenceForZiweiFinding(s,f);
 assert.equal(f.status,'ready');assert.equal(f.condition.sourceRuleComplete,false);assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);assert.equal(new Set(f.refs).size,f.refs.length);
 const states=es.filter(e=>e.fact.scope==='wang-relationship-pair');assert.equal(states.length,3);assert.ok(states.every(e=>e.fact.status==='ready'));assert.deepEqual(states.map(e=>e.fact.state),['single','outside-scope','paired']);
 const physical=es.filter(e=>e.fact.scope==='natal-source-review');assert.equal(physical.length,6);assert.ok(physical.every(e=>e.id===`wang:star:${e.fact.branchIndex}:${e.fact.name}`&&e.roles.every(role=>role.startsWith('夫妻对星核对'))));assert.ok(physical.some(e=>e.roles.some(role=>role.includes('范围外对应星'))));
 assert.ok(s.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));
});

test('更换运限不改写本命单见条件，缺成员时主题论证保留事实与待核而非婚姻事件',()=>{
 const c=candidate(),a=buildTopicReading(c,'marriage',professionalPeriods(c,date),q),d='2028-06-15',b=buildTopicReading(c,'marriage',professionalPeriods(c,d),{date:d,timeIndex:0});assert.deepEqual(finding(a.sourceReview),finding(b.sourceReview));
 remove(c.chart,'左辅');const h=professionalPeriods(c,date),s=synthesizeZiweiTopic(buildTopicReading(c,'marriage',h,q),analyzeZiweiLayers(c,'marriage',h,q)),i=interpretZiweiQuestion({question:'2027年能复合吗？',criterion:'2027年双方明确同意恢复关系',referenceDate:'2026-12-04'}),event=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'marriage',date}).events[0];
 assert.ok(event);const e=event.argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);assert.ok(e);assert.equal(e.status,'held');assert.ok(e.facts.length);assert.ok(e.pending.length);assert.equal(event.argument.outcomeStatus,'unresolved');
});

test('真实出生候选的关系对星差异进入主题步骤，双方同缺成员仍保留其余已核差异',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),options={yieldControl:()=>Promise.resolve()};let r=await compareZiweiSynthesis(packet,'romance',date,0,options),row=r.rows.find(r=>r.id===id);
 assert.equal(row.status,'different');assert.equal(row.methodId,'wang-reference');assert.ok(r.argumentSteps.find(s=>s.id==='theme').rowIds.includes(id));
 packet.candidates.forEach(c=>remove(c.chart,'左辅'));r=await compareZiweiSynthesis(packet,'romance',date,0,options);row=r.rows.find(r=>r.id===id);assert.equal(row.status,'held');assert.ok(row.values.every(v=>!v.available));assert.equal(row.hasDifferences,true);assert.ok(row.knownDifferences.length);assert.ok(row.knownDifferences.every(d=>d.left.fact.status!=='held'&&d.right.fact.status!=='held'));
});
