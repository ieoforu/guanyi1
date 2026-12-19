import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,professionalPeriods,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
import {buildZiweiMethodViews,identifyZiweiMethod} from '../src/ziweiMethodViews.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const c=()=>buildProfessionalChart(input).candidates[0];
const read=(a,topic='career')=>{const h=professionalPeriods(a,'2026-11-29');return synthesizeZiweiTopic(buildTopicReading(a,topic,h),analyzeZiweiLayers(a,topic,h,fixtureLayerQuery(h)));};

test('同题两份资料独立列依据，通用星系和软件年月不混入作者专属结果',()=>{
 const a=c(),before=JSON.stringify(a),r=read(a);assert.equal(r.methods.length,2);assert.equal(JSON.stringify(a),before);
 for(const m of r.methods){assert.equal(m.status,'limited-ready');assert.ok(m.findingIds.length);assert.ok(m.findingIds.every(id=>identifyZiweiMethod(id)===m.id));assert.ok(m.findingIds.every(id=>!id.startsWith('layer:')&&!['anchor','balance'].includes(id)));const refs=new Set(r.findings.filter(f=>m.findingIds.includes(f.id)).flatMap(f=>f.refs));assert.deepEqual(new Set(m.evidenceIds),refs);assert.ok(m.limitations.some(v=>v.includes('软件计算的年月层次')));assert.match(m.boundary,/不把两份资料合成/);}
 assert.equal(new Set(r.methods.flatMap(m=>m.findingIds)).size,r.methods.flatMap(m=>m.findingIds).length);
});

test('十四主题分别显示两份资料的实际覆盖，通用观察不补成主题专属规则',()=>{
 const a=c();for(const t of PROFESSIONAL_TOPICS){const r=read(a,t.id),wang=r.methods.find(m=>m.id==='wang-reference'),zhang=r.methods.find(m=>m.id==='zhang-reference');assert.equal(wang.status,['career','money','romance','marriage','family','move'].includes(t.id)?'limited-ready':'shared-only');if(t.id==='move'){assert.ok(wang.sourceFindingIds.includes('source:wang:migration:scope'));assert.ok(wang.organizationFindingIds.includes('source:wang:migration:origin'));assert.ok(!wang.sourceFindingIds.includes('source:wang:migration:origin'));}if(wang.onlyCommon){assert.match(wang.summary,/专属组合取舍与事件规则待核/);assert.ok(r.findings.filter(f=>wang.findingIds.includes(f.id)).every(f=>f.coverageKind==='method-common'));}if(['career','romance','marriage','move','study','home','family'].includes(t.id)){assert.equal(zhang.status,'limited-ready');assert.ok(zhang.findingIds.length);}else if(t.id==='self'){assert.equal(zhang.status,'partial');assert.equal(zhang.onlyCommon,false);assert.deepEqual(r.findings.filter(f=>f.status==='held').map(f=>f.id),['source:self:talent:integration']);assert.ok(zhang.findingIds.includes('source:self:talent:roles'));}else if(t.id==='money'){assert.equal(zhang.status,'partial');assert.equal(zhang.onlyCommon,false);assert.deepEqual(r.findings.filter(f=>f.status==='held').map(f=>f.id),['source:money:temperament']);assert.ok(zhang.findingIds.includes('source:money:profile-lu'));}else if(t.id==='business'){assert.equal(zhang.status,'partial');assert.equal(zhang.onlyCommon,false);assert.deepEqual(r.findings.filter(f=>f.status==='held').map(f=>f.id),['source:business:scope']);assert.ok(zhang.findingIds.includes('source:business:child-power-life'));assert.equal(zhang.findingIds.filter(id=>id.startsWith('source:business:')).length,4);}else{assert.equal(zhang.status,'shared-only');assert.equal(zhang.onlyCommon,true);assert.deepEqual(zhang.findingIds,['source:feixing:relation:chain','source:feixing:relation:lu-ji']);assert.ok(zhang.evidenceIds.length);assert.match(zhang.summary,/仅接入通用位置关系/);assert.match(zhang.summary,/专属组合取舍与事件规则待核/);}}
});

test('事业源文冲突仅影响其来源视图，不撤回另一资料的已核位置',()=>{
 const late=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}).candidates[1],r=read(late);assert.equal(r.methods.find(m=>m.id==='wang-reference').status,'limited-ready');const z=r.methods.find(m=>m.id==='zhang-reference');assert.equal(z.status,'partial');assert.match(z.summary,/另有待核内容/);assert.ok(z.findingIds.includes('source:career:power'));
});

test('相同待核不提升为完整体系，视图生成不修改或合并原始依据',()=>{
 const f=[{id:'source:wang:pairs',status:'held',title:'对星',refs:[]},{id:'layer:yearly',status:'ready',refs:['x']}],e=[{id:'x'}],before=JSON.stringify({f,e}),r=buildZiweiMethodViews(f,e);assert.equal(r[0].status,'partial');assert.equal(r[1].status,'not-covered');assert.deepEqual(r[0].evidenceIds,[]);assert.equal(JSON.stringify({f,e}),before);assert.equal(identifyZiweiMethod('anchor'),'shared');
});

test('逐候选比较带来源身份，差异与待核不跨资料抵消',async()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),r=await compareZiweiSynthesis(p,'career','2026-11-29',0,{yieldControl:()=>Promise.resolve()});
 assert.equal(r.rows.find(r=>r.id==='source:career:power').status,'held');assert.equal(r.rows.find(r=>r.id==='source:career:power').methodId,'zhang-reference');assert.equal(r.rows.find(r=>r.id==='source:wang:pairs').methodId,'wang-reference');assert.equal(r.rows.find(r=>r.id==='layer:yearly').methodId,'shared');assert.ok(r.rows.every(r=>r.methodName));
});

