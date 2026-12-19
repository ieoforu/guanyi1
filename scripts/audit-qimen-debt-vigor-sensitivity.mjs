// Compare literal 旺相/休囚 membership under different saved state tables.
// Alternate rows are research-only, never used to issue a forecast.
import assert from 'node:assert/strict';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
const questions=['这笔借款能否追回？','这笔借款能否全额追回？'];
const form={asker:'旺衰口径敏感性程序核对',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2027-12-31',
 questions:questions.join('\n'),success:'这笔借款至少部分实际收回',questionCriteria:[{index:2,question:questions[1],success:'全部借款实际收回'}]};
const clauses=(state,relation)=>({strong:['旺','相'].includes(state)&&relation==='controlled-by',weak:['休','囚'].includes(state)&&relation==='generated-by'});
const keys=['starPalace','ordinaryStarMonth','palaceMonth'];
const result={schema:'GY-QM-DEBT-VIGOR-SENSITIVITY-1',plates:0,reportVersion:null,alternatives:Object.fromEntries(keys.map(k=>[k,{rawStateDiffers:0,strongClauseDiffers:0,weakClauseDiffers:0,issuedClauseDisappears:[],newClauseWithOnlyPathMissing:[],examples:{}}]))};
for(const f of fixtures.fixtures){
 const chart=castQimen(f.input),before=JSON.stringify(chart),report=makeQimenReport(chart,form),s=report.modernStudy,b=s.reading.debt.vigorBasis;
 const relation=s.relations.find(r=>r.from==='collector'&&r.to==='debtor').kind,current=clauses(b.selected.state,relation);
 assert.equal(s.reading.items.some(i=>i.id==='DEBT-STRONG-CONTROL'),current.strong);
 assert.equal(s.reading.items.some(i=>i.id==='DEBT-WEAK-GENERATE'),current.weak);
 result.plates++;result.reportVersion=report.reportVersion;
 for(const key of keys){
  const stats=result.alternatives[key],state=b.alternatives[key],alternative=clauses(state,relation);
  if(state!==b.selected.state)stats.rawStateDiffers++;
  for(const clause of ['strong','weak'])if(current[clause]!==alternative[clause]){
   stats[clause+'ClauseDiffers']++;
   stats.examples[clause]??={date:f.input,star:b.star,palace:b.palace,selected:b.selected.state,alternative:state,relation,currentMatched:current[clause],alternativeMatched:alternative[clause]};
  }
  for(const [i,clause,id] of [[0,'strong','DEBT-STRONG-CONTROL'],[1,'weak','DEBT-WEAK-GENERATE']]){
   const a=report.questions[i].ruleAssessment;
   if(a.issued&&a.forecast.ruleClauses.some(c=>c.id===id)&&!alternative[clause])stats.issuedClauseDisappears.push({date:f.input,target:a.forecast.target,clause:id});
   if(!current[clause]&&alternative[clause]&&a.gates.length===1&&a.gates[0].id==='DEBT-PATH-INCOMPLETE')stats.newClauseWithOnlyPathMissing.push({date:f.input,questionIndex:i+1,clause:id});
  }
 }
 assert.equal(JSON.stringify(chart),before);
}
assert.equal(result.plates,1080);
result.boundary='只比较同一盘面和角色关系下旺相/休囚的字面归组。其他表不是可直接替换的完整预测模型；“新增条件”或“原依据消失”不等于现实结论改变，更不表示应择取有利口径。未改动盘面、报告、封存记录或运行中的采用表，不计算准确率。';
result.accuracy=null;process.stdout.write(JSON.stringify(result,null,2)+'\n');
