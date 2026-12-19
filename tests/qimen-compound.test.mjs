import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {assessPartnerCompound} from '../src/qimenCompound.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
// This fixture tests relation support, not actual distribution of profit.
const form={asker:'测试',category:'合作',methodCase:'joint-business',questions:'合伙经营对我方有利吗？\n能否签约？',deadline:'2026-12-31',success:'本次合伙经营对我方有利'};
const study=()=>buildModernStudy(castQimen('2026-01-01T12:00'),form);
const position=s=>s.patterns.palaces.find(p=>p.number===s.roles.find(r=>r.id==='partner').palace);
test('实际盘逐项核：壬在坤二为主干，开门得宫生为义，坤土生兑金',()=>{
 const s=study(),c=assessPartnerCompound(s);assert.equal(s.roles.find(r=>r.id==='partner').realStem,'壬');assert.equal(c.met,true);assert(c.parts.every(p=>p.met===true));assert(c.matches.some(g=>g.names.includes('门宫义')));assert.match(c.facts.join('；'),/坤二.*兑七/);
});
test('单有相生、待验、带例外或另一寄干的格局不能补齐主体吉格',()=>{
 for(const mode of ['none','pending','exception','other-stem','military']){
  const s=study(),p=position(s);
  if(mode==='none')p.groups=[];
  if(mode==='pending')p.groups.forEach(g=>g.pending=true);
  if(mode==='exception')p.groups.forEach(g=>g.exceptions=['本条原有忌项']);
  if(mode==='other-stem')p.groups=[{id:'foreign',ruleIds:['DUN-REN'],names:['人遁'],facts:['heaven:hosted:丁'],factText:['寄干丁'],sourceRefs:[],pending:false,exceptions:[]}];
  if(mode==='military')p.groups=[{id:'military',ruleIds:['DUN-GUI'],names:['鬼遁'],facts:[],factText:[],sourceRefs:[],pending:false,exceptions:[]}];
  assert.equal(assessPartnerCompound(s).met,null,mode);
 }
});
test('门宫格不要求把仪干冒充真实甲；甲与寄干的天干类吉格仍需单独对应',()=>{
 // Hold the parsed palace fixed to isolate rule dependencies. This edited
 // role is not presented as a naturally occurring hour-Jia plate.
 const s=study(),r=s.roles.find(r=>r.id==='partner');Object.assign(r,{realStem:'甲',identityGz:'甲辰',symbol:'甲（遁壬）'});assert.equal(assessPartnerCompound(s).met,true);assert(assessPartnerCompound(s).subjectProof.proofs.some(p=>p.kind==='palace-only'));
 const hosted=study(),hr=hosted.roles.find(r=>r.id==='partner');position(hosted).stemConditions.find(h=>h.stem===hr.positionStem).hosted=true;assert.equal(assessPartnerCompound(hosted).met,true);
 for(const pending of [s,hosted]){position(pending).groups=[];assert.equal(assessPartnerCompound(pending).met,null);}
 const controlled=study();controlled.relations.find(r=>r.from==='partner'&&r.to==='self').kind='controls';assert.equal(assessPartnerCompound(controlled).met,false);
});
test('1080个日期盘的复合式必须满足全部组成，且不修改基础盘',()=>{
 let matched=0;
 for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),s=buildModernStudy(c,form);assert.equal(JSON.stringify(c),before);for(const compound of s.reading.compounds)if(compound.met===true){matched++;assert(compound.parts.every(p=>p.met===true));assert(compound.matches.length);assert.notEqual(s.roles.find(r=>r.id==='partner').realStem,'甲');}}
 assert(matched>0);
});
test('逐题保存组成和页码，签约不被利益代答，快照变更可发现',async()=>{
 const r=makeQimenReport(castQimen('2026-01-01T12:00'),form);assert.equal(r.reportVersion,'GY-QM-REPORT-0.2.68');assert.equal(r.questions[0].reasoning.compounds[0].met,true);assert(r.questions[1].reasoning.missing.some(x=>x.includes('代答')));assert(r.questions.every(q=>q.status==='未形成可验证预测'));assert.match(qimenMarkdown(r),/复合条件逐项核对/);assert.match(qimenMarkdown(r),/门宫义 \[SQ-AUSPICIOUS 正文126页/);
 const sealed=await sealQimenRecord({id:'compound',report:r,feedback:{actual:''}});sealed.report.questions[0].reasoning.compounds[0].met=false;assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});







