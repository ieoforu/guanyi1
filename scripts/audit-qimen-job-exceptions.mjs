import {castQimen,makeQimenReport} from '../src/qimen.js';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
const result={schema:'GY-QM-JOB-EXCEPTION-AUDIT-1',plates:0,qualifiedOnly:[],mixed:[],boundary:'统计单位为日期盘内的共用事实组，不是独立事件、吉凶票数或准确率。例外仅修饰本条规则，不自动取消同组其他制约。'};
for(const row of fixtures.fixtures){
 const report=makeQimenReport(castQimen(row.input),{category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问文职工作',purpose:'研习记录',deadline:'2027-12-31'});
 result.plates++;
 const integration=report.modernStudy.reading.synthesis.integration;
 for(const group of integration.conditions){
  if(!group.rules.some(r=>r.status==='exception-qualified'))continue;
  const key=group.rules.every(r=>r.status==='exception-qualified')?'qualifiedOnly':'mixed';
  result[key].push({date:row.input,group,otherLocationCautions:integration.locationCautions,
   forecastIssued:report.questions[0].ruleAssessment.issued});
 }
}
result.counts={qualifiedOnly:result.qualifiedOnly.length,mixed:result.mixed.length};
result.next='核对综合器是否把仅有明确例外的规则仍当作普通制约；逐项区分同组其他格局、位置忌项及全局条件，不能整组删除后直接放行预测。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
