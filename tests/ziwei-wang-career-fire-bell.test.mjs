import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangCareerFireBell,buildWangCareerFireBellSynthesis,WANG_CAREER_FIRE_BELL_SOURCE} from '../src/ziweiWangCareerFireBell.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings,compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1980-08-15',time:'14:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0},id='source:wang:career:fire-bell';
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],branch=(r,key)=>r.branches.find(b=>b.id===key),finding=s=>s.findings.find(f=>f.id===id);
const move=(c,name,branchIndex)=>{let star;for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars']){const found=p[k].find(s=>s.name===name);if(found){star={s:found,k};p[k]=p[k].filter(s=>s!==found);}}c.chart.palaces.find(p=>p.branchIndex===branchIndex)[star.k].push(star.s);};
const remove=(c,name)=>{for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars'])p[k]=p[k].filter(s=>s.name!==name);};
const clearKnown=()=>{const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='官禄');for(const name of ['火星','擎羊'])move(c,name,(anchor.branchIndex+1)%12);return c;};
const synth=c=>{const p=professionalPeriods(c,q.date);return synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),analyzeZiweiLayers(c,'career',p,q));};

test('火铃分支定位同一独立网页转录的排除段，不把文献位置复查改成投机许可',()=>{
 assert.match(WANG_CAREER_FIRE_BELL_SOURCE.url,/761380840/);assert.match(WANG_CAREER_FIRE_BELL_SOURCE.locator,/193—194/);assert.deepEqual(WANG_CAREER_FIRE_BELL_SOURCE.review,{transcription:true,sectionContext:true,facsimile:false,edition:false});const r=reviewWangCareerFireBell(candidate());assert.equal(r.sourceRuleComplete,false);assert.match(r.boundary,/不会输出投机许可/);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('实际铃贪官禄同度盘仍见擎羊原位四正，已知排除障碍不被同度入口抵消',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewWangCareerFireBell(c),b=branch(r,'bell');assert.equal(r.status,'ready');assert.equal(b.pairMatched,true);assert.equal(b.exclusion,'not-met');assert.deepEqual(b.blockers.map(m=>m.name),['擎羊']);assert.ok(['三合原位会照','对宫原位拱照'].includes(b.blockers[0].relation));assert.equal(branch(r,'fire').pairMatched,false);assert.match(b.text,/不据此推出相反的事件/);assert.equal(JSON.stringify(c),before);
});

test('同度与三合、对宫严格分开；缺星、重复原位及清单缺损不当作入口未成立',()=>{
 for(const offset of [4,6,8]){const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='官禄');move(c,'铃星',(anchor.branchIndex+offset)%12);const b=branch(reviewWangCareerFireBell(c),'bell');assert.equal(b.pairMatched,false);assert.equal(b.status,'not-applied');assert.deepEqual(b.requirements,[]);}
 for(const change of [c=>remove(c,'铃星'),c=>c.chart.palaces[0].adjectiveStars.push({name:'铃星'}),c=>c.chart.palaces[0].adjectiveStars=undefined]){const c=candidate();change(c);const b=branch(reviewWangCareerFireBell(c),'bell');assert.equal(b.pairMatched,null);assert.equal(b.status,'held');assert.ok(b.requirements.length);}
});

test('完整参照已核便解除该项待核，煞劫耗分类仍不由空清单证明齐备',()=>{
 const c=clearKnown(),r=reviewWangCareerFireBell(c),b=branch(r,'bell');assert.equal(r.status,'partial');assert.equal(b.pairMatched,true);assert.equal(b.exclusion,'held');assert.deepEqual(b.blockers,[]);assert.equal(b.requirements.length,3);assert.ok(b.requirements.some(r=>r.id.includes('four-six')));assert.ok(b.requirements.some(r=>r.id.includes('-jie:')));assert.ok(b.requirements.some(r=>r.id.includes('-hao:')));assert.ok(!b.requirements.some(r=>r.id.includes('-reference:')));assert.equal(r.reference.status,'ready');assert.equal(finding(buildWangCareerFireBellSynthesis(c)).status,'held');
});

test('缺生年忌身份不抹去已知擎羊障碍；没有该障碍时未知忌必须单列待核',()=>{
 const c=candidate();c.chart.rawDates.chineseDate.yearly=[];assert.equal(branch(reviewWangCareerFireBell(c),'bell').exclusion,'not-met');
 const a=clearKnown();a.chart.rawDates.chineseDate.yearly=[];const b=branch(reviewWangCareerFireBell(a),'bell');assert.equal(b.exclusion,'held');assert.ok(b.requirements.some(r=>r.id.endsWith(':ji')));
});

test('四煞与刑忌跨分类的羊陀各保留一个原位及多个分类，不增加阻碍次数',()=>{
 const c=candidate({date:'1980-12-15',time:'06:30'}),r=reviewWangCareerFireBell(c),b=branch(r,'bell');assert.equal(b.blockers.filter(m=>m.name==='擎羊').length,1);assert.deepEqual(b.blockers.find(m=>m.name==='擎羊').categories,['四煞','刑曜']);assert.deepEqual(b.blockers.find(m=>m.name==='陀罗').categories,['四煞','忌曜']);const s=buildWangCareerFireBellSynthesis(c),f=finding(s),es=evidenceForZiweiFinding(s,f);assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);assert.equal(es.filter(e=>e.fact.name==='擎羊').length,1);assert.ok(es.every(e=>e.roles.length));assert.ok(es.filter(e=>e.fact.scope==='wang-career-fire-bell-position').every(e=>e.source.url.includes('docs.iztro.com')));
});

test('未坐官禄时不要求无关排除资料，旧候选整套宫架不能进入条文',()=>{
 const c=candidate({date:'1990-06-15',time:'12:00'});c.chart.palaces[0].adjectiveStars=undefined;c.chart.rawDates.chineseDate.yearly=[];const r=reviewWangCareerFireBell(c);assert.equal(r.status,'ready');assert.equal(r.applies,false);assert.deepEqual(r.requirements,[]);assert.ok(r.branches.every(b=>b.status==='not-applied'));
 const a=candidate();a.chart.palaces=structuredClone(candidate({time:'10:30'}).chart.palaces);assert.equal(reviewWangCareerFireBell(a).status,'held');assert.equal(reviewWangCareerFireBell(null).status,'held');
});

test('事业综合和晋升论证保留同度与排除两步，其他主题不引入，分类齐备不确定结果',()=>{
 const c=candidate(),s=synth(c),f=finding(s);assert.equal(f.status,'ready');assert.ok(s.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));assert.ok(!s.methods.find(m=>m.id==='zhang-reference').findingIds.includes(id));const interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升',referenceDate:'2026-12-05'}),event=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date:q.date}).events.find(e=>e.id==='promotion'),entry=event.argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);assert.equal(entry.status,'limited');assert.equal(event.argument.outcomeStatus,'unresolved');assert.match(entry.qualification,/投机许可/);
 const held=synth(clearKnown());assert.equal(finding(held).status,'held');const eventHeld=reviewZiweiEventEvidence({interpretation,synthesis:held,topicId:'career',date:q.date}).events.find(e=>e.id==='promotion').argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);assert.ok(eventHeld.pending.some(r=>r.id.includes('-hao:')));
 for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='career'))assert.equal(finding(buildTopicReading(c,t.id).sourceReview),undefined);
});

test('同样待核仍识别已知原位差异，实际出生时段候选沿主题步骤独立比较',async()=>{
 const a=clearKnown(),b=clearKnown(),anchor=b.chart.palaces.find(p=>p.name==='官禄');move(b,'火星',(anchor.branchIndex+2)%12);const row=compareSynthesizedReadings([{id:'a',result:buildWangCareerFireBellSynthesis(a)},{id:'b',result:buildWangCareerFireBellSynthesis(b)}]).find(r=>r.id===id);assert.equal(row.status,'held');assert.equal(row.hasDifferences,true);assert.ok(row.knownDifferences.some(d=>d.left.fact.name==='火星'));
 const packet=buildProfessionalChart({...input,time:'14:59',rangeEnd:'1980-08-15T15:01'}),r=await compareZiweiSynthesis(packet,'career',q.date,0,{yieldControl:()=>Promise.resolve()}),f=r.rows.find(r=>r.id===id);assert.ok(f.hasDifferences);assert.ok(r.argumentSteps.find(s=>s.id==='theme').rowIds.includes(id));
});

test('另一火铃是否属于其余明确保留待核，不把词义未明的对象直接判成障碍',()=>{
 const r=reviewWangCareerFireBell(candidate({date:'1980-03-01',time:'08:30'})),b=branch(r,'bell');assert.equal(b.pairMatched,true);assert.equal(b.exclusion,'held');assert.deepEqual(b.blockers,[]);assert.deepEqual(b.otherFireBell.map(m=>m.name),['火星']);assert.ok(b.requirements.some(r=>r.id==='wang-career-fire-bell-other:bell'));
});

test('真实火贪盘中的同曜生年忌身份独立保留，不以同度抵消忌的排除障碍',()=>{
 const c=candidate({date:'1983-09-15',time:'16:30'}),r=reviewWangCareerFireBell(c),b=branch(r,'fire');assert.equal(b.pairMatched,true);assert.equal(b.exclusion,'not-met');const ji=b.blockers.find(m=>m.kind==='忌');assert.equal(ji.name,'贪狼');assert.equal(ji.stem,'癸');assert.equal(ji.relation,'同度');assert.ok(r.positions.some(p=>p.name==='贪狼'&&!p.kind));assert.ok(r.positions.some(p=>p.name==='贪狼'&&p.kind==='忌'));assert.equal(r.sourceRuleComplete,false);
});
