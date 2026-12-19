import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from '../src/data/qimenWitnesses.json' with {type:'json'};
import {QIMEN_RULES,QIMEN_CONFLICTS} from '../src/data/qimenRules.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {questionAspects,asksTimingBasisOnly} from '../src/data/qimenProtocols.js';

test('24页书影预览、原PDF来源及页码可追溯，压缩图与登记摘要一致',()=>{
 assert.equal(manifest.witnesses.length,24);assert.equal(new Set(manifest.witnesses.map(w=>w.id)).size,24);
 for(const w of manifest.witnesses){const s=manifest.sources.find(s=>s.id===w.sourceId);assert(s);assert(w.page>0&&w.page<=s.pages);assert.match(s.sha256,/^[0-9a-f]{64}$/);assert(s.bytes>1_000_000);assert.match(s.pdfUrl,/^https:\/\/upload\.wikimedia\.org\//);
  assert.match(w.preview,/^\/qimen-sources\/SSID-\d+-p\d{3}-[0-9a-f]{16}\.webp$/);assert(w.preview.includes(w.previewSha256.slice(0,16)));const image=readFileSync(new URL('../public'+w.preview,import.meta.url));assert.equal(createHash('sha256').update(image).digest('hex'),w.previewSha256);
  assert(w.transcripts.length&&w.section&&w.note);assert.match(w.status,/选页/);
 }
 for(const x of [...QIMEN_RULES,...QIMEN_CONFLICTS])for(const w of x.witnesses)assert(manifest.witnesses.some(m=>m.id===w.id));
});
test('小暑印本852与中2下5分例、三奇同页差异、九星正文与表格分别保留',()=>{
 const c=id=>QIMEN_CONFLICTS.find(x=>x.id===id);
 assert.deepEqual(c('C01').witnesses.map(w=>[w.sourceId,w.page]),[['SK-SSID-1',33],['SK-SSID-2',49],['SK-SSID-2',55]]);
 assert.match(c('C01').witnesses[0].transcripts.join(''),/八五二/);assert.match(c('C01').decision,/8、2、5/);
 assert.equal(c('C02').witnesses[0].page,68);assert.equal(c('C02').witnesses[0].transcripts.length,2);
 assert.deepEqual(c('C03').witnesses.map(w=>w.page),[3,4]);assert.match(c('C03').decision,/不让其参与/);
});
test('新报告保存书影来源与异文快照，旧版导出不会被补入新核验',()=>{
 const report=makeQimenReport(castQimen('2026-11-14T00:00'),{asker:'测试',category:'合作',questions:'是否能提供有依据的具体时间？',deadline:'2026-12-31',success:'书面验收'});
 assert.equal(report.reportVersion,'GY-QM-REPORT-0.2.68');assert.equal(report.witnessVersion,manifest.version);assert.equal(report.witnessSourcesSnapshot.length,3);assert.equal(report.conflictsSnapshot.length,4);
 const old=structuredClone(report);delete old.witnessSourcesSnapshot;delete old.witnessVersion;delete old.conflictsSnapshot;old.rulesSnapshot=old.rulesSnapshot.map(({witnesses,...r})=>r);assert.match(qimenMarkdown(old),/此历史报告未保存书影核验快照/);assert.doesNotMatch(qimenMarkdown(old),/SK-SSID/);
 const digest=manifest.sources[0].sha256;report.witnessSourcesSnapshot[0].sha256='changed';assert.equal(manifest.sources[0].sha256,digest);
 const exported=qimenMarkdown(report);for(const w of manifest.witnesses)assert.equal(exported.split(`[${w.id}]`).length-1,1);assert.match(exported,/PDF第4页/);
});
test('应期能力问题直接回答能力边界，事项与时间的复合问题不被吞掉',()=>{
 const make=q=>makeQimenReport(castQimen('2026-11-14T00:00'),{asker:'测试',category:'回款',questions:q,deadline:'2026-12-31',success:'实际全额到账'}).questions[0];
 for(const q of ['是否能给出有依据的具体时间？','能否确定具体日期？','是否能提供有依据的具体时间？']){const answer=make(q);assert.equal(answer.intent,'timing-capability');assert.match(answer.conclusion,/不能给出有依据/);assert.match(answer.answer,/判断窗口/);assert.doesNotMatch(answer.answer,/付款意愿/);}
 for(const q of ['能否到账，并且能否给出具体时间？','能否回款并给出具体时间？']){assert.equal(asksTimingBasisOnly(q),false);assert(questionAspects(q).includes('事项结果'));assert.equal(make(q).intent,'event');}
 assert.equal(make('什么时候能全额到账？').intent,'event');
});

test('编号清理不能删掉小数金额、数字日期或版本号的前半部分',()=>{
 const text='3.5万元能否全额回款？\n2026.11.30前能否到账？\n0.2.4版是否保留原问题？\n1. 能否追回？\n2.何时到账？\n3、1月能否签约？';
 const r=makeQimenReport(castQimen('2026-11-14T00:00'),{asker:'测试',category:'回款',questions:text,deadline:'2026-12-31',success:'按原金额和期限核对'});
 assert.deepEqual(r.questions.map(q=>q.question),['3.5万元能否全额回款？','2026.11.30前能否到账？','0.2.4版是否保留原问题？','能否追回？','何时到账？','1月能否签约？']);assert.equal(r.caseInfo.questions,text);
});







