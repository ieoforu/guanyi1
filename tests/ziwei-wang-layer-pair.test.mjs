import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=()=>buildProfessionalChart(input).candidates[0],date='2026-11-30',query={date,timeIndex:0};
const read=(a,topic=PROFESSIONAL_TOPICS[1],periods=professionalPeriods(a,date),q=query)=>buildWangReadingSynthesis(a,topic,periods,q),pairs=r=>r.findings.filter(f=>f.id.includes(':paired-'));
test('十四主题都单独查看大限流年命福，不随事业等主题入口改名',()=>{
 const a=c(),before=JSON.stringify(a);for(const t of PROFESSIONAL_TOPICS){const r=read(a,t);assert.equal(pairs(r).length,2);for(const f of pairs(r)){assert.equal(f.status,'ready');assert.deepEqual(f.condition.groups.map(g=>g.name),['命宫','福德']);assert.ok(f.condition.groups.every(g=>g.palaces.length===4));assert.ok(f.qualification.includes('未改称本层流曜'));assert.ok(f.source.pages.includes(110));}assert.ok(pairs(r)[1].source.pages.includes(119));}assert.equal(JSON.stringify(a),before);
});
test('按本层宫名定位并保留本命原位与实际四化，不交换寅起与子起索引',()=>{
 const a=c(),p=professionalPeriods(a,date),r=read(a,undefined,p);for(const f of pairs(r)){const layer=p[f.condition.scope];for(const g of f.condition.groups){assert.equal(layer.palaceNames[g.landing.index],g.name);assert.deepEqual(g.palaces.map(p=>p.branchIndex),[0,4,8,6].map(o=>(g.landing.branchIndex+o)%12));for(const x of g.transforms){assert.ok(g.palaces.some(p=>p.branchIndex===x.branchIndex));assert.equal(x.star,layer.mutagen[['禄','权','科','忌'].indexOf(x.kind)]);}}}
});
test('杂曜、制约与四化分别带当前条目角色，共用原位不生成重复事实',()=>{
 const r=read(c());assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);for(const f of pairs(r)){assert.equal(new Set(f.refs).size,f.refs.length);const es=evidenceForZiweiFinding(r,f);assert.ok(es.every(e=>e.roles.length&&e.roles.every(role=>role.startsWith(f.condition.scope==='yearly'?'流年':'大限'))));assert.ok(f.checks.some(c=>c.text.includes('本命杂曜')));assert.ok(f.checks.some(c=>c.text.includes('本命制约星')));assert.ok(f.text.includes('不从任一组概括'));}
});
test('缺杂曜或四化只保留已知原位，陈旧日期与缺查询暂停，不把相同待核当通过',()=>{
 const a=c(),p=professionalPeriods(a,date),bad=JSON.parse(JSON.stringify(a));delete bad.chart.palaces[0].adjectiveStars;assert.ok(pairs(read(bad,undefined,p)).some(f=>f.status==='held'&&f.refs.length));const wrong=structuredClone(p);wrong.yearly.mutagen=[];assert.equal(pairs(read(a,undefined,wrong)).find(f=>f.id.endsWith('yearly')).status,'held');assert.ok(pairs(read(a,undefined,p,{date:'2027-11-30',timeIndex:0})).every(f=>f.status==='held'));assert.ok(pairs(read(a,undefined,p,{})).every(f=>f.status==='held'));assert.ok(!buildWangReadingSynthesis(a,PROFESSIONAL_TOPICS[1],p).findings.some(f=>f.id.includes(':paired-')));
});
test('真实跨时辰候选的本层命福原位差异进入王氏资料比较',async()=>{
 const packet=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'}),r=await compareZiweiSynthesis(packet,'career',date,0,{yieldControl:()=>Promise.resolve()});for(const id of ['source:wang:reading:paired-decadal','source:wang:reading:paired-yearly']){const row=r.rows.find(r=>r.id===id);assert.equal(row.methodId,'wang-reference');assert.equal(row.status,'different');}
});
