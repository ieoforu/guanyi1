// Repeatable rule-coverage audit. No real events or prediction accuracy.
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
import assert from 'node:assert/strict';
const form={asker:'程序条件覆盖审计',purpose:'研习记录',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问的这份文职工作',deadline:'2027-12-31'};
const count=(bag,key)=>bag[key]=(bag[key]||0)+1;
const result={schema:'GY-QM-JOB-COVERAGE-1',reportVersion:null,ruleVersion:null,scope:'本人日干文职总体求职，无年命；固定1080日期盘。仅审计代码条件覆盖，不是实际求职案例、预测准确率或原书规则的独立效果验证。',plates:0,parts:{},integration:{},gates:{},issued:0,vigorPendingReasons:{},patternPendingKinds:{},localFivePartsComplete:0,smoothComplete:0,adverseRoutes:{},ownUnfavourable:{},examples:{}};
result.vigorBasis={primary:{},auxiliary:{},relationship:{},opposedWithIdentityAdopted:{},examples:{}};
for(const row of fixtures.fixtures){
 const chart=castQimen(row.input),before=JSON.stringify(chart),r=makeQimenReport(chart,form),q=r.questions[0],s=q.reasoning.synthesis,p=s.paths.find(p=>p.roleId==='self'),smooth=p.routes.find(r=>r.id==='smooth'),adverse=p.routes.find(r=>r.id==='adverse');
 assert.equal(JSON.stringify(chart),before);assert.equal(q.ruleAssessment.forecast?.actualOutcome??null,null);
 const compound=r.modernStudy.reading.compounds.find(c=>c.roleId==='self');
 const vigor=compound.stateBasis.vigor;
 count(result.vigorBasis.primary,vigor.primary.status);count(result.vigorBasis.auxiliary,vigor.auxiliary.status);count(result.vigorBasis.relationship,vigor.synthesis.relationship);
 if(vigor.synthesis.identityAdopted&&vigor.synthesis.relationship==='opposed'){
  count(result.vigorBasis.opposedWithIdentityAdopted,vigor.primary.status);
  result.vigorBasis.examples[vigor.primary.status]??=row.input;
 }
 if(compound.stateBasis.vigor.met===null)count(result.vigorPendingReasons,compound.stateBasis.vigor.reason);
 if(smooth.parts.find(p=>p.id==='pattern').met===null)count(result.patternPendingKinds,compound.blocked.length?'存在候选但有未核条件或忌项':'没有本版可直接采用的已登记匹配');
 result.plates++;result.reportVersion=r.reportVersion;result.ruleVersion=q.ruleAssessment.version;
 for(const part of smooth.parts){result.parts[part.id]??={label:part.label,true:0,false:0,null:0};count(result.parts[part.id],String(part.met));}
 if(smooth.parts.filter(p=>p.id!=='relation').every(p=>p.met===true)){result.localFivePartsComplete++;result.examples.localFivePartsComplete??=row.input;}
 if(smooth.met===true){result.smoothComplete++;result.examples.smoothComplete??=row.input;}
 count(result.integration,s.integration.status);count(result.adverseRoutes,String(adverse.met));count(result.ownUnfavourable,String(adverse.parts.find(p=>p.id==='own-unfavourable').met));
 for(const gate of q.ruleAssessment.gates)count(result.gates,gate.id);
 if(q.ruleAssessment.issued){result.issued++;result.examples.issued??=row.input;}
}
assert.equal(result.plates,1080);for(const p of Object.values(result.parts))assert.equal(p.true+p.false+p.null,result.plates);
result.boundary='同一盘的多个门槛可以同时未齐，不能把各项计数相加当作独立样本或归因。false表示所列支持项未满足，null表示待核，不是事件失败；自身不利前提未核定时不能补发反向预测。示例日期只是程序定位线索。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
