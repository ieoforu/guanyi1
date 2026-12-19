// Published example with a known outcome: coverage research, not validation.
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
const chart=castQimen('1995-09-12T07:30');
const source={id:'SQ2011-DEBT-13',sourceId:'SQ-2011',printedPages:[225,226],pdfPages:[243,244],
 outcomeKnown:true,independentlyVerified:false,
 pillars:['乙亥','乙酉','丙午','壬辰'],dun:'阴',ju:6,
 roles:{creditor:2,debtor:6,collector:9},debtorStar:'天芮',
 travelDirection:{palace:8,door:'开',heaven:'戊',earth:'丙'},
 authorReasons:['伤门宫生值符宫','伤门宫克天乙宫','三方均在阴遁内盘，作者据此判断当日有收获','实际出行东北方，作者另取艮宫开门及戊加丙'],
 recordedOutcome:{repaidAmount:10500,time:'同日12:50',totalDebt:null,fullRecovery:null},
 debtOrigin:'本段记载欠物资贸易中心款，未明确债务来自借贷还是交易；不能凭单位名称确定债务性质。'};
assert.deepEqual([chart.yearGz,chart.monthGz,chart.dayGz,chart.hourGz],source.pillars);
assert.equal(chart.dun,source.dun);assert.equal(chart.ju,source.ju);
// A synthetic question makes current model coverage inspectable. It does not
// establish that the original debt was a loan or rewrite the source question.
const report=makeQimenReport(chart,{category:'回款',methodCase:'debt-collection',purpose:'研习记录',
 asker:'原例覆盖研究',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回',deadline:'1995-09-30'});
const study=report.modernStudy;
for(const [id,palace] of Object.entries(source.roles))assert.equal(study.roles.find(r=>r.id===id).palace,palace);
assert.equal(study.roles.find(r=>r.id==='debtor').symbol,source.debtorStar);
for(const key of ['door','heaven','earth'])assert.equal(chart.cells[8][key],source.travelDirection[key]);
assert(study.reading.items.some(i=>i.id==='DEBT-RECOVER'));
assert(study.timing.positions.every(p=>p.region==='内盘'));
const locations=study.roles.map(r=>{
 const p=study.patterns.palaces.find(p=>p.number===r.palace);
 return {roleId:r.id,palace:r.palace,pressure:p.pressure,
  stemConditions:p.stemConditions.filter(h=>h.instrumentPunishment||h.modernQiTomb||h.qiPalaceControl||h.qiEarthControls.length),
  void:study.timing.roleVoid.groups.find(g=>g.palace===r.palace)};
});
const result={schema:'GY-QM-SOURCE-DEBT-COVERAGE-1',reportVersion:report.reportVersion,source,
 checked:'四柱、阴阳局数、三方宫位、天乙星身份、东北方向的门及主干组合、三方内盘；不是全盘逐格复核。',
 current:{issued:report.questions[0].ruleAssessment.issued,gates:report.questions[0].ruleAssessment.gates,
  recovery:study.reading.debt.recovery,adverse:study.reading.debt.adverseScope,locations,
  timing:{computedDate:study.timing.computedDate,unit:study.timing.unit,selectedMethod:study.timing.selectedMethod}},
 sourceTensions:[
  {id:'DEBT13-TIME-GRID',printedPages:[129,225,226],fact:'债权方坤宫主干庚加壬，壬为时干，符合已登记时格。',general:'通论将时格列作不利，并列出捕盗寻人的用途例外。',example:'本例仍判断追讨有收获，未明确说明时格为何不否决该目标。',adoptedOverride:false},
  {id:'DEBT13-PRESSURE',printedPages:[130,225,226],fact:'债权方坤宫杜门木克宫土，构成门迫。',general:'通论按门克宫登记门迫，并区别吉门、凶门。',example:'原例未说明债权方宫的门迫与伤门三方追讨关系怎样合参。',adoptedOverride:false},
  {id:'DEBT13-PUNISHMENT',printedPages:[129,197,225,226,247],fact:'讨债方离宫天盘辛对应六仪刑支条件；辛不是本时旬首仪。',general:'通论列辛临离九为六仪击刑；另两个已核原例明确采用非旬首仪及寄干的刑象，不能以非值符为由删除事实。',example:'本例没有讨论该项；其对追讨结果的采用范围仍待核，不能移植调动或寻人案例的事项含义。',crossAudit:'GY-QM-PUNISHMENT-SCOPE-AUDIT-1',adoptedOverride:false}
 ],
 findings:[
  '核心回收组合和作者的三方关系一致，暂缓判断来自额外格局及位置门槛，不是六条主判式互相矛盾。',
  '本例作者采用真实出行方向作为另一观察点；现有模型未采集该事实，不能默认东北方，也不能用出生地或任意方向替代。',
  '作者没有逐项说明为何不采用当前程序列出的其他限制；原例未讨论不等于明确取消，需另核适用对象、前提及主寄范围。',
  '三方内盘在本例与当日判断相连，但单个已知结果例不能建立所有同类盘均于当日到账的通则。',
  '原例未明确债务起因，不能把本例直接当成借贷专属预测的现实验证；已还金额也不能填补未知的总债权。'],
 next:['分别研究主干与寄干、债权方与欠债方的格局适用，不把全盘限制无差别施加于每个目标。','查找具有明确债务来源、问测前出行条件和独立结果的不同实例，再决定是否扩充事项范围及方向输入。'],
 accuracy:null,validatedHit:null};
process.stdout.write(JSON.stringify(result,null,2)+'\n');
