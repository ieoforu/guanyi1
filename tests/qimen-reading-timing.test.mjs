import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQimenPlate,castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {buildCaseReading} from '../src/qimenCaseReading.js';
import {analyzeQimenTiming} from '../src/qimenTiming.js';
import {questionAspects} from '../src/data/qimenProtocols.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket,reviewReadiness} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};

const form=extra=>({asker:'本人',category:'回款',methodCase:'debt-collection',purpose:'界面测试',questions:'这笔借款能否收回？\n能否全额收回？\n何时到账？\n能否在本月内到账？',deadline:'2026-12-31',success:'全部本息实际到账',...extra});
// Local conditions transcribed from SQ-2011 p.147, not invented date cases.
const chiefCases=[
 ['甲子',9,'CHIEF-CLASH','丑'],['甲午',1,'CHIEF-CLASH','未'],['甲寅',2,'CHIEF-CLASH','亥'],
 ['甲申',8,'CHIEF-CLASH','巳'],['甲戌',4,'CHIEF-CLASH','卯'],['甲辰',6,'CHIEF-CLASH','酉'],
 ['甲戌',2,'CHIEF-PUNISH','卯'],['甲子',3,'CHIEF-PUNISH','丑'],['甲寅',4,'CHIEF-PUNISH','亥']
];
function chiefTiming(xun,palace){const c=buildQimenPlate({ju:1,dun:'阳',hourGz:xun});c.chief.starTarget=palace;return analyzeQimenTiming(c,[],'2026-12-31');}

test('应期转述九个冲刑原例与旬空：只给条件候选支，不配日期或任选分支',()=>{
 for(const [xun,palace,id,branch] of chiefCases){const t=chiefTiming(xun,palace);assert.deepEqual(t.routes.find(r=>r.id===id)?.candidates,[branch],xun+palace);assert.equal(t.computedDate,null);assert.equal(t.unit,null);assert.equal(t.selectedMethod,null);}
 const empty=chiefTiming('甲子',6);assert.deepEqual(empty.routes.find(r=>r.id==='CHIEF-VOID').candidates,['戌','亥']);assert.equal(empty.chief.voidCoverage,'full');
 const both=chiefTiming('甲戌',2);assert.deepEqual(both.routes.map(r=>r.candidates),[['卯'],['申']]);assert(both.gates.some(g=>g.id==='TIMING-PRIORITY'));assert(both.gates.some(g=>g.id==='TIMING-PARTIAL-VOID'));assert.equal(both.chief.voidCoverage,'partial');assert.equal(both.computedDate,null);
 const neither=chiefTiming('甲子',1);assert.equal(neither.routes.length,0);assert.match(neither.checks[0].fact,/未见/);assert.match(neither.checks[1].fact,/未符合/);
});

test('1080个真实盘的应期条件不修改原盘，不以期限或内外盘票数生成日期',()=>{
 for(const f of external.fixtures){const c=buildQimenPlate(f.expected),before=JSON.stringify(c),t=analyzeQimenTiming(c,[],'2027-01-01');assert.equal(JSON.stringify(c),before);assert.equal(t.computedDate,null);assert.equal(t.unit,null);assert.equal(t.selectedMethod,null);assert(t.routes.every(r=>r.met));}
 const c=castQimen('1995-09-12T07:30'),a=analyzeQimenTiming(c,[],'1995-09-30'),b=analyzeQimenTiming(c,[],'2027-12-31');assert.deepEqual(a.routes,b.routes);assert.notEqual(a.window,b.window);
});

test('原问题结果、全额、具体时间及期限内分别选依据，金额和版本号保持原样',()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),form());
 assert.equal(r.reportVersion,'GY-QM-REPORT-0.2.68');assert(r.questions[0].reasoning.evidence.some(e=>e.id==='DEBT-RECOVER'));
 assert(!r.questions[2].reasoning.evidence.some(e=>e.id==='DEBT-RECOVER'));assert(r.questions[2].reasoning.timing);assert(r.questions[3].aspects.includes('时间'));
 assert.match(r.questions[0].reasoning.evidence.find(e=>e.id==='DEBT-RECOVER').facts.join('；'),/离九.*坤二.*离九.*乾六/);
 assert.doesNotMatch(r.questions[2].reasoning.timing.gates.map(g=>g.reason).join('；'),/文职|求职|签约|通知/);
 for(const text of ['能否在本月内回款？','6月30日前能否到账？','两个月内能否到账？','2026-11-30前能否到账？'])assert(questionAspects(text).includes('时间'),text);
 assert(!questionAspects('3.5万元能否全额收回？').includes('时间'));assert(!questionAspects('0.2.6版能否保留问题？').includes('时间'));
 const mixed=makeQimenReport(castQimen('1995-09-12T07:30'),form({questions:'这笔工程尾款能否收回？'}));assert.equal(mixed.questions[0].reasoning.evidence.length,0);assert(mixed.questions[0].reasoning.missing.some(x=>x.includes('借贷债务')));
});

test('天乙用本星九星月令核休囚，不把落宫旺或月令废偷换为该条状态',()=>{
 const c=castQimen('1995-09-12T07:30'),s=buildModernStudy(c,form()),debtor=s.roles.find(x=>x.id==='debtor'),p=s.states.palaces.find(x=>x.number===debtor.palace),star=[p.star,p.companion].find(x=>x?.name===debtor.symbol);
 s.relations.find(x=>x.from==='collector'&&x.to==='debtor').kind='generated-by';star.monthState='休';star.palaceState='旺';
 const weak=buildCaseReading(c,s);assert(weak.items.some(x=>x.id==='DEBT-WEAK-GENERATE'&&x.topics.includes('amount')));
 star.monthState='废';const unclassified=buildCaseReading(c,s);assert(!unclassified.items.some(x=>x.id==='DEBT-WEAK-GENERATE'));assert(unclassified.unresolved.some(x=>x.includes('废')));
});

test('合伙六种实际宫位关系保持方向，利益不代签约，相生不自动补吉格前提',()=>{
 const cases=[['2026-01-01T00:00',3,2,'distribution','我方宫克合伙方宫'],['2026-01-01T02:00',2,4,'constraint','合伙方宫克我方宫'],['2026-01-01T08:00',9,8,'distribution','我方宫生合伙方宫'],['2026-01-01T12:00',7,2,'support','合伙方宫生我方宫'],['2026-01-01T18:00',2,2,'distribution','双方取用同宫'],['2026-01-04T02:00',7,6,'distribution','双方宫位五行比和']];
 for(const [date,self,partner,polarity,title] of cases){const r=makeQimenReport(castQimen(date),form({category:'合作',methodCase:'joint-business',questions:'双方合伙经营对我有利吗？\n能否签约？'}));assert.equal(r.modernStudy.roles[0].palace,self);assert.equal(r.modernStudy.roles[1].palace,partner);assert(r.modernStudy.reading.items.some(e=>e.title===title&&e.polarity===polarity),date);assert(r.questions[1].reasoning.missing.some(x=>x.includes('代答')));assert(r.questions.every(q=>q.status==='未形成可验证预测'));}
});

test('新增解释与应期快照可审计和导出，旧版不补新栏，遮蔽包不带原解释',async()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),form({purpose:'前瞻观察'}));assert.match(qimenMarkdown(r),/本题依据/);assert.match(qimenMarkdown(r),/应期条件分支快照/);
 const old=structuredClone(r);for(const q of old.questions)delete q.reasoning;delete old.modernStudy.reading;delete old.modernStudy.timing.version;assert.doesNotMatch(qimenMarkdown(old),/本题依据：|应期条件分支快照|分类条件核对/);
 r.questions[0].reasoning.summary='ORIGINAL_QUESTION_REASON_ANCHOR';const record=await sealQimenRecord({id:'reading-timing',report:r,feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/ORIGINAL_QUESTION_REASON_ANCHOR|GY-QM-TIMING|GY-QM-CASE-READING/);assert.equal(reviewReadiness(record).predictionCount,0);
 record.report.modernStudy.timing.gates[0].reason='changed';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});







