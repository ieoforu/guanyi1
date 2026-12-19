// Published, outcome-known example: model coverage only, never a blind test.
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {analyzeJobContext} from '../src/qimenJobContext.js';
import {auditSourceJobTiming} from './research/qimen-source-job-timing.mjs';
const chart=castQimen('1996-02-09T18:00');
const source={id:'SQ-2011-JOB-EXAMPLE-1',printedPages:[191,192],pdfPages:[209,210],
 timePrecision:'原文18点多；18:00仅作同一酉时的程序代表，不冒充原问精确分钟',
 outcomeKnown:true,independentlyVerified:false,
 pillars:['丙子','庚寅','丙子','丁酉'],dun:'阳',ju:2,
 selfPalace:1,workPalace:4,selfDoor:'景',authorDirection:'毕业分配虽有难度，整体偏顺利',
 timingComparison:'原文提出辰日或巳日，所记签约为午日巳时；日与时不能互换后计为日期命中。'};
assert.deepEqual([chart.yearGz,chart.monthGz,chart.dayGz,chart.hourGz],source.pillars);
assert.equal(chart.dun,source.dun);assert.equal(chart.ju,source.ju);
const report=makeQimenReport(chart,{category:'求职',methodCase:'civil-job-self',purpose:'研习记录',
 asker:'原书模型覆盖审计',questions:'能否取得这份工作？',success:'取得所问文职工作',deadline:'1996-12-31'});
const study=report.modernStudy,compound=study.reading.compounds.find(c=>c.roleId==='self');
assert.equal(study.roles.find(r=>r.id==='self').palace,source.selfPalace);
assert.equal(study.roles.find(r=>r.id==='work').palace,source.workPalace);
assert.equal(chart.cells[1].door,source.selfDoor);
const relation=study.relations.find(r=>r.from==='work'&&r.to==='self');
assert.equal(relation.kind,'generated-by');
const result={schema:'GY-QM-SOURCE-MODEL-AUDIT-1',reportVersion:report.reportVersion,source,
 scope:'只比较已发表实例的盘面关键字段和现有求职模型覆盖；改写后的总体问题不等于原例的多个问题，不计算命中率。',
 checkedChartFields:'四柱、阴阳局数、本人及工作宫位、本人门名；未在此脚本宣称全盘逐格校对',
 current:{relation,parts:compound.parts.map(p=>({id:p.id,met:p.met})),gates:report.questions[0].ruleAssessment.gates,issued:report.questions[0].ruleAssessment.issued},
 findings:[
  '原例并不满足当前六项顺利路径，说明该路径不是原书全部求职解法。',
  '原例另外采用年干作为学校及领导；年干与日干同为丙，但角色含义不同，不能只凭同干把两者解释混合。',
  '原例有坐位取宫、九星八神、值使门季态及制约作用的取舍，现有总体求职模型尚未完整覆盖。',
  '原例仍将工作宫旬空用于应期讨论，不能据此把旬空统一解释为求职失败，也不能未经验证取消所有旬空门槛。'],
 next:'建立分角色、分问题的解释路径和条件取舍规范，再以未参与规则编写的实例作留出核验；不为迎合本例结果新增日期特例。',
 actualOutcome:null,accuracy:null};
result.roleContext=analyzeJobContext(chart);
result.sourceTiming=auditSourceJobTiming();
process.stdout.write(JSON.stringify(result,null,2)+'\n');
