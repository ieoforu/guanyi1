import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {debtLocationScope,debtLocationLines} from '../src/qimenDebtLocationScope.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {qimenMarkdown} from '../src/qimenExport.js';
test('追款位置事实分角色且保留非值符身份，说明与导出不将刑象解释成失败',()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),{asker:'源例程序测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回',deadline:'1995-09-30'});
 const q=r.questions[0],scope=q.ruleAssessment.locationScope;
 assert.equal(q.ruleAssessment.issued,false);
 const creditor=scope.groups.find(g=>g.roles.some(r=>r.id==='creditor')),collector=scope.groups.find(g=>g.roles.some(r=>r.id==='collector'));
 assert(creditor.facts.some(f=>f.kind==='door-pressure'));
 const xin=collector.facts.find(f=>f.stem==='辛');assert(xin);assert.equal(xin.isChiefInstrument,false);assert.equal(xin.hosted,false);
 assert(q.plainAnswer.missing.some(s=>s.includes('债权方在坤二')));assert(q.plainAnswer.missing.some(s=>s.includes('讨债方在离九')));
 assert.match(qimenMarkdown(r),/不代表对应的人已经发生现实问题/);
 assert.equal(q.plainAnswer.outcome,null);
});
test('同宫角色共用位置记录，缺少资料不补造无阻力，输出不持有原对象',()=>{
 const s={roles:[{id:'creditor',label:'债权方',palace:1,palaceName:'坎一'},{id:'collector',label:'讨债方',palace:1,palaceName:'坎一'}]};
 const a=debtLocationScope(s);assert.equal(a.groups.length,1);assert.equal(a.groups[0].roles.length,2);assert.equal(a.groups[0].missing.length,2);assert.equal(a.groups[0].facts.length,0);
 s.roles[0].label='changed';assert.equal(a.groups[0].roles[0].label,'债权方');
});
test('位置专业说明只读保存快照、导出不补写旧档，身份篡改仍能检出',async()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),{asker:'档案测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回',deadline:'1995-09-30'});
 const scope=r.questions[0].ruleAssessment.locationScope,before=JSON.stringify(r),md=qimenMarkdown(r);
 for(const line of debtLocationLines(scope))assert(md.includes(line));
 assert.match(md,/天盘辛：六仪击刑；天盘主干；非本时旬首仪/);assert.equal(JSON.stringify(r),before);
 const old=structuredClone(r);delete old.questions[0].ruleAssessment.locationScope;
 assert.deepEqual(debtLocationLines(undefined),[]);assert.doesNotMatch(qimenMarkdown(old),/GY-QM-DEBT-LOCATION-SCOPE/);
 const sealed=await sealQimenRecord({id:'location-evidence',report:r,feedback:{actual:''}});
 assert.equal((await verifyQimenRecord(sealed)).status,'valid');
 sealed.report.questions[0].ruleAssessment.locationScope.groups.find(g=>g.palace===9).facts.find(f=>f.stem==='辛').isChiefInstrument=true;
 assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
