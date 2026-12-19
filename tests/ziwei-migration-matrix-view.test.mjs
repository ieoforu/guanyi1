import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {buildWangMigrationLayersSynthesis} from '../src/ziweiWangMigrationLayers.js';
import {reviewZiweiStructureReadings} from '../src/ziweiStructureReview.js';
import {buildZiweiMigrationMatrixView} from '../src/ziweiMigrationMatrixView.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},query={date:'2027-06-15',timeIndex:0};
function fixture(q=query){const c=buildProfessionalChart(input).candidates[0],result=buildWangMigrationLayersSynthesis(c,q?professionalPeriods(c,q.date,q.timeIndex):undefined,q),finding=result.findings.find(f=>f.id==='source:wang:migration:yearly')||result.findings.find(f=>f.id==='source:wang:migration:origin'),review=reviewZiweiStructureReadings(result).find(r=>r.findingId===finding.id);return {result,finding,review};}
const get=(m,scope,kind,table)=>m.groups.find(g=>g.key===scope).rows.find(r=>r.kind===kind).values.find(v=>v.table===table);
test('展示沿用本条已复核引用，四化来源、同干表与多条路径分开且不改资料',()=>{
 const {finding,review}=fixture(),before=JSON.stringify({finding,review}),m=buildZiweiMigrationMatrixView(finding,review);
 assert.equal(m.status,'ready');assert.deepEqual(m.groups.map(g=>g.key),['origin','decadal','yearly']);assert.deepEqual(m.groups.map(g=>g.ganzhi),['庚午','己卯','丁未']);
 assert.equal(get(m,'origin','科','adopted').star,'太阴');assert.equal(get(m,'origin','科','reference').star,'天府');assert.equal(m.groups[0].rows[2].status,'different');
 const v=get(m,'yearly','科','adopted');assert.equal(v.origin.name,'田宅');assert.equal(v.routes[0].kind,'opposite-reference');assert.equal(v.routes[0].target.name,'子女');assert.equal(v.routes[0].reference.name,'田宅');
 assert.deepEqual(get(m,'origin','禄','adopted').routes.map(r=>r.kind),['direct','opposite-reference']);
 assert.equal(JSON.stringify({finding,review}),before);assert.match(get(m,'origin','科','reference').source.locator,/第49页/);
});
test('只看本命时不补限年；童限来源明确尚未进入',()=>{
 const a=fixture(null);assert.deepEqual(buildZiweiMigrationMatrixView(a.finding,a.review).groups.map(g=>g.key),['origin']);
 const c=buildProfessionalChart(input).candidates[0],q={date:'1991-06-15',timeIndex:0},r=buildWangMigrationLayersSynthesis(c,professionalPeriods(c,q.date),q),f=r.findings.find(f=>f.id==='source:wang:migration:origin'),v=buildZiweiMigrationMatrixView(f,reviewZiweiStructureReadings(r).find(r=>r.findingId===f.id));
 assert.equal(v.groups.find(g=>g.key==='decadal').status,'not-started');assert.equal(v.groups.find(g=>g.key==='decadal').rows.length,0);assert.equal(v.groups.find(g=>g.key==='yearly').rows.length,4);
});
test('缺原位身份只暂停该格，缺路径不抹去原位或冒称范围之外',()=>{
 const {finding,review}=fixture();review.evidence=review.evidence.filter(e=>e.id!=='wang:migration:adopted:origin:科');let m=buildZiweiMigrationMatrixView(finding,review);
 assert.equal(get(m,'origin','科','adopted').status,'held');assert.equal(get(m,'origin','科','reference').star,'天府');assert.equal(get(m,'yearly','科','adopted').status,'ready');
 review.evidence=review.evidence.filter(e=>e.id!=='wang:migration:route:yearly:adopted:yearly:科');m=buildZiweiMigrationMatrixView(finding,review);assert.equal(get(m,'yearly','科','adopted').origin.name,'田宅');assert.equal(get(m,'yearly','科','adopted').readingState,'held');assert.equal(m.status,'held');
});
test('不吸收别条依据；重复身份、跨框架或错星路径均保留待核',()=>{
 const {finding,review}=fixture();review.evidence.push({...review.evidence.find(e=>e.id==='wang:migration:adopted:origin:科')});
 assert.equal(get(buildZiweiMigrationMatrixView(finding,review),'origin','科','adopted').status,'held');
 const id='wang:migration:route:yearly:adopted:yearly:科',r=review.evidence.find(e=>e.id===id);r.fact={...r.fact,frame:'origin'};
 assert.equal(get(buildZiweiMigrationMatrixView(finding,review),'yearly','科','adopted').readingState,'held');
 r.fact={...r.fact,frame:'yearly',star:'天府'};assert.equal(get(buildZiweiMigrationMatrixView(finding,review),'yearly','科','adopted').readingState,'held');
 const other={id:'wang:migration:adopted:yearly:假',fact:{scope:'wang-migration-transformation-identity'}};review.evidence.push(other);assert.equal(buildZiweiMigrationMatrixView(finding,review).groups[2].rows.length,4);
});
test('缺观察框架或错误路径资料时仍显示已知身份，不能宣称进入路径已核',()=>{
 const {finding,review}=fixture();review.evidence=review.evidence.filter(e=>e.id!=='wang:migration:frame:yearly');let m=buildZiweiMigrationMatrixView(finding,review);assert.equal(m.status,'held');assert.equal(get(m,'yearly','科','adopted').star,'天机');assert.equal(get(m,'yearly','科','adopted').readingState,'held');
 const b=fixture(),r=b.review.evidence.find(e=>e.id==='wang:migration:route:yearly:adopted:yearly:科');r.fact={...r.fact,routes:[null]};assert.equal(get(buildZiweiMigrationMatrixView(b.finding,b.review),'yearly','科','adopted').readingState,'held');
});
test('非指定迁移衔接条目不启用专用展示',()=>{
 const {finding,review}=fixture();for(const f of [null,{...finding,id:'source:wang:migration:scope'},{...finding,coverageKind:'topic-specific'},{...finding,condition:{...finding.condition,frame:'monthly'}},{...finding,condition:{...finding.condition,framework:'other'}}])assert.equal(buildZiweiMigrationMatrixView(f,review),null);
});
