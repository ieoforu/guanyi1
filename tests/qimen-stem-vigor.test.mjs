import test from 'node:test';
import assert from 'node:assert/strict';
import {assessStemVigor,classifyStemLife} from '../src/qimenStemVigor.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'状态采用核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',deadline:'2026-12-31',success:'只核组成，不作预测',questions:'能否取得这份工作？'};
const part=s=>s.reading.compounds[0].parts.find(p=>p.id==='vigor');
test('KW49页十二状态分为五强五弱二中平，沐浴不因描述脆弱就被移出旺相组',()=>{
 for(const state of ['长生','沐浴','冠带','临官','帝旺'])assert.equal(classifyStemLife(state),'strong');
 for(const state of ['衰','病','死','墓','绝'])assert.equal(classifyStemLife(state),'weak');
 for(const state of ['胎','养'])assert.equal(classifyStemLife(state),'neutral');
 assert.throws(()=>classifyStemLife('旺'),/无此状态/);
});
test('同宫跨组、甲仪身份及寄干不越过门槛；月令旺不解除墓项或把墓改库',()=>{
 const run=(states,monthState='旺',extra={})=>assessStemVigor({real:{stem:'乙',monthState,branchStates:states.map((state,i)=>({branch:['丑','寅'][i],state}))},...extra});
 assert.equal(run(['帝旺','衰']).met,null);assert.equal(run(['胎','养']).met,null);
 assert.equal(run(['冠带','临官']).met,true);assert.equal(run(['墓','绝'],'囚').met,false);assert.equal(run(['墓','绝'],'旺').met,null);
 const input={real:{stem:'甲',monthState:'旺',branchStates:[{branch:'卯',state:'帝旺'}]},position:{stem:'己'}};
 assert.equal(assessStemVigor(input).met,null);assert.equal(run(['帝旺'],'旺',{hosted:true}).met,null);
 const original=structuredClone(input);assessStemVigor(input);assert.deepEqual(input,original);
});
test('真实盘强、弱、冲突三个分支：月支十二状态不冒充普通月令季态',()=>{
 const strong=buildModernStudy(castQimen('2026-01-15T16:00'),form).reading.compounds[0];assert.equal(strong.stateBasis.real.stem,'己');assert.equal(strong.stateBasis.real.monthLife,'墓');assert.equal(strong.stateBasis.real.monthState,'旺');assert.equal(strong.parts.find(p=>p.id==='vigor').met,true);assert.equal(strong.met,true);
 const weak=buildModernStudy(castQimen('2026-01-02T04:00'),form);assert.equal(part(weak).met,false);assert.equal(weak.reading.synthesis.paths[0].routes[2].parts[0].met,null);
 const conflict=buildModernStudy(castQimen('2026-01-02T06:00'),form);assert.equal(conflict.reading.compounds[0].stateBasis.real.branchStates[0].state,'帝旺');assert.equal(part(conflict).met,null);
});
test('1080日期盘覆盖三种采用状态，条件齐不产生已验证录用结论或自动不利推断',()=>{
 const counts={true:0,false:0,null:0};let complete=0;
 for(const f of external.fixtures){const chart=castQimen(f.input),before=JSON.stringify(chart),s=buildModernStudy(chart,form),c=s.reading.compounds[0],v=c.stateBasis.vigor;
  counts[String(v.met)]++;if(c.met===true)complete++;
  if(v.met!==null){assert(!c.stateBasis.position);assert.equal(v.palaceGroup,v.monthGroup);assert(v.branchGroups.every(b=>b.group===v.palaceGroup));}
  assert.equal(s.prediction,false);assert.equal(s.reading.synthesis.outcome,null);assert.notEqual(s.reading.synthesis.paths[0].routes[2].parts[0].met,true);assert.equal(JSON.stringify(chart),before);
 }
 assert(Object.values(counts).every(n=>n>0));assert(complete>0);
});
test('白话状态线索与专业采用及来源绑定，封存发现改写，遮蔽与旧档不补组别',async()=>{
 const r=makeQimenReport(castQimen('2026-01-15T16:00'),form);assert(r.questions[0].plainAnswer.observations.some(o=>o.evidenceIds.includes('JOB-STEM-VIGOR')));assert.equal(r.questions[0].plainAnswer.outcome,null);
 assert.match(qimenMarkdown(r),/KW-LIFE-GROUPS 正文48、49页 \/ PDF82、83页/);assert.match(qimenMarkdown(r),/本项目明确登记的形式化规则/);
 const record=await sealQimenRecord({id:'vigor',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}});
 const packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-STEM-VIGOR-|"branchGroups"|GY-STEM-CONCORDANCE|JOB-STEM-VIGOR/);
 record.report.modernStudy.reading.compounds[0].stateBasis.vigor.met=false;assert.equal((await verifyQimenRecord(record)).status,'invalid');
});

test('主要依据与辅助依据相反时分别保留，不把项目同向门槛说成原书必要条件',()=>{
 for(const [state,monthState,primary,auxiliary] of [['帝旺','囚','support','constraint'],['墓','旺','constraint','support']]){
  const v=assessStemVigor({real:{stem:'乙',branchStates:[{branch:'寅',state}],monthState}});
  assert.equal(v.primary.status,primary);assert.equal(v.auxiliary.status,auxiliary);
  assert.equal(v.synthesis.relationship,'opposed');assert.equal(v.synthesis.origin,'project-formalization');
  assert.equal(v.met,null);assert.equal(v.synthesis.met,null);assert.match(v.synthesis.boundary,/不是原文必要条件/);
 }
 const mixed=assessStemVigor({real:{stem:'乙',branchStates:[{branch:'丑',state:'衰'},{branch:'寅',state:'帝旺'}],monthState:'旺'}});
 assert.equal(mixed.primary.status,'mixed');assert.equal(mixed.synthesis.relationship,'not-comparable');
});

test('逐题白话解释主辅冲突，具体环节和纯时间问题不借用这一答案',()=>{
 const r=makeQimenReport(castQimen('2026-01-02T06:00'),{...form,questions:'能否取得这份工作？\n何时取得这份工作？\n能否收到书面录用？'});
 const q=r.questions[0],v=q.reasoning.compounds[0].stateBasis.vigor;
 assert.equal(v.primary.status,'support');assert.equal(v.auxiliary.status,'constraint');
 const o=q.plainAnswer.observations.find(o=>o.evidenceIds.includes('JOB-STEM-VIGOR'));
 assert.match(o.title,/主要状态线索偏支持/);assert.match(o.text,/原文没有要求两项必须一致/);
 assert.equal(q.ruleAssessment.issued,false);assert.equal(q.plainAnswer.outcome,null);
 assert(r.questions.slice(1).every(q=>!q.plainAnswer.observations.some(o=>o.evidenceIds.includes('JOB-STEM-VIGOR'))));
 assert.match(qimenMarkdown(r),/不是原文必要条件/);
});
