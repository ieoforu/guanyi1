import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {calculateFeixingDecadeFrame,reviewFeixingDecade,buildFeixingDecadeSynthesis} from '../src/ziweiFeixingDecade.js';
import {reviewFeixingChildhood} from '../src/ziweiFeixingChildhood.js';
import {FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],date='2026-11-29';
const read=(a,day=date,ti=0)=>reviewFeixingDecade(a,day,ti,professionalPeriods(a,day,ti)),mod=n=>(n%12+12)%12;

test('顺逆按命宫逐限行进，成年大限的十二宫名仍由命宫逆排',()=>{
 const forward=calculateFeixingDecadeFrame(9,1,3),back=calculateFeixingDecadeFrame(9,-1,2);assert.equal(forward.index,0);assert.equal(back.index,7);assert.equal(forward.palaceNames[0],'命宫');assert.equal(forward.palaceNames[11],'兄弟');assert.equal(back.palaceNames[7],'命宫');assert.equal(back.palaceNames[6],'兄弟');
 for(let life=0;life<12;life++)for(const direction of [1,-1])for(let step=1;step<12;step++){const r=calculateFeixingDecadeFrame(life,direction,step);assert.equal(new Set(r.palaceNames).size,12);assert.equal(r.palaceNames[r.index],'命宫');if(step<11)assert.equal(calculateFeixingDecadeFrame(life,direction,step+1).index,mod(r.index+direction));}
 for(const args of [[9,1,0],[9,1,12],[-1,1,2],[9,0,2],[9,1,1.5]])assert.throws(()=>calculateFeixingDecadeFrame(...args));
});

test('起运前与命宫首限另核少小限，第二限起显示成年大限；成年夫妻限不回套少年',()=>{
 const a=c();for(const day of ['1990-07-01','2000-07-01','2003-07-01']){const r=read(a,day);assert.equal(r.status,'not-applicable');assert.deepEqual(r.rows,[]);const s=buildFeixingDecadeSynthesis(a,PROFESSIONAL_TOPICS[0],professionalPeriods(a,day),{date:day,timeIndex:0});assert.ok(s.findings.every(f=>f.status==='not-started'));assert.equal(reviewFeixingChildhood(a,day,0,professionalPeriods(a,day)).status,'ready');}
 const second=read(a,'2004-07-01');assert.equal(second.frame.step,1);assert.deepEqual(second.ageRange,[15,24]);assert.equal(second.origin.natal.name,'父母');const female=c({gender:'女'}),adult=read(female,'2014-07-01');assert.equal(adult.frame.step,2);assert.equal(adult.origin.natal.name,'夫妻');assert.equal(reviewFeixingChildhood(female,'2014-07-01',0,professionalPeriods(female,'2014-07-01')).status,'not-applicable');
});

test('五局男女顺逆的年龄前提与当前表核自洽，另排完整大限宫序和四十八条原位飞化',()=>{
 const bureaus=new Set(),directions=new Set();for(const gender of ['男','女'])for(let hour=0;hour<24;hour+=2){const a=c({gender,time:String(hour).padStart(2,'0')+':30'}),r=read(a);assert.equal(r.status,'ready');bureaus.add(r.scope.firstAge);directions.add(r.scope.direction);assert.equal(r.software.status,'ready');assert.equal(r.rows.length,12);assert.equal(new Set(r.rows.flatMap(p=>p.flights.map(e=>e.id))).size,48);assert.match(r.boundary,/软件前提/);for(const p of r.rows){assert.deepEqual(p.flights.map(e=>e.star),FEIXING_REFERENCE_TABLE[p.natal.stem]);for(const e of p.flights){assert.equal(e.decadeFrom,p.decadeName);assert.equal(e.decadeTo,r.frame.palaceNames[mod(e.toBranchIndex-2)]);assert.equal(e.from,p.natal.name);}}}assert.deepEqual([...bureaus].sort(),[2,3,4,5,6]);assert.deepEqual([...directions].sort(),[-1,1]);
 const yinMale=read(c({date:'1991-06-15'})),yinFemale=read(c({date:'1991-06-15',gender:'女'}));assert.equal(yinMale.scope.direction,-1);assert.equal(yinFemale.scope.direction,1);
});

test('缺软件大限、坏索引宫序干支或承星只暂停对照，独立成年宫序及原位四化保留',()=>{
 const a=c(),original=read(a);for(const mutate of [h=>delete h.decadal,h=>h.decadal.index=99,h=>h.decadal.name='童限',h=>h.decadal.palaceNames[0]='坏宫',h=>h.decadal.heavenlyStem='甲',h=>h.decadal.mutagen[0]='假星']){const h=professionalPeriods(a,date);mutate(h);const r=reviewFeixingDecade(a,date,0,h);assert.equal(r.status,'ready');assert.deepEqual(r.frame,original.frame);assert.deepEqual(r.rows,original.rows);assert.equal(r.software.status,'held');assert.deepEqual(r.software.rows,[]);const s=buildFeixingDecadeSynthesis(a,PROFESSIONAL_TOPICS[0],h,{date,timeIndex:0});assert.equal(s.findings[0].status,'ready');assert.equal(s.findings[1].status,'held');}
 const h=professionalPeriods(a,date);delete h.monthly;assert.equal(reviewFeixingDecade(a,date,0,h).status,'ready');
});

test('生日与晚子采用日按当前设置明确处理，年龄或十二限前提损坏时暂停',()=>{
 assert.equal(read(c({ageDivide:'birthday'}),'2004-06-15').status,'not-applicable');assert.equal(read(c(),'2004-06-15').status,'ready');assert.equal(read(c(),'2004-01-21',12).status,'not-applicable');const forward=read(c({dayBoundary:'zi-start'}),'2004-01-21',12);assert.equal(forward.status,'ready');assert.equal(forward.scope.effectiveDate,'2004-01-22');assert.equal(forward.scope.age,15);
 for(const mutate of [h=>h.age.nominalAge++,h=>h.solarDate='2026-11-28',h=>delete h.yearly]){const a=c(),h=professionalPeriods(a,date);mutate(h);assert.equal(reviewFeixingDecade(a,date,0,h).status,'held');}
 for(const mutate of [a=>a.decades[5].index=99,a=>a.decades[5].ageRange[0]++,a=>a.chart.gender='女',a=>a.chart.palaces[0].ganzhi='甲子',a=>a.chart.rawDates.chineseDate.yearly=[]]){const a=c(),h=professionalPeriods(a,date);mutate(a);assert.equal(reviewFeixingDecade(a,date,0,h).status,'held');}assert.equal(reviewFeixingDecade(null,date,0,null).status,'held');
});

test('网页表与软件王注表分别取承星，大限壬干软件天府科不覆盖网页左辅科',()=>{
 const a=c({date:'1985-06-15'}),b=c({date:'1985-06-15',transformationTable:'transcription'}),x=read(a,'2030-06-15'),y=read(b,'2030-06-15');assert.equal(x.origin.natal.ganzhi,'壬午');assert.equal(y.origin.natal.ganzhi,'壬午');assert.deepEqual(x.rows,y.rows);assert.equal(x.origin.flights.find(e=>e.kind==='科').star,'左辅');assert.equal(y.software.rows.find(e=>e.kind==='科').star,'天府');assert.equal(y.software.sameStars,false);
});

test('十四主题保留大限原位与主题入口，引用分属当前年龄、网页公式和软件对照',()=>{
 const a=c(),h=professionalPeriods(a,date),before=JSON.stringify(a);for(const topic of PROFESSIONAL_TOPICS){const r=synthesizeZiweiTopic(buildTopicReading(a,topic.id,h,{date,timeIndex:0}),analyzeZiweiLayers(a,topic.id,h,fixtureLayerQuery(h))),ff=r.findings.filter(f=>['source:feixing:timing:decadal-frame','source:feixing:timing:decadal-flights'].includes(f.id));assert.equal(ff.length,2);assert.ok(ff.every(f=>f.status==='ready'));assert.ok(ff.every(f=>r.methods.find(m=>m.id==='zhang-reference').findingIds.includes(f.id)));const f=ff.find(f=>f.id.endsWith('flights')),refs=evidenceForZiweiFinding(r,f);assert.ok(refs.every(e=>e.fact&&e.roles.length));assert.ok(refs.some(e=>e.fact.scope==='feixing-decade-adopted-scope'&&e.source.url.includes('iztro')));assert.ok(refs.some(e=>e.fact.scope==='feixing-decade-projection'&&e.source.url.endsWith('hot_243371.html')));assert.ok(refs.filter(e=>e.fact.scope==='natal-palace-reference').every(e=>!Object.hasOwn(e.fact,'decadeFrom')&&!Object.hasOwn(e.fact,'decadeTo')));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.deepEqual([...f.condition.topicEntry],topic.palaces);assert.equal(f.score,undefined);}assert.equal(JSON.stringify(a),before);assert.deepEqual(buildFeixingDecadeSynthesis(a,PROFESSIONAL_TOPICS[0],h),{findings:[],evidence:[]});
});

test('真实时辰候选的大限原位与宫干承化差异进入独立飞星视图，未进入不当作缺资料',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(packet,'career',date,0,{yieldControl:()=>Promise.resolve()});for(const key of ['decadal-frame','decadal-flights']){const row=r.rows.find(r=>r.id==='source:feixing:timing:'+key);assert.equal(row.status,'different');assert.equal(row.methodId,'zhang-reference');}
 const child=await compareZiweiSynthesis(packet,'career','1991-07-01',0,{yieldControl:()=>Promise.resolve()});assert.ok(child.rows.filter(r=>r.id.startsWith('source:feixing:timing:decadal-')).every(r=>r.status!=='held'&&r.values.every(v=>v.state==='not-started')));
});
