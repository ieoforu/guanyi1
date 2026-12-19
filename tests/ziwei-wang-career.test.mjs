import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangCareerTanLang,buildWangCareerSynthesis,WANG_CAREER_SOURCE,WANG_CAREER_NAMED_STARS} from '../src/ziweiWangCareer.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1990-06-02',time:'14:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0},id='source:wang:career:tan-lang';
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],finding=r=>r.findings.find(f=>f.id===id),row=(r,name)=>r.rows.find(r=>r.name===name);
const remove=(c,name)=>{for(const p of c.chart.palaces)for(const key of ['majorStars','supportStars','adjectiveStars'])p[key]=p[key].filter(s=>s.name!==name);};
const synth=c=>{const p=professionalPeriods(c,date);return synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),analyzeZiweiLayers(c,'career',p,q));};

test('官禄节引的点名九曜、页码与省略范围固定，未补成完整职业或事件规则',()=>{
 assert.deepEqual(WANG_CAREER_NAMED_STARS,['天官','天福','恩光','天贵','三台','八座','台辅','封诰','天巫']);assert.ok(!WANG_CAREER_NAMED_STARS.includes('天寿'));assert.ok(WANG_CAREER_SOURCE.pages.includes(158)&&WANG_CAREER_SOURCE.pages.includes(159));assert.match(WANG_CAREER_SOURCE.identity,/含省略号/);
 const r=reviewWangCareerTanLang(candidate());assert.equal(r.applies,true);assert.equal(r.status,'partial');assert.equal(r.sourceRuleComplete,false);assert.deepEqual(r.requirements.map(r=>r.id),['wang-career-excerpt','wang-career-categories','wang-career-quantifiers']);assert.match(r.boundary,/未把点名九曜全到齐设成/);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('真实贪狼官禄盘逐项列同度、三合与对宫，不能把八座拱照改称三合会照',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewWangCareerTanLang(c);assert.equal(r.anchor.name,'官禄');assert.equal(r.anchor.branch,'卯');assert.equal(r.transformsComplete,true);assert.equal(r.rows.length,10);assert.equal(r.transforms.length,4);
 assert.equal(row(r,'贪狼').nativeRelation,'本宫原位同度');assert.equal(row(r,'天官').nativeRelation,'三合原位会照');assert.equal(row(r,'八座').nativeRelation,'对宫原位拱照');assert.equal(row(r,'八座').origin.name,'夫妻');assert.equal(row(r,'天福').readingState,'outside-scope');assert.ok(r.transforms.some(r=>r.kind==='权'&&r.name==='武曲'&&r.nativeInQuartet));assert.equal(JSON.stringify(c),before);
});

test('原位不在官禄时不套入条文，不要求无关杂曜清单，也不将不适用当作事业否定',()=>{
 const c=candidate({date:'1990-06-15',time:'12:00'});c.chart.palaces[0].adjectiveStars=undefined;const r=reviewWangCareerTanLang(c),s=buildWangCareerSynthesis(c);assert.equal(r.applies,false);assert.equal(r.status,'ready');assert.equal(r.rows.length,1);assert.deepEqual(r.requirements,[]);assert.equal(finding(s).status,'ready');assert.match(finding(s).text,/不套入贪狼原位坐官禄/);assert.ok(!s.evidence.some(e=>e.fact.scope==='wang-career-star-in-reading'));
});

test('点名杂曜缺失、重复或完整参照不足时保留已知原位，资料不足不当作未见',()=>{
 for(const duplicate of [false,true]){const c=candidate();if(duplicate)c.chart.palaces[0].adjectiveStars.push({name:'天官'});else remove(c,'天官');const r=reviewWangCareerTanLang(c);assert.equal(row(r,'天官').status,'held');assert.equal(row(r,'恩光').status,'ready');assert.ok(r.requirements.some(r=>r.id==='wang-career-star:天官'));assert.doesNotThrow(()=>buildWangCareerSynthesis(c));}
 const c=candidate();c.chart.palaces[0].adjectiveStars=undefined;const r=reviewWangCareerTanLang(c);assert.equal(r.borrowingComplete,false);assert.equal(row(r,'八座').readingState,'native');assert.equal(row(r,'天福').readingState,'held');assert.ok(r.requirements.some(r=>r.id==='wang-career-borrowing'));
});

test('缺主星、错宫干与重复承化原位暂停相应前提，不由辅星补造适用入口',()=>{
 for(const change of [c=>remove(c,'贪狼'),c=>c.chart.palaces[0].ganzhi='甲错']){const c=candidate();change(c);assert.equal(reviewWangCareerTanLang(c).status,'held');assert.equal(finding(buildWangCareerSynthesis(c)).status,'held');}
 const c=candidate();c.chart.palaces[0].adjectiveStars.push({name:'武曲'});const r=reviewWangCareerTanLang(c);assert.equal(r.transforms.find(r=>r.name==='武曲').status,'held');assert.ok(r.requirements.some(r=>r.id==='wang-career-transformation:权'));assert.doesNotThrow(()=>buildWangCareerSynthesis(c));assert.equal(reviewWangCareerTanLang(null).status,'held');
});

test('四化明确沿当前所选表，庚干科星差异保留，损坏生年身份不填入未知四化',()=>{
 const a=reviewWangCareerTanLang(candidate()),b=reviewWangCareerTanLang(candidate({transformationTable:'transcription'}));assert.equal(a.transforms.find(r=>r.kind==='科').name,'太阴');assert.equal(b.transforms.find(r=>r.kind==='科').name,'天府');assert.equal(a.sourceRuleComplete,false);assert.equal(b.sourceRuleComplete,false);
 const c=candidate();c.chart.rawDates.chineseDate.yearly=[];const r=reviewWangCareerTanLang(c);assert.equal(r.transformsComplete,false);assert.deepEqual(r.transforms,[]);assert.ok(r.requirements.some(r=>r.id==='wang-career-transformations'));assert.equal(row(r,'天官').status,'ready');assert.equal(finding(buildWangCareerSynthesis(c)).status,'held');
});

test('事业综合接入独立王氏有限条件，事实保留本条角色且不混入张氏网页规则',()=>{
 const c=candidate(),s=synth(c),f=finding(s),es=evidenceForZiweiFinding(s,f);assert.equal(f.status,'held');assert.ok(s.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));assert.ok(!s.methods.find(m=>m.id==='zhang-reference').findingIds.includes(id));assert.equal(new Set(f.refs).size,f.refs.length);assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);
 assert.ok(es.every(e=>e.roles.length&&e.roles.every(role=>role.startsWith('官禄'))));assert.ok(es.some(e=>e.fact.scope==='wang-career-star-in-reading'&&e.fact.name==='八座'&&e.fact.nativeRelation==='对宫原位拱照'));assert.ok(es.some(e=>e.fact.scope==='wang-career-tan-lang-condition'&&e.fact.status==='held'));assert.equal(f.condition.sourceRuleComplete,false);
 for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='career'))assert.equal(finding(buildTopicReading(c,t.id).sourceReview),undefined);
});

test('正式晋升论证保留节引、分类及门槛待核，不把列出位置当成职业或应期结论',()=>{
 const s=synth(candidate()),interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升，仅代理职责不算',referenceDate:'2026-12-04'}),event=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date}).events.find(e=>e.id==='promotion'),entry=event.argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);
 assert.ok(entry);assert.equal(entry.status,'held');assert.ok(entry.facts.length);assert.ok(entry.pending.some(r=>r.id==='wang-career-excerpt'));assert.ok(entry.pending.some(r=>r.id==='wang-career-quantifiers'));assert.equal(event.argument.outcomeStatus,'unresolved');assert.match(entry.qualification,/不能由贪狼/);assert.equal(event.argument.score,undefined);
});

test('出生候选改变原位适用入口时保留已知差异，同样待核不计完整规则一致',async()=>{
 const packet=buildProfessionalChart({...input,time:'14:59',rangeEnd:'1990-06-02T15:01'}),r=await compareZiweiSynthesis(packet,'career',date,0,{yieldControl:()=>Promise.resolve()}),f=r.rows.find(r=>r.id===id);
 assert.equal(f.status,'held');assert.equal(f.hasDifferences,true);assert.ok(f.knownDifferences.some(d=>d.left.fact.scope==='natal-source-review'&&d.left.fact.name==='贪狼'));assert.ok(r.argumentSteps.find(s=>s.id==='theme').rowIds.includes(id));
});
