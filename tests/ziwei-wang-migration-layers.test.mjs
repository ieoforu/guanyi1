import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {reviewWangMigrationLayers,buildWangMigrationLayersSynthesis,WANG_MIGRATION_SOURCE} from '../src/ziweiWangMigrationLayers.js';import {reviewZiweiFindingReferences} from '../src/ziweiFindingReferences.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';import {reviewZiweiEventEvidence} from '../src/ziweiEventEvidence.js';
import {compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},date='2027-06-15',query={date,timeIndex:0},candidate=(extra={})=>buildProfessionalChart({...input,...extra}).candidates[0],read=(c=candidate(),p=professionalPeriods(c,date),q=query)=>reviewWangMigrationLayers(c,p,q),group=(r,key)=>r.groups.find(g=>g.key===key),row=(g,scope,kind)=>g.matrix.find(c=>c.key===scope).rows.find(r=>r.kind===kind);
const synth=(c,p=professionalPeriods(c,date),q=query,topic='move')=>synthesizeZiweiTopic(buildTopicReading(c,topic,p,q),analyzeZiweiLayers(c,topic,p,q));

test('迁移三种观察框架分别保留本命、大限和流年四化来源，不从相邻语句另造表',()=>{
 const c=candidate(),p=professionalPeriods(c,date),before=JSON.stringify([c,p]),r=read(c,p);assert.equal(r.status,'ready');assert.deepEqual(r.groups.map(g=>g.key),['origin','decadal','yearly']);
 for(const g of r.groups){assert.equal(g.status,'ready');assert.deepEqual(g.matrix.map(c=>c.key),['origin','decadal','yearly']);assert.ok(g.matrix.every(c=>c.rows.length===4));}
 const natal=row(group(r,'origin'),'origin','科');assert.equal(natal.adopted.stem,'庚');assert.equal(natal.adopted.ganzhi,'庚午');assert.equal(natal.adopted.star,'太阴');assert.equal(natal.reference.star,'天府');assert.equal(natal.status,'different');assert.equal(natal.reference.table,'wang-reproduction-lookup');
 const decade=row(group(r,'origin'),'decadal','忌');assert.equal(decade.adopted.sourceScope,'decadal');assert.equal(decade.adopted.stem,'己');assert.equal(decade.adopted.star,'文曲');assert.equal(row(group(r,'origin'),'yearly','忌').adopted.star,'巨门');assert.equal(JSON.stringify([c,p]),before);assert.equal(r.sourceRuleComplete,false);
});

test('每层迁移落点与当前软件宫名独立对应，查本篇表不改变已选盘面',()=>{
 const c=candidate(),p=professionalPeriods(c,date),before=JSON.stringify([c,p]),r=read(c,p);
 for(const key of ['decadal','yearly']){const g=group(r,key),expected=c.chart.palaces.find(x=>p[key].palaceNames[x.index]==='迁移');assert.equal(g.landing.branchIndex,expected.branchIndex);assert.equal(g.landing.name,expected.name);for(const g2 of r.groups)for(const [i,v]of g2.matrix.find(s=>s.key===key).rows.entries())assert.equal(v.adopted.star,p[key].mutagen[i]);}
 assert.equal(JSON.stringify([c,p]),before);
});

test('换用本篇转录表后同干承化星可相同，但不宣称完整作者盘或事件规则已齐',()=>{
 const c=candidate({transformationTable:'transcription'}),p=professionalPeriods(c,date),r=read(c,p);assert.equal(r.status,'ready');assert.ok(r.groups.every(g=>g.matrix.every(c=>c.rows.every(r=>r.status==='same'))));assert.equal(row(group(r,'origin'),'origin','科').adopted.star,'天府');assert.equal(r.sourceRuleComplete,false);assert.match(r.boundary,/不等于完整重排原书本命与运限/);
});

test('流年科经空宫参照进入迁移阅读，原星与原层身份不被搬入空宫',()=>{
 const c=candidate(),r=read(c),g=group(r,'yearly'),v=row(g,'yearly','科').adopted;assert.equal(v.star,'天机');assert.equal(v.origin.name,'田宅');assert.equal(v.origin.branch,'卯');assert.ok(!g.palaces.some(p=>p.branchIndex===v.origin.branchIndex));assert.equal(v.routes.length,1);assert.equal(v.routes[0].kind,'opposite-reference');assert.equal(v.routes[0].target.name,'子女');assert.equal(v.routes[0].target.branch,'酉');assert.equal(v.readingState,'observed');assert.ok(c.chart.palaces.find(p=>p.branch==='卯').majorStars.some(s=>s.name==='天机'));assert.ok(!c.chart.palaces.find(p=>p.branch==='酉').majorStars.some(s=>s.name==='天机'));
});

test('同一原星的四化身份、同层查表与不同阅读路径分别保留，物理星曜只存一份',()=>{
 const c=candidate(),r=read(c),s=buildWangMigrationLayersSynthesis(c,professionalPeriods(c,date),query),v=row(group(r,'yearly'),'yearly','科').adopted,id='wang:star:'+v.origin.branchIndex+':'+v.star;assert.equal(s.evidence.filter(e=>e.id===id).length,1);assert.equal(new Set(s.evidence.map(e=>e.id)).size,s.evidence.length);
 for(const g of r.groups){const f=s.findings.find(f=>f.id==='source:wang:migration:'+g.key);for(const role of f.referenceRoles[id]||[])assert.ok(role.startsWith(g.label));}
 const identities=s.evidence.filter(e=>e.fact.scope==='wang-migration-transformation-identity');assert.equal(identities.length,24);assert.ok(identities.every(e=>!('routes' in e.fact)));assert.ok(s.evidence.some(e=>e.fact.scope==='wang-migration-reading-route'&&e.fact.routes.length));
});

test('缺所选大限四化仍保留已核框架和本篇查表，不把缺项当表相同或未会入',()=>{
 const c=candidate(),p=professionalPeriods(c,date);p.decadal.mutagen=[];const r=read(c,p),g=group(r,'origin'),v=row(g,'decadal','科');assert.equal(r.status,'partial');assert.equal(g.frameStatus,'ready');assert.equal(v.adopted.status,'held');assert.equal(v.adopted.readingState,'held');assert.equal(v.reference.status,'ready');assert.equal(v.status,'held');assert.equal(row(g,'origin','科').adopted.status,'ready');
 const s=buildWangMigrationLayersSynthesis(c,p,query),f=s.findings.find(f=>f.id==='source:wang:migration:origin');assert.equal(f.status,'held');assert.equal(s.evidence.find(e=>e.id==='wang:migration:frame:origin').fact.status,'ready');
});

test('陈旧流年框架不从其他表补齐，但已知本命与大限四化仍保留',()=>{
 const c=candidate(),p=professionalPeriods(c,date);p.yearly.index=(p.yearly.index+1)%12;const r=read(c,p);assert.equal(group(r,'yearly').status,'held');assert.deepEqual(group(r,'yearly').matrix,[]);const g=group(r,'origin');assert.equal(row(g,'yearly','忌').adopted.status,'held');assert.equal(row(g,'yearly','忌').reference.status,'held');assert.equal(row(g,'origin','忌').adopted.status,'ready');assert.equal(row(g,'decadal','忌').adopted.status,'ready');
 const changed=candidate();changed.options.dateStr='1991-06-15';assert.equal(read(changed,professionalPeriods(c,date)).status,'held');
});

test('缺主星或杂曜清单时不把未列主星当空宫，不用不完整参照宣布范围外',()=>{
 for(const mode of ['major','misc','metadata']){const c=candidate(),p=professionalPeriods(c,date);if(mode==='major'){const owner=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='紫微'));owner.majorStars=owner.majorStars.filter(s=>s.name!=='紫微');}else if(mode==='misc')delete c.chart.palaces[0].adjectiveStars;else c.chart.palaces[0].adjectiveStars[0].branchIndex=11;const r=read(c,p);assert.equal(r.inventoriesComplete,false,mode);assert.ok(r.groups.every(g=>g.status==='held'&&!g.borrowingComplete));assert.ok(r.groups.some(g=>g.matrix.some(c=>c.rows.some(r=>r.adopted.status==='ready'&&r.adopted.routes.length===0&&r.adopted.readingState==='held'))));}
});

test('缺失或重复承化原星不借另一套表同名、其他宫位或其他层修复',()=>{
 for(const mode of ['missing','duplicate']){const c=candidate(),p=professionalPeriods(c,date),owner=c.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='天府'));if(mode==='missing')owner.majorStars=owner.majorStars.filter(s=>s.name!=='天府');else owner.majorStars.push({...owner.majorStars.find(s=>s.name==='天府')});const v=row(group(read(c,p),'origin'),'origin','科');assert.equal(v.reference.status,'held');assert.equal(v.adopted.status,'ready');assert.equal(v.status,'held');}
});

test('没有明确查询只核本命，不沿用旧限年；童限保留未起运而不是缺资料',()=>{
 const c=candidate(),p=professionalPeriods(c,date),r=reviewWangMigrationLayers(c,p);assert.deepEqual(r.groups.map(g=>g.key),['origin']);assert.deepEqual(r.groups[0].matrix.map(c=>c.key),['origin']);assert.equal(r.groups[0].status,'ready');
 const youngDate='1991-06-15',young=reviewWangMigrationLayers(c,professionalPeriods(c,youngDate),{date:youngDate,timeIndex:0});assert.equal(group(young,'decadal').status,'not-started');assert.equal(group(young,'origin').matrix.find(c=>c.key==='decadal').status,'not-started');assert.equal(group(young,'yearly').status,'ready');
});

test('晚子采用日与当前运限一致，只推进一次；不同查询时辰不借旧层次',()=>{
 const c=candidate({dayBoundary:'zi-start'}),date='2027-02-05',p=professionalPeriods(c,date,12),r=reviewWangMigrationLayers(c,p,{date,timeIndex:12});assert.equal(r.query.effectiveDate,'2027-02-06');assert.equal(r.status,'ready');const wrong=reviewWangMigrationLayers(c,p,{date,timeIndex:0});assert.ok(wrong.groups.some(g=>g.status==='held'));assert.equal(group(wrong,'yearly').status,'held');
});

test('实际综合阅读分开原文范围与观易整理，出处定位到本篇表及两例且事件仍未决',()=>{
 const c=candidate(),s=synth(c),method=s.methods.find(m=>m.id==='wang-reference'),ids=s.findings.filter(f=>f.id.startsWith('source:wang:migration:')).map(f=>f.id);assert.equal(ids.length,4);assert.ok(method.sourceFindingIds.includes('source:wang:migration:scope'));assert.equal(method.organizationFindingIds.filter(id=>id.startsWith('source:wang:migration:')).length,3);assert.equal(method.onlyCommon,false);
 for(const f of s.findings.filter(f=>f.id.startsWith('source:wang:migration:'))){const r=reviewZiweiFindingReferences(s,f);assert.deepEqual(r.missingRefs,[]);assert.deepEqual(r.sourceChecks,[]);assert.equal(r.referenceStatus,'ready');assert.equal(f.condition.sourceRuleComplete,false);}
 const source=method.sources.find(source=>source.url===WANG_MIGRATION_SOURCE.url&&source.sha256===WANG_MIGRATION_SOURCE.sha256);assert.ok(source.citations.some(c=>c.pages.includes(49)));assert.ok(source.citations.some(c=>c.pages.includes(151)&&c.pages.includes(152)));assert.ok(source.citations.some(c=>c.pages.includes(116)&&c.pages.includes(118)));
 const i=interpretZiweiQuestion({question:'2027年6月能实际出发吗？',criterion:'2027年6月实际出发',task:'event',referenceDate:'2026-12-17'}),e=reviewZiweiEventEvidence({interpretation:i,synthesis:s,topicId:'move',date}).events[0];assert.equal(e.outcomeStatus,'unresolved');assert.equal(e.argument.outcomeStatus,'unresolved');assert.equal(e.score,undefined);assert.equal(e.probability,undefined);assert.match(e.argument.conclusion,/保留未决/);assert.doesNotMatch(JSON.stringify(s.findings.filter(f=>f.id.startsWith('source:wang:migration:'))),/秦桧|1978|0850|丈夫遗弃|同居生活|卖国/);
 assert.ok(e.argument.steps.find(s=>s.id==='theme').entries.some(e=>e.id==='source:wang:migration:scope'));assert.equal(e.argument.steps.find(s=>s.id==='time').entries.filter(e=>e.id.startsWith('source:wang:migration:')).length,3);const own=e.argument.methodArguments.find(m=>m.id==='wang-reference');assert.equal(own.organizationEntries.filter(e=>e.id.startsWith('source:wang:migration:')).length,3);assert.ok(own.steps.every(s=>s.entries.every(e=>e.coverageKind!=='product-organization')));
 assert.ok(!synth(c,professionalPeriods(c,date),query,'career').findings.some(f=>f.id.startsWith('source:wang:migration:')));
});

test('真实时段候选的原位与分层路径差异进入比较，矩阵仍标为观易整理而非作者规则',async()=>{
 const p=buildProfessionalChart({...input,time:'10:59',rangeEnd:'1990-06-15T11:01'}),before=JSON.stringify(p),r=await compareZiweiSynthesis(p,'move',date,0,{yieldControl:()=>Promise.resolve()}),entry=r.rows.find(r=>r.id==='source:wang:migration:yearly');assert.equal(entry.status,'different');assert.equal(entry.methodId,'wang-reference');assert.ok(r.argumentSteps.find(s=>s.id==='time').rowIds.includes(entry.id));assert.equal(JSON.stringify(p),before);assert.equal(r.score,undefined);assert.equal(r.probability,undefined);
});
