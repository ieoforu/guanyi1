import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangFlanking,WANG_FLANKING_SOURCE} from '../src/ziweiWangFlanking.js';
import {buildZiweiWangSynthesis} from '../src/ziweiWangSynthesis.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {ziweiArgumentFindingStep} from '../src/ziweiEventArgument.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const make=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
const clone=c=>({...c,chart:JSON.parse(JSON.stringify(c.chart))}),pair=(r,id)=>r.rows.find(r=>r.id===id),id='source:wang:flanking';
const move=(c,name,branch)=>{let star;for(const p of c.chart.palaces)for(const key of ['majorStars','supportStars','adjectiveStars'])p[key]=p[key].filter(s=>{if(s.name!==name)return true;star=s;return false;});c.chart.palaces.find(p=>p.branchIndex===branch).supportStars.push(star);};
test('真实盘辅弼及三台八座夹疾厄，原位与第108页相夹定义对应',()=>{
 const c=make(),before=JSON.stringify(c),anchor=c.chart.palaces.find(p=>p.name==='疾厄'),r=reviewWangFlanking(c.chart,anchor.branchIndex);
 assert.equal(r.status,'ready');assert.deepEqual(r.sides.map(s=>s.branchIndex),[6,8]);assert.deepEqual(r.matches.map(r=>r.id),['左辅-右弼','三台-八座']);assert.ok(r.matches.every(r=>r.members.map(m=>m.offset).sort((a,b)=>a-b).join(',')==='1,11'));assert.deepEqual(WANG_FLANKING_SOURCE.pages,[107,108,120,121]);assert.equal(JSON.stringify(c),before);assert.equal(r.score,undefined);
});
test('跨子亥边界仍只取前后一宫，不跟随宫位数组或画面左右',()=>{
 const c=clone(make());move(c,'左辅',11);move(c,'右弼',1);c.chart.palaces.reverse();const r=reviewWangFlanking(c.chart,0);assert.equal(pair(r,'左辅-右弼').status,'matched');assert.deepEqual(r.sides.map(s=>s.branch),['亥','丑']);
});
test('两星同侧、同宫、三合及对宫均不能算分居邻宫相夹',()=>{
 for(const branches of [[1,1],[0,0],[4,8],[0,6],[1,6]]){const c=clone(make());move(c,'左辅',branches[0]);move(c,'右弼',branches[1]);assert.equal(pair(reviewWangFlanking(c.chart,0),'左辅-右弼').status,'not-matched');}
});
test('缺失与重复成员待核，已知成员和邻宫清单保留；坏宫位不补算',()=>{
 const c=clone(make()),anchor=c.chart.palaces.find(p=>p.name==='疾厄');for(const p of c.chart.palaces)p.supportStars=p.supportStars.filter(s=>s.name!=='右弼');let r=reviewWangFlanking(c.chart,anchor.branchIndex);assert.equal(r.status,'partial');assert.equal(pair(r,'左辅-右弼').status,'held');assert.equal(pair(r,'左辅-右弼').members.length,1);assert.ok(r.sides.flatMap(s=>s.stars).some(s=>s.name==='左辅'));
 const duplicate=clone(make());duplicate.chart.palaces[0].supportStars.push({name:'左辅'});assert.equal(pair(reviewWangFlanking(duplicate.chart,anchor.branchIndex),'左辅-右弼').status,'held');duplicate.chart.palaces[0].branch='错';assert.equal(reviewWangFlanking(duplicate.chart,anchor.branchIndex).status,'held');
});
test('杂曜清单缺失仍显示已知邻宫，不用空宫借星补出相夹',()=>{
 const c=clone(make());delete c.chart.palaces[0].adjectiveStars;const r=reviewWangFlanking(c.chart,0);assert.equal(r.status,'partial');assert.ok(r.sides.length===2);assert.ok(r.rows.every(r=>r.status==='held'));assert.equal(r.matches.length,0);
 const full=make(),before=JSON.stringify(full.chart),f=buildZiweiWangSynthesis(full,7).findings.find(f=>f.id===id);assert.ok(f.condition.rows.every(r=>r.members.every(s=>!s.routes&&!s.sourceBranchIndex)));assert.equal(JSON.stringify(full.chart),before);
});
test('邻宫事实接入主题及候选比较，保持共享原位身份和本条用途',()=>{
 const c=make(),q={date:'2027-06-15',timeIndex:0},h=professionalPeriods(c,q.date),r=synthesizeZiweiTopic(buildTopicReading(c,'health',h,q),analyzeZiweiLayers(c,'health',h,q)),f=r.findings.find(f=>f.id===id);
 assert.equal(f.status,'ready');assert.equal(f.condition.anchor,7);assert.equal(ziweiArgumentFindingStep(id,'health'),'theme');assert.ok(r.methods.find(m=>m.id==='wang-reference').findingIds.includes(id));assert.ok(f.refs.every(id=>r.evidence.some(e=>e.id===id&&e.fact)));assert.equal(new Set(r.evidence.map(e=>e.id)).size,r.evidence.length);assert.ok(f.refs.every(ref=>f.referenceRoles[ref].some(role=>role.startsWith('相夹观察'))));
 const changed=structuredClone(r);changed.findings.find(f=>f.id===id).condition.rows[0].status='matched';assert.equal(compareSynthesizedReadings([{id:'a',result:r},{id:'b',result:changed}]).find(row=>row.id===id).status,'different');assert.match(f.qualification,/不代表已核吉凶格局/);
});
