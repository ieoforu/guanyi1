import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewWangReading} from '../src/ziweiWangReading.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=(extra={})=>buildProfessionalChart({...input,...extra}).candidates[0],topic=PROFESSIONAL_TOPICS[1],date='2026-12-01',query={date,timeIndex:0};

test('同日同虚岁的另一顺逆候选大限不能进入当前主题及命福依据',()=>{
 const c=candidate(),other=candidate({gender:'女'}),p=professionalPeriods(other,date),before=JSON.stringify({c,p});
 assert.equal(p.age.nominalAge,professionalPeriods(c,date).age.nominalAge);
 assert.notEqual(p.decadal.index,professionalPeriods(c,date).decadal.index);
 const r=reviewWangReading(c,topic,p,query);assert.equal(r.queryBasis.status,'ready');assert.equal(r.layers[0].status,'held');assert.match(r.layers[0].reason,/当前候选/);assert.equal(r.layers[1].status,'ready');
 const s=buildWangReadingSynthesis(c,topic,p,query);for(const id of ['decadal','paired-decadal']){const f=s.findings.find(f=>f.id==='source:wang:reading:'+id);assert.equal(f.status,'held');assert.deepEqual(f.refs,[]);}assert.ok(s.findings.filter(f=>['context','paired','focus'].some(id=>f.id==='source:wang:reading:'+id)).every(f=>f.status==='ready'&&f.refs.length));assert.ok(s.evidence.every(e=>e.fact.scope!=='decadal'));assert.equal(JSON.stringify({c,p}),before);
});

test('内部宫序与四化自洽的旧年整层替换仍暂停流年，大限独立保留',()=>{
 const c=candidate(),p=professionalPeriods(c,date);p.yearly=professionalPeriods(c,'2027-12-01').yearly;
 const r=reviewWangReading(c,topic,p,query);assert.equal(r.queryBasis.status,'ready');assert.equal(r.layers[0].status,'ready');assert.equal(r.layers[1].status,'held');assert.deepEqual(r.layers[1].targets,[]);
 const s=buildWangReadingSynthesis(c,topic,p,query);assert.ok(s.findings.filter(f=>f.id.endsWith('yearly')).every(f=>f.status==='held'&&!f.refs.length));assert.ok(s.evidence.every(e=>e.fact.scope!=='yearly'));
});

test('春节前晚子时与立春年界的不同软件口径分别校验，不用相同年龄放行',()=>{
 for(const [a,b,d,h] of [[{dayBoundary:'midnight'},{dayBoundary:'zi-start'},'2026-02-16',12],[{horoscopeDivide:'normal'},{horoscopeDivide:'exact'},'2024-02-05',0]]){
  const c=candidate(a),other=candidate(b),own=professionalPeriods(c,d,h),p=professionalPeriods(other,d,h);p.age=own.age;
  if(p.lunarDate!==own.lunarDate){const old=reviewWangReading(c,topic,p,{date:d,timeIndex:h});assert.equal(old.queryBasis.status,'held');assert.match(old.queryBasis.reason,/农历日期.*采用日.*不对应/);assert.ok(old.layers.every(l=>l.status==='held'));}
  // Isolate the layer check even after date and age headers are made current:
  // a valid header must not validate another policy's palace/year frame.
  p.lunarDate=own.lunarDate;
  const r=reviewWangReading(c,topic,p,{date:d,timeIndex:h});assert.equal(r.queryBasis.status,'ready');assert.equal(r.layers[1].status,'held');assert.equal(reviewWangReading(other,topic,professionalPeriods(other,d,h),{date:d,timeIndex:h}).layers[1].status,'ready');
 }
});

test('当前宫架已核对应时，四化坏清单单独待核，已知位置不被擦除',()=>{
 for(const transformationTable of ['software','transcription']){const c=candidate({transformationTable}),p=professionalPeriods(c,date);p.yearly.mutagen=[];const l=reviewWangReading(c,topic,p,query).layers[1];assert.equal(l.status,'ready');assert.equal(l.transformsComplete,false);assert.ok(l.targets.length&&l.pairedTargets.length===2);assert.match(l.transformsReason,/四化表/);}
});

test('显式但不完整的当前查询不能生成带旧层位置的主题或命福条目',()=>{
 const c=candidate(),p=professionalPeriods(c,date);for(const q of [{},{timeIndex:0},{date,timeIndex:13}]){const r=buildWangReadingSynthesis(c,topic,p,q);assert.ok(r.findings.filter(f=>f.id.endsWith('yearly')||f.id.endsWith('decadal')).every(f=>f.status==='held'&&!f.refs.length));assert.ok(r.evidence.every(e=>!['yearly','decadal'].includes(e.fact.scope)));}
});

test('童限与大限不能靠改名互换，只有当前真实童限才显示尚未起运',()=>{
 const c=candidate();for(const [d,name] of [[date,'童限'],['1991-06-15','大限']]){const p=professionalPeriods(c,d);p.decadal.name=name;const s=buildWangReadingSynthesis(c,topic,p,{date:d,timeIndex:0});for(const id of ['decadal','paired-decadal']){const f=s.findings.find(f=>f.id==='source:wang:reading:'+id);assert.equal(f.status,'held');assert.deepEqual(f.refs,[]);}}
 const d='1991-06-15',p=professionalPeriods(c,d),r=buildWangReadingSynthesis(c,topic,p,{date:d,timeIndex:0});assert.ok(r.findings.filter(f=>f.id.endsWith('decadal')).every(f=>f.status==='not-started'));p.decadal.index=(p.decadal.index+1)%12;assert.ok(buildWangReadingSynthesis(c,topic,p,{date:d,timeIndex:0}).findings.filter(f=>f.id.endsWith('decadal')).every(f=>f.status==='held'));
});
