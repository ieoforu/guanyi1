import test from 'node:test';
import assert from 'node:assert/strict';
import {buildJobIntegration} from '../src/qimenJobIntegration.js';
import {buildPlainQimenAnswer} from '../src/qimenPlainAnswer.js';
test('白话限制提醒遵循已保存的综合结论，旧报告仍保留原有提醒',()=>{
 const args={question:'能否取得这份工作？',aspects:['事项结果'],study:{methodCase:'civil-job-self',relations:[]},reasoning:{compounds:[],synthesis:{paths:[{roleId:'self',routes:[],cautions:['已注明例外']}],integration:{hasConstraints:false}}},deadline:'2027-12-31'};
 const warns=()=>buildPlainQimenAnswer(args).observations.some(o=>o.evidenceIds.includes('JOB-COMPOUND-CAUTIONS'));
 assert.equal(warns(),false);
 args.reasoning.synthesis.integration.hasConstraints=true;assert.equal(warns(),true);
 delete args.reasoning.synthesis.integration.hasConstraints;assert.equal(warns(),true);
});
test('悖格例外不单独阻断完整支持；其他格局、门迫和无例外仍保留',()=>{
 const g={pairId:'p',names:['悖格'],heaven:{stem:'丙'},facts:['天盘丙加地盘戊'],exceptions:['生门属于三吉门，不可一概论凶'],sourceRefs:[]};
 const study={roles:[{id:'self',palace:1,positionStem:'丙'}],adverse:{palaces:[{number:1,name:'坎一',groups:[g]}],global:[]}};
 const c={id:'JOB-DAY-SUPPORT',roleId:'self',met:true,cautions:['悖格：天盘丙加地盘戊；原书例外：生门属于三吉门，不可一概论凶']};
 let i=buildJobIntegration(study,[c]);assert.equal(i.hasConstraints,false);assert.equal(i.conditions.length,1);assert.equal(i.qualifiedCautions.length,1);assert.equal(i.status,'support-path-complete');assert.equal(i.outcome,null);
 c.cautions.push('生门克宫，为门迫');i=buildJobIntegration(study,[c]);assert.equal(i.hasConstraints,true);assert.deepEqual(i.locationCautions[0].facts,['生门克宫，为门迫']);
 c.cautions=[];g.names.push('飞干格');i=buildJobIntegration(study,[c]);assert.equal(i.hasConstraints,true);
 g.names=['悖格'];g.exceptions=[];assert.equal(buildJobIntegration(study,[c]).hasConstraints,true);
});
