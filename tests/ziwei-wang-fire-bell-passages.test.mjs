import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangCareerFireBellPassages,WANG_FIRE_BELL_PASSAGE_SOURCES} from '../src/ziweiWangFireBellPassages.js';
import {buildWangCareerFireBellSynthesis} from '../src/ziweiWangCareerFireBell.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1980-03-01',time:'08:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],id='source:wang:career:fire-bell',finding=s=>s.findings.find(f=>f.id===id),scope=c=>finding(buildWangCareerFireBellSynthesis(c)).condition.passageScope;

test('基本性质、命宫分宫及事业段分别保留转录定位，不称统一优先级或完整规则',()=>{
 const ss=WANG_FIRE_BELL_PASSAGE_SOURCES;assert.equal(new Set(Object.values(ss).map(s=>s.id)).size,3);assert.equal(new Set(Object.values(ss).map(s=>s.url)).size,1);assert.match(ss.general.locator,/81—82/);assert.match(ss.life.locator,/129—130/);assert.match(ss.career.locator,/193—194/);assert.ok(Object.values(ss).every(s=>s.review.facsimile===false&&s.review.edition===false));const s=scope(candidate());assert.equal(s.sourceRuleComplete,false);assert.match(s.boundary,/不同上下文的比较不转成通用排名/);assert.equal(s.score,undefined);assert.equal(s.archive,undefined);
});

test('同一地支的命宫与官禄原位实际决定不同范围，不能靠子午两个字互换入口',()=>{
 for(const [date,time,palace,branch] of [['1980-02-15','10:30','官禄','子'],['1980-04-01','06:30','命宫','子'],['1980-09-15','14:30','官禄','午'],['1981-11-01','10:30','命宫','午']]){const c=candidate({date,time}),before=JSON.stringify(c),s=scope(c);assert.equal(s.actualOrigin.name,palace);assert.equal(s.actualOrigin.branch,branch);assert.equal(s.adoption,palace==='官禄'?'career-passage-only':'career-entry-not-met');assert.equal(s.rows.find(r=>r.id==='career').adopted,palace==='官禄');assert.equal(s.rows.find(r=>r.id==='life').positionMatches,palace==='命宫');assert.equal(s.rows.find(r=>r.id==='life').adopted,false);assert.equal(s.rows.find(r=>r.id==='general').adopted,false);assert.equal(JSON.stringify(c),before);}
});

test('真实官禄寅宫铃同度与命宫寅申的不同上下文并列，不以其中一段解除分类待核',()=>{
 const s=buildWangCareerFireBellSynthesis(candidate()),f=finding(s),p=f.condition.passageScope;assert.equal(p.crossScopeExample,true);assert.equal(p.actualOrigin.name,'官禄');assert.equal(p.actualOrigin.branch,'寅');assert.equal(f.status,'held');assert.ok(f.condition.requirements.some(r=>r.id.includes('-hao:')));assert.ok(f.condition.requirements.some(r=>r.id.includes('-other:')));assert.ok(f.checks.some(c=>c.id==='passage:life'&&c.text.includes('不直接')));const es=s.evidence.filter(e=>e.fact.scope==='wang-career-fire-bell-passage');assert.equal(es.length,3);assert.ok(es.every(e=>e.fact.status==='ready'&&e.roles.length));assert.ok(es.every(e=>e.source===WANG_FIRE_BELL_PASSAGE_SOURCES[e.fact.id]));
});

test('铃同度尚未核时保留未知，不以缺少记录标成没有跨段位置差异',()=>{
 const c=candidate(),origin=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='贪狼'));for(const branches of [[],null,[{id:'bell',pairMatched:null}]])assert.equal(reviewWangCareerFireBellPassages(origin,branches).crossScopeExample,null);assert.equal(reviewWangCareerFireBellPassages(origin,[{id:'bell',pairMatched:false}]).crossScopeExample,false);for(const o of [null,{...origin,name:'错宫'},{...origin,branch:'错支'},{...origin,ganzhi:'甲错'}]){assert.equal(reviewWangCareerFireBellPassages(o).status,'held');assert.deepEqual(reviewWangCareerFireBellPassages(o).rows,[]);}
});

test('生年身份不足不擦去已知宫位的段落采用差异，旧宫架则不能补作已知上下文',()=>{
 const a=candidate(),b=candidate({date:'1980-10-15',time:'16:30'});for(const c of [a,b])c.chart.rawDates.chineseDate.yearly=[];const r=compareSynthesizedReadings([{id:'a',result:buildWangCareerFireBellSynthesis(a)},{id:'b',result:buildWangCareerFireBellSynthesis(b)}]).find(r=>r.id===id);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.ok(r.knownDifferences.some(d=>d.left.fact.scope==='wang-career-fire-bell-passage'));
 const c=candidate();c.chart.palaces=structuredClone(candidate({time:'10:30'}).chart.palaces);const s=buildWangCareerFireBellSynthesis(c);assert.equal(finding(s).status,'held');assert.equal(finding(s).condition.passageScope.status,'held');assert.ok(!s.evidence.some(e=>e.fact.scope==='wang-career-fire-bell-passage'));
});

test('换浏览年月不改变本命段落采用，命宫的限定不会因运限宫名移动而偷换',()=>{
 const c=candidate(),expected=scope(c);for(const date of ['2027-06-15','2033-06-15']){const p=professionalPeriods(c,date),r=buildTopicReading(c,'career',p,{date,timeIndex:0});assert.deepEqual(finding(r.sourceReview).condition.passageScope,expected);}
});

test('晋升依据链保留段落说明及耗类待核，三份同源段落不当作三份事件支持',()=>{
 const c=candidate(),date='2027-06-15',q={date,timeIndex:0},p=professionalPeriods(c,date),s=synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),analyzeZiweiLayers(c,'career',p,q)),interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升',referenceDate:'2026-12-05'}),event=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date}).events.find(e=>e.id==='promotion'),entry=event.argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);assert.equal(entry.status,'held');assert.ok(entry.pending.some(r=>r.id.includes('-hao:')));assert.equal(entry.facts.filter(e=>e.fact.scope==='wang-career-fire-bell-passage').length,3);assert.equal(event.argument.outcomeStatus,'unresolved');assert.equal(event.argument.score,undefined);
});
