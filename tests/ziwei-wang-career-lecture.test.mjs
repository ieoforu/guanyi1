import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangCareerLectureNative,buildWangCareerLectureSynthesis,WANG_CAREER_LECTURE_SOURCE} from '../src/ziweiWangCareerLecture.js';
import {buildWangCareerSynthesis,WANG_CAREER_SOURCE} from '../src/ziweiWangCareer.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings,compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1988-07-21',time:'00:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0},id='source:wang:career:lecture-native';
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],clause=(r,id)=>r.clauses.find(c=>c.id===id),finding=r=>r.findings.find(f=>f.id===id);
const remove=(c,name)=>{for(const p of c.chart.palaces)for(const key of ['majorStars','supportStars','adjectiveStars'])p[key]=p[key].filter(s=>s.name!==name);};
const move=(c,name,offset)=>{const from=c.chart.palaces.find(p=>p.supportStars.some(s=>s.name===name)),s=from.supportStars.find(s=>s.name===name);from.supportStars=from.supportStars.filter(s=>s.name!==name);c.chart.palaces.find(p=>p.branchIndex===(from.branchIndex+offset)%12).supportStars.push(s);};
const synth=c=>{const p=professionalPeriods(c,q.date);return synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),analyzeZiweiLayers(c,'career',p,q));};

test('讲义上下文作为独立网页转录保存来源身份，不解除另一重排本的省略项待核',()=>{
 const s=WANG_CAREER_LECTURE_SOURCE;assert.match(s.url,/761380840/);assert.notEqual(s.url,WANG_CAREER_SOURCE.url);assert.match(s.locator,/193—194/);assert.deepEqual(s.review,{transcription:true,sectionContext:true,facsimile:false,edition:false});
 const old=buildWangCareerSynthesis(candidate()).findings[0];assert.equal(old.status,'held');assert.ok(old.condition.requirements.some(r=>r.id==='wang-career-excerpt'&&r.text.includes('已另核到讲义网页转录')));assert.equal(old.condition.sourceRuleComplete,false);
});

test('实际排盘中贪狼、空劫与大耗原位同在官禄，主条及附加条同时保留而不抵消',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewWangCareerLectureNative(c);assert.equal(r.status,'ready');assert.equal(r.applies,true);assert.equal(r.anchor.branch,'亥');assert.equal(clause(r,'empty-pair').matched,true);assert.equal(clause(r,'loss-adjunct').matched,true);assert.equal(clause(r,'loss-adjunct').dependsOn,'empty-pair');assert.equal(r.rows.length,4);assert.ok(r.rows.every(r=>r.status==='ready'&&r.samePalace));assert.match(clause(r,'loss-adjunct').text,/前条性质不解除/);assert.equal(r.sourceRuleComplete,false);assert.equal(JSON.stringify(c),before);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('另一个真实同度盘未见大耗同宫时，只确认本次附加前提未满足，不概括没有波折',()=>{
 const r=reviewWangCareerLectureNative(candidate({date:'1984-07-23',time:'12:30'}));assert.equal(r.status,'ready');assert.equal(r.anchor.branch,'巳');assert.equal(clause(r,'empty-pair').matched,true);assert.equal(clause(r,'loss-adjunct').matched,false);assert.equal(r.rows.find(r=>r.name==='大耗').samePalace,false);assert.match(clause(r,'loss-adjunct').text,/不据此概括事业没有波折/);
});

test('结构样本中的三合、对宫联系不替代原位同度，前条未满足时不独立套附加条',()=>{
 for(const offset of [4,6,8]){const c=candidate();move(c,'地空',offset);const r=reviewWangCareerLectureNative(c);assert.equal(r.status,'ready');assert.equal(clause(r,'empty-pair').matched,false);assert.equal(clause(r,'loss-adjunct').status,'not-applied');assert.equal(clause(r,'loss-adjunct').matched,null);assert.ok(!r.rows.some(r=>r.name==='大耗'));}
});

test('缺原位或同名记录重复时暂停相应同度条件，不能用缺失当作未同度',()=>{
 for(const name of ['地空','大耗'])for(const duplicate of [false,true]){const c=candidate();if(duplicate)c.chart.palaces[0].adjectiveStars.push({name});else remove(c,name);const r=reviewWangCareerLectureNative(c);assert.equal(r.status,'partial');assert.equal(r.rows.find(r=>r.name===name).status,'held');assert.ok(r.requirements.some(r=>r.id==='wang-lecture-career-star:'+name));assert.equal(clause(r,name==='地空'?'empty-pair':'loss-adjunct').matched,null);assert.equal(finding(buildWangCareerLectureSynthesis(c)).status,'held');}
 const c=candidate();c.chart.palaces[0].adjectiveStars=undefined;const r=reviewWangCareerLectureNative(c);assert.equal(clause(r,'empty-pair').status,'held');assert.ok(r.requirements.some(r=>r.id==='wang-lecture-career-inventory'));
});

test('纯原位同度检查不借四化填条件，生年四化待核也不抹去可核原位；不适用则不要求无关杂曜',()=>{
 const c=candidate(),before=reviewWangCareerLectureNative(c);c.chart.rawDates.chineseDate.yearly=[];assert.deepEqual(reviewWangCareerLectureNative(c).clauses,before.clauses);
 const other=candidate({date:'1990-06-15',time:'12:00'});other.chart.palaces[0].adjectiveStars=undefined;const r=reviewWangCareerLectureNative(other);assert.equal(r.applies,false);assert.equal(r.status,'ready');assert.deepEqual(r.clauses,[]);assert.deepEqual(r.requirements,[]);assert.equal(reviewWangCareerLectureNative(null).status,'held');
});

test('独立转录的同度条文进入综合阅读及晋升依据链，有限性质不升级为事件判断',()=>{
 const c=candidate(),s=synth(c),f=finding(s),es=evidenceForZiweiFinding(s,f);assert.equal(f.status,'ready');assert.ok(s.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));assert.ok(es.every(e=>e.source.url===WANG_CAREER_LECTURE_SOURCE.url&&e.roles.length));assert.ok(es.some(e=>e.fact.scope==='wang-career-lecture-native-clause'&&e.fact.id==='loss-adjunct'&&e.fact.matched));assert.equal(f.condition.sourceRuleComplete,false);
 const interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升，仅代理职责不算',referenceDate:'2026-12-05'}),event=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date:q.date}).events.find(e=>e.id==='promotion'),entry=event.argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);assert.ok(entry);assert.equal(entry.status,'limited');assert.equal(event.argument.outcomeStatus,'unresolved');assert.match(entry.qualification,/不决定从业选择/);assert.equal(event.argument.score,undefined);
});

test('同样未核的两份输入仍比较已核原位变化，缺资料不计一致；实际时段候选也可追溯',async()=>{
 const a=candidate(),b=candidate();remove(a,'地空');remove(b,'地空');move(b,'地劫',6);const rows=compareSynthesizedReadings([{id:'a',result:buildWangCareerLectureSynthesis(a)},{id:'b',result:buildWangCareerLectureSynthesis(b)}]),f=rows.find(r=>r.id===id);assert.equal(f.status,'held');assert.equal(f.hasDifferences,true);assert.ok(f.knownDifferences.some(d=>d.left.fact.name==='地劫'));
 const packet=buildProfessionalChart({...input,time:'00:59',rangeEnd:'1988-07-21T01:01'}),r=await compareZiweiSynthesis(packet,'career',q.date,0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id===id);assert.equal(row.status,'different');assert.ok(row.hasDifferences);assert.ok(r.argumentSteps.find(s=>s.id==='theme').rowIds.includes(id));
});
