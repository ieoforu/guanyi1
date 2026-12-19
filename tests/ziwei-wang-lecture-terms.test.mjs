import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangLectureCareerTerms,buildWangLectureCareerTermsSynthesis,WANG_LECTURE_TERMS_SOURCE,WANG_LECTURE_TERM_GROUPS,WANG_LECTURE_FLOW_SYMBOLS} from '../src/ziweiWangLectureTerms.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
import {ziweiArgumentFindingStep} from '../src/ziweiEventArgument.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],periods=c=>professionalPeriods(c,q.date,q.timeIndex),scope=(r,key)=>r.scopes.find(s=>s.key===key),group=(s,key)=>s.groups.find(g=>g.id===key),row=(s,name)=>s.groups.flatMap(g=>g.members).find(m=>m.displayName===name);
const review=(c,p=periods(c),query=q)=>reviewWangLectureCareerTerms(c,p,query),synth=c=>buildWangLectureCareerTermsSynthesis(c,periods(c),q);
const remove=(c,name)=>{for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars'])p[k]=p[k].filter(s=>s.name!==name);};

test('讲义术语保留转录身份，四煞空劫分别列，刑忌的重叠成员不凭软件类型改名',()=>{
 assert.match(WANG_LECTURE_TERMS_SOURCE.url,/761380840/);assert.match(WANG_LECTURE_TERMS_SOURCE.locator,/57—60/);assert.deepEqual(WANG_LECTURE_TERMS_SOURCE.review,{transcription:true,facsimile:false,edition:false});
 assert.deepEqual(Object.fromEntries(WANG_LECTURE_TERM_GROUPS.map(g=>[g.id,g.stars])),{fu:['左辅','右弼','天魁','天钺'],zu:['文昌','文曲','禄存','天马'],four:['火星','铃星','擎羊','陀罗'],empty:['地空','地劫'],xing:['擎羊','天刑'],ji:['陀罗']});assert.deepEqual(Object.keys(WANG_LECTURE_FLOW_SYMBOLS),['魁','钺','禄','羊','陀','昌','曲']);assert.equal(WANG_LECTURE_TERM_GROUPS.find(g=>g.id==='ji').includesJi,true);
 const c=candidate();for(const p of c.chart.palaces)for(const k of ['majorStars','supportStars','adjectiveStars'])for(const s of p[k])s.type='arbitrary';assert.equal(review(c).status,'ready');
});

test('本命及限年各自以命福官禄定位，同名本命与流曜分别保留身份且不改输入',()=>{
 const c=candidate(),p=periods(c),before=JSON.stringify([c,p]),r=review(c,p);assert.equal(r.status,'ready');assert.equal(r.sourceRuleComplete,false);
 for(const s of r.scopes){assert.deepEqual(s.targets.map(t=>t.name),['命宫','福德','官禄']);for(const t of s.targets){const names=s.key==='natal'?c.chart.palaces.map(p=>p.name):p[s.key].palaceNames;assert.equal(names[t.landing.index],t.name);assert.deepEqual(t.surrounding.map(p=>p.relation),['本宫','三合','三合','对宫']);}}
 const y=scope(r,'yearly');assert.equal(row(y,'本命天魁').sourceScope,'natal');assert.equal(row(y,'流魁').sourceScope,'yearly');assert.notEqual(row(y,'本命天魁').id,row(y,'流魁').id);assert.ok(y.excluded.includes('流马')&&y.excluded.includes('年解'));assert.ok(!y.groups.some(g=>g.members.some(m=>['流马','流喜','流鸾','年解'].includes(m.displayName))));assert.equal(JSON.stringify([c,p]),before);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('同一擎羊及陀罗的跨分类角色引用同一物理事实，不复制星数和不串其他条目角色',()=>{
 const s=synth(candidate()),id='wang:lecture-term:position:natal:擎羊',e=s.evidence.filter(e=>e.id===id);assert.equal(e.length,1);assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);
 const natal=s.findings[0],es=evidenceForZiweiFinding(s,natal),yang=es.find(e=>e.id===id);assert.deepEqual(yang.roles,['本命四煞定义与所列位置','本命刑曜定义与所列位置']);assert.ok(!yang.roles.some(r=>r.includes('流年')));assert.equal(natal.refs.filter(ref=>ref===id).length,1);assert.ok(e[0].roles.some(r=>r.includes('大限')));assert.match(yang.source.url,/docs.iztro.com/);assert.ok(es.filter(e=>e.fact.scope==='wang-lecture-term-group').every(e=>e.source.url===WANG_LECTURE_TERMS_SOURCE.url));
});

test('缺漏、重复、错位或错层的单颗流曜只暂停相应分类，保留其他六颗与本命',()=>{
 for(const change of ['missing','duplicate','position','scope']){
  const c=candidate(),p=periods(c),a=p.yearly.stars,from=a.findIndex(a=>a.some(s=>s.name==='流魁')),r=a[from].find(s=>s.name==='流魁');
  if(change==='duplicate')a[(from+1)%12].push({...r});else if(change==='scope')r.scope='decadal';else{a[from]=a[from].filter(s=>s!==r);if(change==='position')a[(from+1)%12].push(r);}
  const result=review(c,p),y=scope(result,'yearly');assert.equal(y.flowStatus,'held');assert.equal(group(y,'fu').status,'held');assert.equal(row(y,'流魁').status,'held');assert.equal(row(y,'流魁').origin,null);assert.equal(row(y,'流钺').status,'ready');assert.equal(group(y,'zu').status,'ready');assert.equal(group(y,'four').status,'ready');assert.equal(group(y,'empty').status,'ready');assert.equal(scope(result,'natal').status,'ready');assert.equal(scope(result,'decadal').status,'ready');
 }
});

test('流曜清单缺损不能当作没有；不在文献流曜条目里的软件流马变化不污染已核七曜',()=>{
 const c=candidate(),p=periods(c);p.yearly.stars[0]=undefined;let y=scope(review(c,p),'yearly');assert.equal(group(y,'fu').status,'held');assert.equal(group(y,'empty').status,'ready');assert.equal(row(y,'流羊').status,'held');
 const a=periods(c);for(const rs of a.yearly.stars)for(const s of rs)if(s.name==='流马')s.scope='unverified';y=scope(review(c,a),'yearly');assert.equal(y.status,'ready');assert.ok(y.excluded.includes('流马'));assert.equal(row(y,'流马'),undefined);
});

test('化忌单独按所选天干表项及唯一原位核对，其他三化损坏不抹去已知忌',()=>{
 for(const table of [undefined,'transcription']){
  const c=candidate({transformationTable:table}),p=periods(c),r=review(c,p);for(const s of r.scopes){const ji=group(s,'ji').members.filter(m=>m.kind==='忌');assert.ok(ji.every(m=>m.status==='ready'));for(const m of ji)assert.equal(m.name,c.options.config.mutagens[m.stem][3]);}
  p.yearly.mutagen[0]='错星';assert.equal(group(scope(review(c,p),'yearly'),'ji').status,'ready');p.yearly.mutagen[3]='错星';const y=scope(review(c,p),'yearly');assert.equal(group(y,'ji').status,'held');assert.equal(group(y,'four').status,'ready');
 }
 const c=candidate();c.chart.rawDates.chineseDate.yearly=[];const r=review(c);assert.equal(group(scope(r,'natal'),'ji').status,'held');assert.equal(group(scope(r,'natal'),'fu').status,'ready');assert.equal(row(scope(r,'yearly'),'流陀').status,'ready');
});

test('主辅杂曜缺失或同名重复不算未见，仍可追溯其他已核原位',()=>{
 for(const duplicate of [false,true]){const c=candidate();if(duplicate)c.chart.palaces[0].adjectiveStars.push({name:'擎羊'});else remove(c,'擎羊');const n=scope(review(c),'natal');assert.equal(group(n,'four').status,'held');assert.equal(group(n,'xing').status,'held');assert.equal(group(n,'fu').status,'ready');assert.equal(row(n,'本命陀罗').status,'ready');}
 const c=candidate();c.chart.palaces[0].adjectiveStars=undefined;const n=scope(review(c),'natal');assert.ok(n.groups.every(g=>g.status==='held'));assert.equal(row(n,'本命天魁').status,'ready');assert.equal(reviewWangLectureCareerTerms(null).status,'held');
});

test('缺当前查询只列本命，旧查询和童限不套入当前大限，已核本命仍可阅读',()=>{
 const c=candidate(),p=periods(c);assert.deepEqual(reviewWangLectureCareerTerms(c,p).scopes.map(s=>s.key),['natal']);
 const r=review(c,p,{date:'2035-06-15',timeIndex:0});assert.equal(scope(r,'natal').status,'ready');assert.equal(scope(r,'yearly').status,'held');assert.equal(scope(r,'yearly').groups.length,0);
 const child=candidate({date:'2027-06-01'}),ch=review(child);assert.equal(scope(ch,'decadal').status,'not-started');assert.equal(scope(ch,'decadal').groups.length,0);assert.equal(scope(ch,'yearly').status,'ready');
});

test('事业综合纳入本命主题及两个时间入口，其他主题不引入事业术语',()=>{
 const c=candidate(),p=periods(c),r=buildTopicReading(c,'career',p,q).sourceReview,ids=['source:wang:career:lecture-terms','source:wang:reading:decadal-career-terms','source:wang:reading:yearly-career-terms'];
 for(const [i,id] of ids.entries()){const f=r.findings.find(f=>f.id===id);assert.ok(f);assert.equal(f.status,'ready');assert.equal(f.condition.sourceRuleComplete,false);assert.match(f.qualification,/完整取舍仍分别处理/);assert.equal(ziweiArgumentFindingStep(id,'career'),i===0?'theme':'time');}
 for(const t of PROFESSIONAL_TOPICS.filter(t=>t.id!=='career'))assert.ok(!buildTopicReading(c,t.id).sourceReview.findings.some(f=>ids.includes(f.id)));
});

test('两个同样待核的候选仍比较已知原位差异，未知化忌不被当作一致',()=>{
 const a=candidate(),b=candidate({time:'14:00'});for(const c of [a,b])c.chart.rawDates.chineseDate.yearly=[];
 const r=compareSynthesizedReadings([{id:'a',result:synth(a)},{id:'b',result:synth(b)}]).find(r=>r.id==='source:wang:career:lecture-terms');assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.ok(r.knownDifferences.some(d=>d.left.fact.scope==='wang-lecture-term-position'));assert.ok(!r.values.some(v=>v.available));
});

test('晋升论证实际保留本命及限年术语入口，分类齐备仍不确定事件和月份',()=>{
 const c=candidate(),p=periods(c),s=synthesizeZiweiTopic(buildTopicReading(c,'career',p,q),analyzeZiweiLayers(c,'career',p,q)),interpretation=interpretZiweiQuestion({question:'2027年能正式晋升吗？',criterion:'2027年正式职级提升，代理职责不算',referenceDate:'2026-12-05'}),event=reviewZiweiEventEvidence({interpretation,synthesis:s,topicId:'career',date:q.date}).events.find(e=>e.id==='promotion');
 for(const [step,id] of [['theme','source:wang:career:lecture-terms'],['time','source:wang:reading:decadal-career-terms'],['time','source:wang:reading:yearly-career-terms']]){const entry=event.argument.steps.find(s=>s.id===step).entries.find(e=>e.id===id);assert.ok(entry);assert.equal(entry.status,'limited');assert.ok(entry.facts.length);assert.match(entry.qualification,/不把成员齐备/);}
 assert.equal(event.argument.outcomeStatus,'unresolved');assert.equal(event.argument.score,undefined);assert.equal(event.argument.archive,undefined);
});
