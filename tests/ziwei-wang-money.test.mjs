import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangMoneyTianLiang,buildWangMoneySynthesis,WANG_MONEY_TIAN_LIANG_SOURCE,WANG_MONEY_TIAN_LIANG_PREMISE} from '../src/ziweiWangMoney.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1990-06-01',time:'10:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',q={date,timeIndex:0},id='source:wang:money:tian-liang';
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],row=(r,name)=>r.rows.find(r=>r.name===name),finding=r=>r.findings.find(f=>f.id===id),remove=(c,name)=>{for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars'])p[k]=p[k].filter(s=>s.name!==name);};
const synth=(c,d=date)=>{const h=professionalPeriods(c,d),q={date:d,timeIndex:0};return synthesizeZiweiTopic(buildTopicReading(c,'money',h,q),analyzeZiweiLayers(c,'money',h,q));};

test('按指定文件第145页图像校对，会合前提明确为太阴，证据身份与条文页码固定',()=>{
 assert.deepEqual(WANG_MONEY_TIAN_LIANG_PREMISE,{star:'太阴',page:145,clause:'必须会合太阴'});assert.match(WANG_MONEY_TIAN_LIANG_SOURCE.locator,/太阴/);
 const c=candidate(),r=reviewWangMoneyTianLiang(c),s=buildWangMoneySynthesis(c),f=finding(s),es=evidenceForZiweiFinding(s,f);assert.deepEqual(r.premise,WANG_MONEY_TIAN_LIANG_PREMISE);assert.deepEqual(f.condition.premise,r.premise);assert.ok(f.refs.includes('wang:money-reading:太阴'));assert.ok(!f.refs.includes('wang:money-reading:太阳'));assert.ok(es.some(e=>e.fact.scope==='natal-source-review'&&e.fact.name==='太阴'&&e.roles.every(role=>role.includes('太阴'))));assert.match(f.title,/太阴/);assert.match(f.text,/第145页所列会合对象为太阴/);assert.equal(f.status,'held');assert.equal(f.condition.sourceRuleComplete,false);
});

test('太阴修正不挪动原星，也不把太阳的财帛同宫身份计作这一条文的会合前提',()=>{
 const c=candidate(),before=JSON.stringify(c),s=buildWangMoneySynthesis(c),f=finding(s),es=evidenceForZiweiFinding(s,f),sun=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='太阳')),moon=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='太阴'));assert.equal(sun.name,'财帛');assert.equal(moon.name,'官禄');assert.ok(es.some(e=>e.fact.scope==='natal-source-review'&&e.fact.name==='太阴'&&e.fact.palace==='官禄'));assert.ok(!es.some(e=>e.fact.scope==='natal-source-review'&&e.fact.name==='太阳'));assert.equal(JSON.stringify(c),before);
});

test('天梁坐财帛的实际盘保留太阴与四煞、空劫原位，两个未核前提不补成通过',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewWangMoneyTianLiang(c);assert.equal(r.status,'partial');assert.equal(r.applies,true);assert.equal(r.sourceRuleComplete,false);assert.equal(row(r,'太阴').readingState,'native');assert.equal(row(r,'陀罗').readingState,'opposite-reference');assert.equal(row(r,'地空').readingState,'outside-scope');assert.ok(r.requirements.some(r=>r.id==='wang-money-moving-stars'));assert.ok(r.requirements.some(r=>r.id==='wang-money-four-or-six'));assert.deepEqual(r.termGroups.four,['火星','铃星','擎羊','陀罗']);assert.deepEqual(r.termGroups.empty,['地空','地劫']);assert.equal(r.termGroups.adoption,'held');assert.equal(JSON.stringify(c),before);assert.equal(r.score,undefined);assert.ok(WANG_MONEY_TIAN_LIANG_SOURCE.pages.includes(106)&&WANG_MONEY_TIAN_LIANG_SOURCE.pages.includes(145));
});

test('太阳在范围外的真实盘仍核太阴，不把另一颗星的位置替代原文前提',()=>{
 const r=reviewWangMoneyTianLiang(candidate({date:'1990-06-02',time:'00:30'}));assert.equal(r.applies,true);assert.equal(r.borrowingComplete,true);assert.equal(row(r,'太阴').readingState,'native');assert.equal(row(r,'太阴').origin.name,'官禄');assert.equal(row(r,'太阳'),undefined);assert.equal(row(r,'太阴').status,'ready');assert.ok(row(r,'太阴').origin);assert.equal(r.status,'partial');assert.match(r.boundary,/不确定收入/);assert.equal(r.outcomeStatus,undefined);
});

test('财帛空宫参照福德天梁不等于天梁原位坐财帛，不套入条文及待核前提',()=>{
 const c=candidate({date:'1990-06-08'}),p=c.chart.palaces.find(p=>p.name==='财帛');assert.equal(p.majorStars.length,0);const r=reviewWangMoneyTianLiang(c),s=buildWangMoneySynthesis(c);assert.equal(r.status,'ready');assert.equal(r.applies,false);assert.equal(r.origin.name,'福德');assert.deepEqual(r.requirements,[]);assert.equal(finding(s).status,'ready');assert.match(finding(s).text,/当前不套入这一条文/);assert.ok(!s.evidence.some(e=>e.fact.scope==='wang-money-star-in-reading'));
});

test('成员缺失或重复暂停对应检查，缺杂曜时仍保留已知太阴而不补出完整未见',()=>{
 for(const duplicate of [false,true]){const c=candidate();if(duplicate)c.chart.palaces[0].adjectiveStars.push({name:'火星'});else remove(c,'火星');const r=reviewWangMoneyTianLiang(c);assert.equal(r.status,'partial');assert.equal(row(r,'火星').status,'held');assert.ok(r.requirements.some(r=>r.id==='wang-money-star:火星'));assert.equal(row(r,'太阴').status,'ready');}
 const c=candidate();c.chart.palaces[0].adjectiveStars=undefined;const r=reviewWangMoneyTianLiang(c);assert.equal(r.borrowingComplete,false);assert.equal(row(r,'太阴').readingState,'native');assert.equal(row(r,'地空').readingState,'held');assert.ok(row(r,'地空').origin);assert.ok(r.requirements.some(r=>r.id==='wang-money-borrowing'));
});

test('缺主星或错宫干不能确认适用入口；不适用条文不要求无关借星清单',()=>{
 for(const change of [c=>remove(c,'天梁'),c=>c.chart.palaces[0].ganzhi='甲错']){const c=candidate();change(c);const r=reviewWangMoneyTianLiang(c);assert.equal(r.status,'held');assert.equal(r.applies,undefined);assert.ok(r.requirements.length);}
 const c=candidate({date:'1990-06-15',time:'12:00'});c.chart.palaces[0].adjectiveStars=undefined;const r=reviewWangMoneyTianLiang(c);assert.equal(r.applies,false);assert.equal(r.status,'ready');assert.deepEqual(r.requirements,[]);assert.equal(reviewWangMoneyTianLiang(null).status,'held');
});

test('独立王氏条文进入财务主题，原位与参照路径分别可追溯，张氏待核性格条件保持原状',()=>{
 const c=candidate(),s=synth(c),f=finding(s),es=evidenceForZiweiFinding(s,f);assert.equal(f.status,'held');assert.ok(s.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));assert.ok(!s.methods.find(m=>m.id==='zhang-reference').findingIds.includes(id));assert.equal(s.findings.find(f=>f.id==='source:money:temperament').status,'held');
 assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);assert.equal(new Set(f.refs).size,f.refs.length);assert.ok(es.filter(e=>e.fact.scope==='natal-source-review').every(e=>e.roles.every(role=>role.startsWith('财帛'))));const earth=es.find(e=>e.fact.scope==='wang-money-star-in-reading'&&e.fact.name==='陀罗');assert.equal(earth.fact.readingState,'opposite-reference');assert.ok(earth.fact.routes.some(r=>r.kind==='opposite-reference'));assert.ok(es.some(e=>e.fact.scope==='wang-money-tian-liang-condition'&&e.fact.status==='held'));
 for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='money'))assert.equal(finding(buildTopicReading(c,t.id).sourceReview),undefined);
});

test('实际回款论证保留这条太阴与附加条件的待核，不把位置联系当作到账或投资指令',()=>{
 const c=candidate(),s=synth(c),i=interpretZiweiQuestion({question:'2027年客户货款能到账吗？',criterion:'2027年客户货款实际到账',referenceDate:'2026-12-04'}),event=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'money',date}).events[0],e=event.argument.steps.find(s=>s.id==='theme').entries.find(e=>e.id===id);assert.ok(e);assert.equal(e.status,'held');assert.ok(e.pending.some(p=>p.id==='wang-money-four-or-six'));assert.ok(e.pending.some(p=>p.id==='wang-money-moving-stars'));assert.ok(e.facts.length);assert.equal(event.argument.outcomeStatus,'unresolved');assert.match(e.qualification,/不形成交易指令/);assert.equal(event.argument.score,undefined);
});

test('本命条文不随查询年份改写，真实候选适用与不适用并存时保留已核原位差异',async()=>{
 const c=candidate();assert.deepEqual(finding(synth(c)),finding(synth(c,'2028-06-15')));
 const packet=buildProfessionalChart({...input,time:'10:59',rangeEnd:'1990-06-01T11:01'}),r=await compareZiweiSynthesis(packet,'money',date,0,{yieldControl:()=>Promise.resolve()}),a=r.rows.find(r=>r.id===id);assert.equal(a.status,'held');assert.equal(a.hasDifferences,true);assert.ok(a.values.some(v=>v.available)&&a.values.some(v=>!v.available));assert.ok(a.knownDifferences.some(d=>d.left.fact.scope==='natal-source-review'&&d.left.fact.name==='天梁'));assert.ok(r.argumentSteps.find(s=>s.id==='theme').rowIds.includes(id));
});
