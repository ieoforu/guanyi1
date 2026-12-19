import test from 'node:test';
import assert from 'node:assert/strict';
import {analysePartnerQuestion} from '../src/qimenPartnerQuestion.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {partnerQuestionScope} from '../src/qimenPartnerSynthesis.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
const form={asker:'合伙对象防错测试',category:'合作',methodCase:'joint-business',purpose:'研习记录',questions:'这次经营能否让我获利？',success:'我方本次合伙经营实际获利',deadline:'2026-12-31'};
const report=extra=>makeQimenReport(castQimen('2026-01-03T10:00'),{...form,...extra});
test('收益对象不能从他、她、合伙人改成我方；双方或混合主语不当作单方收益',()=>{
 for(const q of ['他能获利吗？','她能赚到钱吗？','合伙人能盈利吗？','另一方有收益吗？','他们会挣到钱吗？']){const a=analysePartnerQuestion(q);assert.equal(a.subject,'partner',q);assert(a.issues.some(i=>i.id==='PARTNER-OTHER-PROFIT'),q);}
 for(const q of ['我和他都能赚钱吗？','他和我能赚钱吗？','我与对方各自能获利吗？','我们和她都能获利吗？','双方都能赚钱吗？','我们俩都能盈利吗？','这次合作整体利润能为正吗？','谁能获利？']){const a=analysePartnerQuestion(q);assert.equal(a.subject,'both',q);assert(a.issues.some(i=>i.id==='PARTNER-BOTH-PROFIT'),q);}
});
test('提及他方不等于问他方收益，明确问我方时仍采用我方收益观察点',()=>{
 for(const q of ['和他合伙，我能赚钱吗？','和她合伙我能获利吗？','对方介绍的项目能让我获利吗？','双方合作后我方能获得收益吗？','我与对方合作，我能获利吗？','对方投入了资金，我能挣到钱吗？','这次合伙经营赚不赚钱？','其他合伙项目能赚钱吗？','我和他合作能赚钱吗？','和他合伙能赚钱吗？','与对方合作能盈利吗？','跟这位合伙人合作能获利吗？']){const a=analysePartnerQuestion(q);assert.equal(a.subject,'self',q);assert.equal(a.focus,'profit',q);assert.equal(a.issues.length,0,q);const r=report({questions:q});assert.equal(r.questions[0].reasoning.partner.focus,'profit');assert(r.questions[0].reasoning.evidence.every(e=>['PROFIT-RELATION','ROLE-ADVERSE-self','ROLE-ADVERSE-profit'].includes(e.id)));}
 for(const q of ['我和他合作都能赚钱吗？','我与对方合作各自能获利吗？'])assert.equal(analysePartnerQuestion(q).subject,'both',q);
});
test('回本、分红、意图、策略和合作成立分别挡住，不默认为经营利润',()=>{
 const cases=[['这次合作能回本吗？','PARTNER-CAPITAL'],['合伙经营能保证本金吗？','PARTNER-CAPITAL'],['这次利润能分到我手里吗？','PARTNER-DISTRIBUTION'],['我们应得的分红能到手吗？','PARTNER-DISTRIBUTION'],['合伙人会骗我吗？','PARTNER-INTENT'],['他会卷款跑路吗？','PARTNER-INTENT'],['我该不该跟他合伙？','PARTNER-ACTION'],['合伙经营为什么会这样？','PARTNER-ACTION'],['合伙经营要怎么做？','PARTNER-ACTION'],['这次合伙能谈成吗？','PARTNER-FORMATION'],['这次合作会不会亏损？','PARTNER-LOSS'],['这件事是不是我的贵人？','PARTNER-TARGET-UNKNOWN']];
 for(const [questions,id]of cases){const r=report({questions}),q=r.questions[0];assert(q.reasoning.questionScope.issues.some(i=>i.id===id),questions);assert(!q.reasoning.partner,questions);assert.equal(q.reasoning.evidence.length,0);assert.equal(q.reasoning.compounds.length,0);assert.equal(q.plainAnswer.observations.length,0);assert.equal(q.ruleAssessment.issued,false);assert(q.ruleAssessment.gates.some(g=>g.id===id));}
});
test('同题混有合同、利润与金额不忽略未核环节；只问时间不出现收益结论',()=>{
 const q=report({questions:'合同能否签订并获利100万元？'}).questions[0];assert(q.reasoning.questionScope.issues.some(i=>i.id==='PARTNER-STAGE'));assert(q.reasoning.questionScope.issues.some(i=>i.id==='PARTNER-AMOUNT'));assert.equal(q.reasoning.evidence.length,0);assert.match(q.plainAnswer.explanation,/签合同/);assert.match(q.plainAnswer.explanation,/能赚多少钱/);
 const time=report({questions:'何时获利？'}).questions[0];assert(!time.reasoning.partner);assert.equal(time.ruleAssessment.forecast,null);assert(time.ruleAssessment.gates.some(g=>g.id==='PARTNER-TIMING-PENDING'));assert.doesNotMatch(time.plainAnswer.answer,/有支持|对合伙方不利/);
});
test('不明确目标时不默认代答，明确合伙总览仍保留两项关系与相反信息',()=>{
 const r=report({questions:'这次合伙经营如何？'}),q=r.questions[0];assert(q.reasoning.partner.benefit&&q.reasoning.partner.profit);assert.equal(q.reasoning.partner.benefit.status,'self-constrained');assert.equal(q.reasoning.partner.profit.status,'support');assert.match(q.plainAnswer.explanation,/不能用其中一项代答另一项/);assert.equal(q.ruleAssessment.forecast,null);
 const p=r.modernStudy.reading.partner;assert.equal(partnerQuestionScope(p,'他能获利吗？'),null);assert.equal(partnerQuestionScope(p,'这是怎么回事？'),null);assert(p.benefit&&p.profit);
});
test('逐题标准指向另一方时不偷换对象；合伙解释不带求职专用失败原因',()=>{
 for(const success of ['对方实际获利','双方各自实际盈利']){const q=report({success}).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='PARTNER-SUCCESS-SUBJECT-MISMATCH'));assert.match(q.plainAnswer.answer,/指向不同的人/);assert.equal(q.plainAnswer.observations.length,0);assert.equal(q.ruleAssessment.forecast,null);}
 for(const questions of ['他能获利吗？','我和他都能赚钱吗？']){const q=report({questions}).questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='PARTNER-SUCCESS-SUBJECT-MISMATCH'));assert.match(q.plainAnswer.explanation,/不同的收益对象/);assert.equal(q.ruleAssessment.forecast,null);}
 const q=report().questions[0];assert(q.ruleAssessment.gates.some(g=>g.id==='PARTNER-OUTCOME-PENDING'));assert.doesNotMatch(q.ruleAssessment.gates.map(g=>g.reason).join(''),/取得所问工作|取得所问文职工作|总体求职|录用结果/);assert.equal(q.ruleAssessment.issued,false);
 const other=report({category:'其他',methodCase:'',questions:'这件事如何？',success:'事项完成'}).questions[0];assert.deepEqual(other.ruleAssessment.gates.map(g=>g.id),['METHOD-NOT-REGISTERED']);assert.doesNotMatch(other.ruleAssessment.gates[0].reason,/求职/);
});
test('原题对象、范围与标准封存导出，篡改可发现；遮蔽包不泄漏对象分析和原答案',async()=>{
 const r=report({questions:'他能获利吗？\n和他合伙我能获利吗？'}),record=await sealQimenRecord({id:'partner-scope',report:r,feedback:{actual:''}}),before=JSON.stringify(record);assert.equal((await verifyQimenRecord(record)).status,'valid');assert.match(qimenMarkdown(r,record),/不能把你方收益线索转给对方/);assert.match(qimenMarkdown(r,record),/SQ-PARTNER-SCOPE/);const packet=await buildResultMaskedPacket([record]);assert.deepEqual(packet.cases[0].question.questions,r.questions.map(q=>q.question));assert.doesNotMatch(JSON.stringify(packet),/GY-QM-PARTNER-QUESTION|targetCheck|PARTNER-OTHER-PROFIT|PROFIT-RELATION|指向不同的人/);assert.equal(JSON.stringify(record),before);
 record.report.questions[0].reasoning.questionScope.subject='self';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
