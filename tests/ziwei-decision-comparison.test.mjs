import test from 'node:test';
import assert from 'node:assert/strict';
import {createZiweiDecisionDraft,createZiweiDecisionOption,reviewZiweiDecisionComparison} from '../src/ziweiDecisionComparison.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';

test('new comparisons contain no personal values, and blank conditions do not become met',()=>{
 const a=createZiweiDecisionDraft(),b=createZiweiDecisionDraft();
 a.options[0].name='现岗位';
 assert.equal(b.options[0].name,'');
 const r=reviewZiweiDecisionComparison(a);
 assert.equal(r.status,'ready');
 assert.deepEqual(r.constraints,[]);
 assert.equal(r.options[0].status,'conditions-missing');
 assert.equal(r.options[0].provenance,'用户填写，未独立核实');
 assert.equal(r.options[0].missingFields.length,4);
 assert.ok(!('score' in r)&&!('ranking' in r)&&!('recommended' in r));
});

test('necessary conditions are not compensated by benefits, chart wording or other met conditions',()=>{
 const d=createZiweiDecisionDraft();d.constraints=[{id:'place',text:' 无需搬迁 '},{id:'start',text:'能够按约定时间开始'}];
 d.options[0]={...d.options[0],name:'A公司',benefits:'收入更高；命盘被解释为有利',assessments:{place:{status:'unmet',basis:'对方要求异地常驻'},start:{status:'met',basis:'书面确认日期'}}};
 d.options[1]={...d.options[1],name:'B公司',assessments:{place:{status:'met',basis:'合同写明当地'},start:{status:'met',basis:'书面确认日期'}}};
 const before=JSON.stringify(d),r=reviewZiweiDecisionComparison(d);
 assert.equal(r.options[0].status,'condition-unmet');
 assert.equal(r.options[1].status,'conditions-reported-met');
 assert.equal(r.options[0].checks[0].text,'无需搬迁');
 assert.equal(JSON.stringify(d),before);
 assert.equal(r.options[1].missingFields.length,4);
 assert.ok(!('winner' in r));
});

test('a met declaration without basis remains unconfirmed, and unknown values do not verify information',()=>{
 const d=createZiweiDecisionDraft();d.constraints[0].text='待遇写入正式文件';
 d.options[0].assessments['condition-1']={status:'met',basis:'  '};
 d.options[1].assessments['condition-1']={status:'approved',basis:'这是我的希望'};
 let r=reviewZiweiDecisionComparison(d);
 assert.equal(r.options[0].status,'conditions-unconfirmed');assert.equal(r.options[0].checks[0].status,'basis-missing');
 assert.equal(r.options[1].checks[0].status,'unknown');
 d.options[0].assessments['condition-1'].basis='人事邮件中已列出';
 r=reviewZiweiDecisionComparison(d);assert.equal(r.options[0].status,'conditions-reported-met');
 // A user statement stays a user statement, regardless of its phrasing.
 assert.equal(r.options[0].provenance,'用户填写，未独立核实');
});

test('removed or blank conditions cannot leave stale approvals in the current result',()=>{
 const d=createZiweiDecisionDraft();d.constraints[0].text='无需搬迁';
 d.options[0].assessments['condition-1']={status:'unmet',basis:'必须异地'};
 assert.equal(reviewZiweiDecisionComparison(d).options[0].status,'condition-unmet');
 d.constraints[0].text='';
 assert.equal(reviewZiweiDecisionComparison(d).options[0].status,'conditions-missing');
 d.constraints=[{id:'new',text:'新条件'}];
 assert.equal(reviewZiweiDecisionComparison(d).options[0].checks[0].status,'unknown');
});

test('invalid identities and unsupported sizes are held, while option order never becomes a ranking',()=>{
 const d=createZiweiDecisionDraft();d.options.push(createZiweiDecisionOption('option-3'));
 d.options[0].name='A';d.options[1].name='A';d.options[2].name='C';
 const r=reviewZiweiDecisionComparison(d);assert.deepEqual(r.duplicateNames,['A']);
 d.options.reverse();assert.deepEqual(reviewZiweiDecisionComparison(d).options.map(x=>x.id),r.options.map(x=>x.id).reverse());
 d.options[1].id=d.options[0].id;assert.equal(reviewZiweiDecisionComparison(d).status,'held');
 assert.equal(reviewZiweiDecisionComparison({options:[],constraints:[]}).status,'held');
 assert.equal(reviewZiweiDecisionComparison({options:createZiweiDecisionDraft().options,constraints:Array.from({length:7},(_,i)=>({id:String(i),text:'条件'}))}).status,'held');
});

test('structured reality details resolve the missing-context prompt without resolving event, timing or motives',()=>{
 const p={question:'要不要选择A公司，还是继续现岗位？',task:'decision',referenceDate:'2026-11-30'};
 assert.ok(interpretZiweiQuestion(p).missing.includes('需要补充现实选项、成本和约束。'));
 const r=interpretZiweiQuestion({...p,structuredDecisionContext:true});
 assert.ok(!r.missing.includes('需要补充现实选项、成本和约束。'));
 assert.match(r.answer,/现实条件与传统盘面分别查看/);
 const event=interpretZiweiQuestion({...p,task:'event',question:'明年能否晋升？',structuredDecisionContext:true});
 assert.equal(event.needsEventDefinition,true);assert.ok(event.missing.length>0);
 const mind=interpretZiweiQuestion({...p,question:'要不要换工作，主管是不是故意针对我？',structuredDecisionContext:true});
 assert.equal(mind.isMind,true);assert.match(mind.answer,/不能确定/);
 const review=interpretZiweiQuestion({...p,task:'review',structuredDecisionContext:true});
 assert.equal(review.taskLabel,'排盘复查');
});
