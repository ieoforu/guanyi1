import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangStudyInteraction,buildWangStudyInteractionSynthesis} from '../src/ziweiWangStudyInteraction.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=(extra={})=>buildProfessionalChart({...input,...extra}).candidates[0],date='2026-12-01',q={date,timeIndex:0},id='source:wang:study:interaction',row=(r,key)=>r.rows.find(r=>r.key===key),remove=(c,name)=>c.chart.palaces.forEach(p=>{for(const k of ['majorStars','supportStars','adjectiveStars'])if(Array.isArray(p[k]))p[k]=p[k].filter(s=>s.name!==name);});

test('学业分组复查年命、福德、年科与大限忌，不宣称源例完整取舍或生成事件结果',()=>{
 const c=candidate(),p=professionalPeriods(c,date),before=JSON.stringify({c,p}),r=reviewWangStudyInteraction(c,p,q);assert.equal(r.complete,true);assert.equal(r.rows.length,8);assert.ok(r.rows.every(r=>r.status==='ready'));assert.equal(r.sourceRuleComplete,false);assert.match(r.boundary,/“禄相叠”的完整取法/);assert.match(r.boundary,/不据文曜、化科确定考试通过/);assert.equal(r.score,undefined);assert.equal(r.eventResult,undefined);assert.equal(JSON.stringify({c,p}),before);
 for(const [target,name] of [[r.life,'命宫'],[r.fortune,'福德']])assert.equal(p.yearly.palaceNames[target.index],name);
});

test('软件运禄使用大限身份及寅起索引，本命宫干不覆盖大限干支',()=>{
 const c=candidate(),p=professionalPeriods(c,date),r=reviewWangStudyInteraction(c,p,q),lu=row(r,'two-lu').data.softwareFlowLu,index=p.decadal.stars.findIndex(ss=>ss.some(s=>s.name==='运禄')),native=c.chart.palaces.find(p=>p.index===index);assert.equal(lu.index,index);assert.equal(lu.branchIndex,native.branchIndex);assert.equal(lu.ganzhi,p.decadal.heavenlyStem+p.decadal.earthlyBranch);assert.equal(lu.natalGanzhi,native.ganzhi);assert.notEqual(lu.ganzhi,lu.natalGanzhi);
 const s=buildWangStudyInteractionSynthesis(c,p,q),e=s.evidence.find(e=>e.id==='wang:study:software-decadal-lu');assert.equal(e.fact.scope,'selected-software-period-star');assert.equal(e.fact.periodScope,'decadal');assert.match(e.text,new RegExp(p.decadal.heavenlyStem+p.decadal.earthlyBranch+'大限运禄'));assert.ok(!s.evidence.some(e=>e.fact.name==='运禄'&&e.fact.scope==='natal-source-review'));
});

test('同宫只说明实际位置，不自动填成已核叠禄；流年科与癸限贪狼忌保留不同层次',()=>{
 const c=candidate(),d='2036-12-01',a=reviewWangStudyInteraction(c,professionalPeriods(c,d),{date:d,timeIndex:0});assert.equal(row(a,'two-lu').data.relation,'同宫');assert.equal(row(a,'two-lu').data.sourceMeaning,'held');assert.match(row(a,'two-lu').text,/不把本项关系自动命名为叠禄/);
 const future='2066-12-01',p=professionalPeriods(c,future),r=reviewWangStudyInteraction(c,p,{date:future,timeIndex:0});assert.equal(row(r,'decadal-ji').data.ji.star,'贪狼');assert.equal(row(r,'decadal-ji').transforms[0].scope,'decadal');assert.equal(row(r,'annual-ke').transforms[0].scope,'yearly');assert.notEqual(row(r,'decadal-ji').data.ji.star,p.yearly.mutagen[3]);
});

test('篡改或挪动软件运禄只暂停动态星一组，不沿用旧位置或撤回其他已核原位',()=>{
 const c=candidate(),original=professionalPeriods(c,date);for(const mutate of [p=>{const index=p.decadal.stars.findIndex(ss=>ss.some(s=>s.name==='运禄')),s=p.decadal.stars[index].find(s=>s.name==='运禄');p.decadal.stars[index]=p.decadal.stars[index].filter(s=>s.name!=='运禄');p.decadal.stars[(index+1)%12].push(s);},p=>{p.decadal.stars=p.yearly.stars;},p=>{p.decadal.stars=null;}]){const p=structuredClone(original);mutate(p);const r=reviewWangStudyInteraction(c,p,q);assert.equal(r.complete,false);assert.equal(row(r,'two-lu').status,'held');assert.equal(row(r,'two-lu').data.softwareFlowLu,null);assert.equal(row(r,'annual-ke').status,'ready');assert.equal(row(r,'life-misc').status,'ready');}
});

test('本命杂曜身份不被流曜替代；缺杂曜、同宫重复科星及不全主星分别待核',()=>{
 const c=candidate(),p=professionalPeriods(c,date),r=reviewWangStudyInteraction(c,p,q);for(const s of row(r,'life-misc').members)assert.equal(s.group,'adjectiveStars');assert.equal(row(r,'life-misc').data.bothAtLife,row(r,'life-misc').members.every(s=>s.branchIndex===r.life.branchIndex));
 const bad=JSON.parse(JSON.stringify(c));delete bad.chart.palaces[0].adjectiveStars;let a=reviewWangStudyInteraction(bad,p,q);assert.equal(row(a,'life-misc').status,'held');assert.equal(row(a,'year-life').status,'ready');
 const duplicate=JSON.parse(JSON.stringify(c)),star=p.yearly.mutagen[2],native=duplicate.chart.palaces.find(p=>[...p.majorStars,...p.supportStars].some(s=>s.name===star));native.supportStars.push({name:star});a=reviewWangStudyInteraction(duplicate,p,q);assert.equal(row(a,'annual-ke').status,'held');
 const missing=JSON.parse(JSON.stringify(c));remove(missing,'天府');a=reviewWangStudyInteraction(missing,p,q);assert.equal(row(a,'year-life').status,'held');assert.equal(row(a,'fortune-main').status,'held');
});

test('旧年、其他候选大限、非法查询与童限分别处理，不补造本层条件',()=>{
 const c=candidate(),p=professionalPeriods(c,date);for(const query of [{},{...q,timeIndex:13},{date:'2027-12-01',timeIndex:0}])assert.equal(buildWangStudyInteractionSynthesis(c,p,query).findings[0].status,'held');
 assert.ok(!buildTopicReading(c,'study',p).sourceReview.findings.some(f=>f.id===id));assert.equal(buildTopicReading(c,'study',p,{}).sourceReview.findings.find(f=>f.id===id).status,'held');
 const other=candidate({gender:'女'}),mixed=professionalPeriods(other,date),r=reviewWangStudyInteraction(c,mixed,q);assert.equal(row(r,'decadal-ji').status,'held');assert.equal(row(r,'annual-ke').status,'ready');
 const d='1991-06-15',child=reviewWangStudyInteraction(c,professionalPeriods(c,d),{date:d,timeIndex:0});assert.equal(row(child,'decadal-ji').status,'held');assert.match(row(child,'decadal-ji').text,/童限/);assert.equal(row(child,'life-misc').status,'ready');
});

test('学业独立接入王氏资料，逐项依据绑定自身角色，与网页飞星条件保持分开',()=>{
 const c=candidate(),p=professionalPeriods(c,date);for(const t of PROFESSIONAL_TOPICS){const report=buildTopicReading(c,t.id,p,q),f=report.sourceReview.findings.find(f=>f.id===id);assert.equal(Boolean(f),t.id==='study');if(f){assert.equal(f.status,'ready');assert.equal(f.condition.sourceRuleComplete,false);const es=evidenceForZiweiFinding(report.sourceReview,f);assert.ok(es.every(e=>e?.roles.length));assert.ok(es.every(e=>!e.id.startsWith('feixing:')));assert.ok(es.some(e=>e.fact.scope==='wang-study-position-group'));assert.equal(new Set(f.refs).size,f.refs.length);}}
});

test('真实出生候选比较包含分组差异，资料不足时保留双方可对应的已知位置差异',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),options={yieldControl:()=>Promise.resolve()};let r=await compareZiweiSynthesis(packet,'study',date,0,options),a=r.rows.find(r=>r.id===id);assert.equal(a.methodId,'wang-reference');assert.equal(a.status,'different');packet.candidates.forEach(c=>remove(c,'文曲'));r=await compareZiweiSynthesis(packet,'study',date,0,options);a=r.rows.find(r=>r.id===id);assert.equal(a.status,'held');assert.ok(a.hasDifferences);assert.ok(a.knownDifferences.some(d=>d.left.fact.scope==='wang-study-position-group'));
});
