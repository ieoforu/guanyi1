// No feedback, book-case outcome, or retrospective success selection is read.
import assert from 'node:assert/strict';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {jobAdverseHypothesisProtocol,compareJobAdverseHypotheses} from './research/qimen-job-adverse-hypotheses.mjs';
const counts=()=>({true:0,false:0,null:0});
const result={schema:'GY-QM-JOB-ADVERSE-HYPOTHESIS-AUDIT-1',protocol:jobAdverseHypothesisProtocol(),plates:0,eligible:0,
 excludedReasons:{},candidates:Object.fromEntries(['H1-CONCORDANT','H2-PRIMARY'].map(id=>[id,{ownProxy:counts(),proxyAndConflict:counts()}])),
 comparison:{ownProxy:{},proxyAndConflict:{}},examples:{},productionOwnPremise:counts(),accuracy:null,actualOutcome:null};
const inc=(bag,key)=>bag[key]=(bag[key]||0)+1;
for(const row of fixtures.fixtures){
 const chart=castQimen(row.input),chartBefore=JSON.stringify(chart);
 const study=buildModernStudy(chart,{category:'求职',methodCase:'civil-job-self'}),before=JSON.stringify(study);
 const evaluated=compareJobAdverseHypotheses(study),[h1,h2]=evaluated.candidates;
 result.plates++;if(evaluated.eligible)result.eligible++;
 for(const reason of evaluated.reasons)inc(result.excludedReasons,reason);
 inc(result.productionOwnPremise,String(evaluated.facts.productionOwnPremise));
 assert.equal(evaluated.facts.productionOwnPremise,null);
 for(const c of evaluated.candidates)for(const field of ['ownProxy','proxyAndConflict'])inc(result.candidates[c.id][field],String(c[field]));
 for(const field of ['ownProxy','proxyAndConflict']){
  const key=String(h1[field])+'/'+String(h2[field]);inc(result.comparison[field],key);
  if(evaluated.eligible&&h1[field]!==h2[field])result.examples[field+':'+key]??={date:row.input,...evaluated};
 }
 if(evaluated.eligible&&h1.proxyAndConflict===true)result.examples.bothProxiesWithConflict??={date:row.input,...evaluated};
 if(evaluated.eligible&&evaluated.facts.conflict===true&&h2.ownProxy===false)result.examples.conflictWithoutOwnProxy??={date:row.input,...evaluated};
 // This subset relation is logic of the registered proxies, not source proof.
 if(h1.ownProxy===true)assert.equal(h2.ownProxy,true);
 assert.equal(JSON.stringify(study),before);assert.equal(JSON.stringify(chart),chartBefore);
}
assert.equal(result.plates,1080);
for(const stats of Object.values(result.candidates))for(const count of Object.values(stats))assert.equal(Object.values(count).reduce((a,b)=>a+b,0),1080);
assert.equal(result.productionOwnPremise.null,1080);
result.scope='固定1080日期盘、无年命本人文职模型；不代表1080个现实求职事件。排除理由可重叠。候选对照只定位解释选择的敏感位置，不衡量实际准确率。';
result.decision='两候选均未采用。不得因候选覆盖更多、彼此一致或同现工作宫冲克而生成失败预测；先核实概念映射及遗漏条件，再决定研究方案。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
