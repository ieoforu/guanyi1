// KW-2004 printed pp.250–252: source-scope audit, not a debt rule extension.
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
const date='1998-08-04T20:54',chart=castQimen(date);
assert.deepEqual([chart.yearGz,chart.monthGz,chart.dayGz,chart.hourGz],['戊寅','己未','癸未','壬戌']);
assert.equal(chart.dun,'阴');assert.equal(chart.ju,7);
assert.equal(chart.chief.star,'天芮');assert.equal(chart.chief.starTarget,3);
assert.equal(chart.chief.door,'死');assert.equal(chart.chief.doorTarget,3);
assert.equal(chart.cells[3].heaven,'癸');assert.equal(chart.cells[4].heaven,'戊');
assert.equal(chart.cells[1].star,'天辅');assert.equal(chart.cells[1].starSource,4);
assert.equal(chart.cells[1].heaven,'辛');assert.equal(chart.cells[1].earth,'丁');
const form={asker:'原例范围审计',category:'回款',methodCase:'debt-collection',purpose:'研习记录',deadline:'1998-12-31',success:'全部借款实际收回',questions:'这笔贷款审批能否通过？'};
const q=makeQimenReport(chart,form).questions[0];
assert.equal(q.ruleAssessment.issued,false);
assert(q.ruleAssessment.gates.some(g=>g.id==='EVENT-SCOPE'));
const result={schema:'GY-QM-FUNDING-SOURCE-SCOPE-1',source:{id:'KW2004-FUNDING-04',sourceId:'KW-2004',printedPages:[250,251,252],pdfPages:[284,285,286],date,outcomeKnown:true,independentlyVerified:false},
 checked:'四柱、阴阳局数、值符值使身份及落宫、日干和戊的位置、北方天盘星来源与辛加丁；未宣称全盘逐格复核。',
 sourceUses:[
  {event:'申请资助',roles:'日干申请人；年干戊兼资金及国家观察点',adoptedForDebt:false},
  {event:'申请贷款',roles:'值符银行；值使门贷款申请人',adoptedForDebt:false},
  {event:'向实际北方机构申请贷款',roles:'北方天盘星申请方；同宫地盘本位星资方',actualDirectionRequired:true,adoptedForDebt:false}
 ],
 evidenceStages:[{date:'1998-12-01',event:'国家批准科技基金',amount:30000000,stage:'批准',cashReceived:null},{date:'1999-01',event:'省级批准配套债券贷款',amount:20000000,stage:'批准',cashReceived:null}],
 cautions:[
  '贷款申请人与已欠债者是不同事件中的角色；不能将值使门替换追讨规则的伤门或天乙。',
  '原书的批准结果未提供实际资金到账日期，不能将批准日登记为到账日。',
  '原述预测并列拨款或贷款及金额，记载结果包含两种资金来源和不同日期；不能事后任选一项作为同一个事前目标。',
  '第251页明确北方坎宫空，第252页又并列日干、值使落震三与旬空子丑后讨论填实。当前盘震三含卯，并不与子丑重叠；语句的应期对象不够明确，不能将震宫标成空或据此确定月份。',
  '资金宫有门迫，原例仍列支持；这只提示需研究具体目标及合参，未说明可取消一般门迫条件。'
 ],
 current:{loanApplicationHeld:true,gateIds:q.ruleAssessment.gates.map(g=>g.id),northVoidBranches:chart.cells[1].voidBranches,eastVoidBranches:chart.cells[3].voidBranches},
 conclusion:'本例补充事项与证据阶段边界，未提供新的已形成借贷债务追讨主判式；不扩充预测输出。',accuracy:null,validatedHit:null};
process.stdout.write(JSON.stringify(result,null,2)+'\n');
