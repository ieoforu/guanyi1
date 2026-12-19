import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {registeredSubjectAuspicious} from '../src/qimenCompound.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};

const form={asker:'主体规则流程测试',category:'求职',methodCase:'civil-job-self',natalGz:'甲子',purpose:'研习记录',questions:'能否取得这份工作？',deadline:'2026-12-31',success:'只核主体规则，不作真实预测'};
const report=(date='2026-01-05T04:00',extra={})=>makeQimenReport(castQimen(date),{...form,...extra});
const natal=r=>r.modernStudy.reading.compounds.find(c=>c.roleId==='natal');

test('实际甲子年命戊在艮八加地盘丙，青龙返首主体及条文对应，真实甲状态不改为戊',()=>{
 const r=report(),s=r.modernStudy,c=natal(r),role=s.roles.find(r=>r.id==='natal'),p=s.patterns.palaces.find(p=>p.number===role.palace);
 assert.equal(role.identityGz,'甲子');assert.equal(role.palace,8);assert.equal(role.positionStem,'戊');assert(p.pairs.some(p=>p.key==='戊丙'&&!p.exceptions.length));
 assert(c.subjectProof.proofs.some(p=>p.kind==='jia-zi-dragon'));assert(c.matches.some(g=>g.names.includes('青龙返首')));assert.equal(c.parts.find(p=>p.id==='identity').met,true);
 assert(c.cautions.some(x=>x.includes('悖格')&&x.includes('三吉门')&&x.includes('不可一概论凶')),'摘要须保留原盘已有例外，不能只抄格名');
 assert.equal(c.stateBasis.real.stem,'甲');assert.equal(c.stateBasis.position.stem,'戊');assert(c.stateBasis.real.branchStates.every(x=>x.state!=='墓'));assert.equal(c.parts.find(p=>p.id==='vigor').met,null);assert.notEqual(c.met,true);
 for(const s of c.subjectProof.sourceRefs)assert(MODERN_STUDY.sections.some(x=>x.id===s.sectionId));assert.match(qimenMarkdown(r),/SQ-JIA-SUBJECT 正文110、122、123页 \/ PDF128、140、141页/);
});

test('甲未墓而仪戊未无墓时，保留忌墓口径待核，不静默挑仪干状态放行青龙',()=>{
 const r=report('2026-01-01T08:00'),c=natal(r);assert.equal(c.parts.find(p=>p.id==='identity').met,true);assert(c.stateBasis.real.branchStates.some(x=>x.branch==='未'&&x.state==='墓'));assert(c.stateBasis.position.branchStates.every(x=>x.state!=='墓'));
 assert(!c.matches.some(g=>g.names.includes('青龙返首')));assert(c.blocked.some(g=>g.names.includes('青龙返首')&&g.reasons.some(x=>x.includes('真实甲在未为墓'))));assert(r.modernStudy.conflicts.some(x=>x.id==='MC-JIA-DRAGON-TOMB'));assert.equal(r.modernStudy.prediction,false);
});

test('门迫、仪戊墓和寄干主体继续拦住相应干叠，不由甲子对应删除原有忌项',()=>{
 for(const [date,reason] of [['2026-01-02T18:00','门迫'],['2026-01-10T04:00','戌墓'],['2026-01-15T04:00','随禽寄干']]){
  const c=natal(report(date));assert(!c.matches.some(g=>g.names.includes('青龙返首')),date);assert(c.blocked.some(g=>g.names.includes('青龙返首')&&g.reasons.some(x=>x.includes(reason))),date);
 }
});

test('甲寅年命的门宫义只核门与宫，不扩展到含天盘干条件的其他甲吉格',()=>{
 const r=report('2026-01-01T06:00',{natalGz:'甲寅'}),s=r.modernStudy,role=s.roles.find(r=>r.id==='natal'),c=natal(r),p=s.patterns.palaces.find(p=>p.number===role.palace);
 assert.deepEqual(c.subjectProof.proofs.map(p=>p.kind),['palace-only']);assert(c.matches.some(g=>g.names.includes('门宫义')));assert.equal(c.parts.find(p=>p.id==='identity').met,true);assert(!c.subjectProof.proofs.some(p=>p.kind==='jia-zi-dragon'));
 // Counterfactual registry entry isolates dependency handling, not a natural
 // plate or a published prediction case.
 const h=p.stemConditions.find(h=>h.stem===role.positionStem);p.groups.push({id:'counterfactual-stem',ruleIds:['QI-HE-counterfactual'],names:['反例用天干格'],facts:[h.key,'door:开'],factText:['反例位置'],sourceRefs:[],pending:false,exceptions:[]});
 const check=registeredSubjectAuspicious(s,role);assert(!check.matches.some(g=>g.names.includes('反例用天干格')));assert(check.blocked.some(g=>g.names.includes('反例用天干格')&&g.reasons.some(x=>x.includes('对应未核齐'))));
});

test('1080实际日期盘：甲子获准的天干格仅限本条，墓与寄干不越过边界，也不改基础盘',()=>{
 let dragon=0,palace=0,blocked=0;
 for(const f of external.fixtures){
  const c=castQimen(f.input),before=JSON.stringify(c),r=makeQimenReport(c,form),s=r.modernStudy,check=natal(r),role=s.roles.find(r=>r.id==='natal');assert.equal(JSON.stringify(c),before);assert.equal(s.prediction,false);
  if(check.subjectProof?.proofs.some(p=>p.kind==='palace-only'))palace++;
  for(const g of check.matches){assert(g.names.every(name=>['门宫和','门宫义','青龙返首'].includes(name)));if(g.names.includes('青龙返首')){dragon++;assert(check.subjectProof.proofs.some(p=>p.kind==='jia-zi-dragon'));const p=s.patterns.palaces.find(p=>p.number===role.palace),h=p.stemConditions.find(h=>h.stem==='戊');assert.equal(h.hosted,false);assert(check.stateBasis.real.branchStates.every(x=>x.state!=='墓'));}}
  if(check.blocked.some(g=>g.names.includes('青龙返首')))blocked++;
 }
 assert(dragon>0);assert(palace>0);assert(blocked>0);
});

test('主体依据随逐题报告封存和导出，遮蔽包不带本次证明，历史无证明字段不补算',async()=>{
 const r=report(),c=r.questions[0].reasoning.compounds.find(c=>c.roleId==='natal');assert(c.subjectProof);assert.match(qimenMarkdown(r).split('## 起局过程')[0],/本主体为甲子/);
 const record=await sealQimenRecord({id:'subject-proof-test',report:r,feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/本主体为甲子|"kind":"pattern-specific"/);
 record.report.questions[0].reasoning.compounds.find(c=>c.roleId==='natal').subjectProof.proofs[0].facts[0]='changed';assert.equal((await verifyQimenRecord(record)).status,'invalid');
 const old=report();old.reportVersion='GY-QM-REPORT-0.2.12';old.modernStudy.reading.compounds=[];old.modernStudy.reading.checks=[];delete old.modernStudy.reading.synthesis;for(const q of old.questions){q.reasoning.compounds=[];delete q.reasoning.synthesis;}assert.doesNotMatch(qimenMarkdown(old),/本主体为甲子|这里只说明已列格局各自的主体依赖/);
});

