import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {assessJobCompound} from '../src/qimenJobCompound.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};

const form={asker:'日干路径界面测试',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',questions:'能否取得这份工作？\n何时取得这份工作？\n能否收到书面录用？',deadline:'2026-12-31',success:'仅核分项组成，不作预测'};
const study=()=>buildModernStudy(castQimen('2026-01-02T06:00'),form);
const position=s=>s.patterns.palaces.find(p=>p.number===s.roles.find(r=>r.id==='self').palace);

test('实际盘丙在离九帝旺但子月季态死：主次明列，不能只挑一个好状态补足旺相',()=>{
 const s=study(),c=s.reading.compounds[0];assert.equal(s.roles[0].realStem,'丙');assert.equal(s.roles[0].palace,9);
 assert.deepEqual(c.stateBasis.real.branchStates,[{branch:'午',state:'帝旺'}]);assert.equal(c.stateBasis.real.monthState,'死');assert.equal(c.stateBasis.real.monthLife,'胎');assert.match(c.stateBasis.priority,/主要.*落宫十二状态，兼看月令/);
 assert.equal(c.parts.find(p=>p.id==='vigor').met,null);assert.equal(c.met,null);assert(c.parts.filter(p=>p.id!=='vigor').every(p=>p.met===true));assert.equal(s.prediction,false);
});

test('本宫休门迫仍与升殿、三诈等组成并列，格名共用依据不累加为录用结论',()=>{
 const c=study().reading.compounds[0];assert(c.cautions.includes('休门克宫，为门迫'));assert.equal(c.parts.find(p=>p.id==='door').met,true);assert.match(c.parts.find(p=>p.id==='door').facts.join('；'),/不能覆盖/);
 const merged=c.matches.filter(g=>g.names.includes('重诈'));assert.equal(merged.length,1);assert(merged[0].names.includes('三奇之灵'));assert.match(c.boundary,/不能当作独立票数/);
});

test('主本四吉神手录范围与值符另列：不是四吉神之一，也不把其他神转为人物判断',()=>{
 const s=study(),p=position(s),chart=castQimen('2026-01-02T06:00');
 for(const spirit of ['太阴','六合','九地','九天','值符','腾蛇','白虎','玄武']){
  p.spirit=spirit;const c=assessJobCompound(chart,s),part=c.parts.find(p=>p.id==='spirit');assert.equal(part.met,['太阴','六合','九地','九天','值符'].includes(spirit),spirit);
  if(spirit==='值符')assert.match(part.facts.join('；'),/不将其改列为四吉神之一/);assert(c.sourceRefs.every(ref=>MODERN_STUDY.sections.some(s=>s.id===ref.sectionId)));
 }
});

test('日干单条支持路径未齐不判全部求职失败；本人克工作宫的另一关系仍保留',()=>{
 const r=makeQimenReport(castQimen('2026-01-01T08:00'),form),c=r.modernStudy.reading.compounds[0];
 assert.equal(c.met,false);assert.equal(c.alternative.status,'未启用');assert.match(c.alternative.reason,/不能推出年命路径也不成立/);assert.match(c.boundary,/组成未齐不等于求职失败/);
 assert(r.modernStudy.reading.items.some(x=>x.id==='JOB-RELATION'&&x.title==='本人宫克开门宫'));assert(r.questions.every(q=>q.status==='未形成可验证预测'));
});

test('待验、其他寄干和有忌项的格局不补齐主体；真实甲状态与定位仪仍分开',()=>{
 const s=study(),p=position(s);p.groups=p.groups.map(g=>({...g,pending:true}));p.pairs=[];let c=assessJobCompound(castQimen('2026-01-02T06:00'),s);assert.equal(c.parts.find(p=>p.id==='pattern').met,null);assert(c.blocked.length);
 const excepted=study();position(excepted).groups.forEach(g=>g.exceptions=['本条忌项']);position(excepted).pairs=[];assert.equal(assessJobCompound(castQimen('2026-01-02T06:00'),excepted).parts.find(p=>p.id==='pattern').met,null);
 const r=makeQimenReport(castQimen('1996-06-06T10:00'),form),jia=r.modernStudy.reading.compounds[0];assert.equal(jia.parts.find(p=>p.id==='identity').met,null);assert.equal(jia.stateBasis.adoptedIdentity,null);assert.equal(jia.stateBasis.real.stem,'甲');assert.equal(jia.stateBasis.real.monthLife,'死');assert.equal(jia.stateBasis.position.stem,'己');assert.equal(jia.stateBasis.position.monthLife,'临官');
 const foreign=study();position(foreign).groups=[{id:'other',ruleIds:['DUN-REN'],names:['人遁'],facts:['heaven:hosted:丁'],factText:['寄干丁'],sourceRefs:[],pending:false,exceptions:[]}];position(foreign).pairs=[];assert.equal(assessJobCompound(castQimen('2026-01-02T06:00'),foreign).parts.find(p=>p.id==='pattern').met,null);
});

test('1080个日期盘的日干路径按明确采用门槛核旺相，不改原盘或产生未验证录用结论',()=>{
 for(const f of external.fixtures){
  const c=castQimen(f.input),before=JSON.stringify(c),s=buildModernStudy(c,form),compound=s.reading.compounds.find(x=>x.id==='JOB-DAY-SUPPORT');
  assert.equal(JSON.stringify(c),before);assert(compound);assert.equal(s.prediction,false);
  assert.equal(compound.parts.find(p=>p.id==='vigor').met,compound.stateBasis.vigor.met);
  assert.equal(compound.met,compound.parts.some(p=>p.met===false)?false:compound.parts.every(p=>p.met===true)?true:null);
 }
});

test('逐题选择：求职结果题含日干路径，纯时间与未核书面环节不以支持组合代答',()=>{
 const r=makeQimenReport(castQimen('2026-01-02T06:00'),form);assert.equal(r.questions[0].reasoning.compounds.length,1);assert.equal(r.questions[1].reasoning.compounds.length,0);assert.equal(r.questions[2].reasoning.compounds.length,0);
 const stored=r.questions[0].reasoning.compounds[0];r.modernStudy.reading.compounds[0].parts[0].facts[0]='changed';assert.notEqual(stored.parts[0].facts[0],'changed');
 const md=qimenMarkdown(r),qSection=md.split('## 起局过程')[0];assert.match(qSection,/日干路径：本人条件与工作宫相生/);assert.match(qSection,/SQ-STATE-PRIORITY 正文146页 \/ PDF164页/);assert.match(md,/同宫需要一并核对：[\s\S]*休门克宫/);
});

test('旧报告不补新日干路径；封存检查发现路径改写，结果遮蔽包不泄露本次组成',async()=>{
 const r=makeQimenReport(castQimen('2026-01-02T06:00'),form),old=structuredClone(r);old.reportVersion='GY-QM-REPORT-0.2.10';old.modernStudy.reading.compounds=[];old.modernStudy.reading.checks=[];for(const q of old.questions)q.reasoning.compounds=[];
 assert.doesNotMatch(qimenMarkdown(old),/日干路径：本人条件与工作宫相生/);
 const record=await sealQimenRecord({id:'job-day-route',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/JOB-DAY-SUPPORT|真实干丙落宫午：帝旺/);
 record.report.questions[0].reasoning.compounds[0].parts.find(p=>p.id==='vigor').met=true;assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
