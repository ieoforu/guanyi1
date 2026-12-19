import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {resolveModernRoles} from '../src/qimenModern.js';
import {QIMEN_NATAL_GANZHI,normalizeNatalGz,natalPositionStem} from '../src/qimenNatal.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import {sealQimenRecord,verifyQimenRecord,canonicalJson,digest} from '../src/qimenAudit.js';
import {buildResultMaskedPacket,prepareQimenImport,reviewReadiness} from '../src/qimenValidation.js';
import {prepareIndependentImport,readingCase,readingBinding} from '../src/qimenIndependent.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import fixture from './fixtures/qimen/natal-book-position.json' with {type:'json'};
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};

const form={asker:'年命流程测试',category:'求职',methodCase:'civil-job-self',purpose:'研习记录',natalGz:'甲寅',questions:'能否取得这份工作？\n何时取得？\n能否收到书面录用？',deadline:'2026-12-31',success:'仅作自动化流程核验，不作真实前瞻样本'};
const report=(extra={})=>makeQimenReport(castQimen('2026-01-02T06:00'),{...form,...extra});
async function setup(extra={},legacy=false){
 const snapshot=report(extra);if(legacy){for(const q of snapshot.questions){delete q.successCriterion;delete q.criterionSource;}snapshot.reportVersion='GY-QM-REPORT-0.2.24';}
 const record=await sealQimenRecord({id:'natal-flow-test',report:snapshot,feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]),r=packet.cases[0].independentReading;
 Object.assign(r,{id:'natal-reader-test',reader:'流程测试解读人',method:'只核绑定与封存，不构成预测',writtenAt:new Date().toISOString(),resultUnknown:false});
 for(const a of r.answers){a.reason='流程测试不判断';a.sources=['SQ-NATAL'];a.timing.reason='未定应期';a.baseline.reason='基线不判断';}
 return {record,packet};
}

test('六十甲子输入与六甲借仪映射，拒绝只知天干、生肖、非法干支或错误事项范围',()=>{
 assert.equal(QIMEN_NATAL_GANZHI.length,60);assert.equal(new Set(QIMEN_NATAL_GANZHI).size,60);
 for(const [gz,stem] of Object.entries({甲子:'戊',甲戌:'己',甲申:'庚',甲午:'辛',甲辰:'壬',甲寅:'癸'}))assert.equal(natalPositionStem(gz),stem);
 for(const gz of QIMEN_NATAL_GANZHI)assert(natalPositionStem(gz));
 assert.equal(normalizeNatalGz(undefined),'');assert.equal(normalizeNatalGz(' 甲寅 '),'甲寅');assert.equal(natalPositionStem('丙寅'),'丙');
 for(const value of ['甲丑','甲','属虎','1974',12])assert.throws(()=>normalizeNatalGz(value),/有效六十甲子/);
 assert.throws(()=>report({category:'合作',methodCase:'joint-business'}),/只用于本人文职求职/);assert.throws(()=>report({methodCase:''}),/只用于本人文职求职/);
});

test('手录原例甲寅年命借癸落巽四，与当前日时旬仪不同：只核定位，不扩展母测子规则',()=>{
 assert.equal(fixture.sourceSha256,MODERN_STUDY.sources[0].sha256);const c=castQimen(fixture.date),before=JSON.stringify(c);
 for(const key of ['dayGz','hourGz','dun','ju'])assert.equal(c[key],fixture[key]);
 const n=resolveModernRoles(c,'civil-job-self',{natalGz:fixture.natalGz}).find(x=>x.id==='natal');
 assert.equal(n.realStem,'甲');assert.equal(n.positionStem,fixture.instrument);assert.equal(n.palace,fixture.palace);assert.notEqual(n.positionStem,c.hidden);assert.notEqual(n.positionStem,c.dayHidden);
 const p=c.cells[n.palace];for(const key of ['star','door','earth'])assert.equal(p[key],fixture[key]);assert.equal(JSON.stringify(c),before);
 assert.match(MODERN_STUDY.sections.find(s=>s.id==='SQ-NATAL').decision,/不据此新增代问/);
});

test('年命与日干是同一人的两条路径，逐项保存，纯时间及书面环节不以支持路径代答',()=>{
 const r=report(),s=r.modernStudy;assert.deepEqual(s.roles.map(x=>x.id),['self','work','natal']);assert(s.relations.some(x=>x.from==='work'&&x.to==='natal'));
 assert.deepEqual(s.reading.compounds.map(x=>x.id),['JOB-DAY-SUPPORT','JOB-NATAL-SUPPORT']);assert(s.reading.compounds.every(c=>c.parts.length===6&&c.parts.find(x=>x.id==='vigor').met===null));
 assert.equal(r.questions[0].reasoning.compounds.length,2);assert.equal(r.questions[1].reasoning.compounds.length,0);assert.equal(r.questions[2].reasoning.compounds.length,0);assert(r.questions.every(q=>q.status==='未形成可验证预测'));
 const i=s.states.identities.find(x=>x.roleId==='natal');assert(i.sourceIds.includes('SQ-NATAL'));assert.match(i.note,/不借起局日时旬仪/);assert.equal(i.real.stem,'甲');assert.equal(i.position.stem,'癸');
 assert.match(qimenMarkdown(r),/本人出生年干支：甲寅/);assert.match(qimenMarkdown(r),/年命路径：本人条件与工作宫相生/);
});

test('同干同宫共用位置条件和关系，不重复列年命支持；空白年命不增造路径',()=>{
 const r=report({natalGz:'丙寅'}),s=r.modernStudy,c=s.reading.compounds.find(x=>x.roleId==='natal');
 assert.equal(s.roles[0].palace,s.roles[2].palace);assert.equal(c.sharedWith,'JOB-DAY-SUPPORT');assert.match(c.sharedNote,/不作为第二份独立支持/);assert(!s.reading.items.some(x=>x.id==='JOB-NATAL-RELATION'));
 const n=report({natalGz:''});assert(!n.modernStudy.roles.some(x=>x.id==='natal'));assert.equal(n.modernStudy.reading.compounds.length,1);assert.equal(n.modernStudy.reading.compounds[0].alternative.status,'未启用');
 assert.doesNotMatch(qimenMarkdown(n),/本人出生年干支：/);
});

test('1080个日期盘的出生年干支均独立定位，年命信息不改变基础排盘或预测状态',()=>{
 for(const [i,f] of external.fixtures.entries()){
  const c=castQimen(f.input),before=JSON.stringify(c),r=makeQimenReport(c,{...form,natalGz:QIMEN_NATAL_GANZHI[i%60]}),n=r.modernStudy.roles.find(x=>x.id==='natal');
  assert.equal(JSON.stringify(c),before);assert.equal(n.positionStem,natalPositionStem(r.caseInfo.natalGz));assert([c.cells[n.palace].heaven,c.cells[n.palace].heavenExtra].includes(n.positionStem));assert.equal(r.modernStudy.prediction,false);assert(r.questions.every(q=>q.status==='未形成可验证预测'));
 }
});

test('年命进入遮蔽题面与绑定摘要，改写、删除或追加不符原档年命均拒绝，原档不动',async()=>{
 const {record,packet}=await setup(),before=canonicalJson(record);assert.equal(packet.cases[0].question.natalGz,'甲寅');assert.equal(readingCase(record).question.natalGz,'甲寅');
 for(const mutate of [c=>c.question.natalGz='甲子',c=>delete c.question.natalGz]){const bad=structuredClone(packet);mutate(bad.cases[0]);await assert.rejects(prepareIndependentImport(JSON.stringify(bad),[record]),/绑定摘要/);}
 const rehashed=structuredClone(packet);rehashed.cases[0].question.natalGz='甲子';rehashed.cases[0].caseDigest=await digest(readingBinding(rehashed.cases[0]));rehashed.cases[0].independentReading.caseDigest=rehashed.cases[0].caseDigest;await assert.rejects(prepareIndependentImport(JSON.stringify(rehashed),[record]),/绑定摘要/);
 const accepted=await prepareIndependentImport(JSON.stringify(packet),[record]);assert.equal(accepted.added,1);assert.equal(accepted.records[0].readings[0].resultUnknown,false);assert.equal(canonicalJson(record),before);assert.equal(reviewReadiness(accepted.records[0]).predictionCount,0);assert.equal((await verifyQimenRecord(accepted.records[0])).status,'valid');
 const noNatal=await setup({natalGz:''}),added=structuredClone(noNatal.packet);added.cases[0].question.natalGz='甲寅';await assert.rejects(prepareIndependentImport(JSON.stringify(added),[noNatal.record]),/绑定摘要/);
});

test('旧绑定省略年命键，既有独立解读继续有效，不回填当前输入；新报告更改年命可被发现',async()=>{
 const {record,packet}=await setup({natalGz:undefined},true),oldCase=readingCase(record);assert.equal('natalGz' in oldCase.question,false);
 const legacyBinding={id:record.id,ruleVersion:record.report.profile,reportVersion:record.report.reportVersion,question:{category:'求职',methodCase:'civil-job-self',questions:record.report.questions.map(q=>q.question),knownSituation:'',deadline:form.deadline,success:form.success},chart:record.report.chart,rules:record.report.rulesSnapshot,sources:record.report.sourcesSnapshot,conflicts:record.report.conflictsSnapshot,modernReference:record.report.modernStudy.reference};
 assert.equal(await digest(readingBinding(oldCase)),await digest(legacyBinding));const imported=await prepareIndependentImport(JSON.stringify(packet),[record]);assert.equal((await verifyQimenRecord(imported.records[0])).status,'valid');
 const fresh=await setup();fresh.record.report.caseInfo.natalGz='甲子';assert.equal((await verifyQimenRecord(fresh.record)).status,'invalid');
});

test('年命及两条路径快照随档案往返，输入后续修改不回写，旧报告不补年命',async()=>{
 const input={...form},r=makeQimenReport(castQimen('2026-01-02T06:00'),input);input.natalGz='甲子';assert.equal(r.caseInfo.natalGz,'甲寅');
 const record=await sealQimenRecord({id:'natal-archive',report:r,feedback:{actual:''}}),imported=await prepareQimenImport(JSON.stringify({schema:3,records:[record]}));assert.equal(imported.added,1);assert.equal(imported.records[0].report.caseInfo.natalGz,'甲寅');assert.equal((await verifyQimenRecord(imported.records[0])).status,'valid');
 const old=makeQimenReport(castQimen('2026-01-02T06:00'),{...form,natalGz:undefined});old.reportVersion='GY-QM-REPORT-0.2.11';assert.doesNotMatch(qimenMarkdown(old),/本人出生年干支：|年命路径：本人条件与工作宫相生/);
});
