// Source examples disprove a chief-only shortcut, not establish efficacy.
import assert from 'node:assert/strict';
import {castQimen} from '../src/qimen.js';
import {analyzeQimenPatterns} from '../src/qimenPatterns.js';
const examples=[
 {id:'SQ2011-JOB-TRANSFER',date:'1997-04-15T10:00',printedPages:[196,197],pdfPages:[214,215],
  pillars:['丁丑','甲辰','丁亥','乙巳'],hidden:'壬',palace:8,stem:'庚',hosted:false,
  use:'作者把工作宫的庚临艮八作为辞职、变动信息之一，同时判断调动后有利；不是把此项直接等同于整个事项失败。'},
 {id:'SQ2011-MISSING-DAUGHTER',date:'1997-03-12T19:00',printedPages:[246,247],pdfPages:[264,265],
  timePrecision:'原书19点多，19:00仅代表同一戌时，不宣称原问精确分钟。',
  pillars:['丁丑','癸卯','癸丑','壬戌'],hidden:'癸',palace:4,stem:'壬',hosted:true,
  use:'原书初判不利并明言断错，后从天禽、死门受宫克及月令、寻人事项的门义等重新解释；不能把事后解释记成事前正确预测。'}
];
const checked=examples.map(source=>{
 const chart=castQimen(source.date),before=JSON.stringify(chart),patterns=analyzeQimenPatterns(chart);
 assert.deepEqual([chart.yearGz,chart.monthGz,chart.dayGz,chart.hourGz],source.pillars);
 assert.equal(chart.dun,'阳');assert.equal(chart.ju,1);assert.equal(chart.hidden,source.hidden);
 const fact=patterns.palaces.find(p=>p.number===source.palace).stemConditions.find(h=>h.stem===source.stem&&h.hosted===source.hosted);
 assert(fact);assert.equal(fact.instrumentPunishment,true);assert.equal(fact.isChiefInstrument,false);
 assert.equal(JSON.stringify(chart),before);
 return {source,fact,outcomeKnown:true,independentlyVerified:false,validatedHit:null};
});
process.stdout.write(JSON.stringify({schema:'GY-QM-PUNISHMENT-SCOPE-AUDIT-1',sourceId:'SQ-2011',checked,
 conclusions:[
  '本书案例明确使用非本时旬首仪的击刑，不能以非值符为由一律移除该事实。',
  '本书也对随禽寄干作此观察；寄干不应从事实层删除，但它对具体事件的采用条件仍须单独研究。',
  '事实识别、具体事项含义与最终事件判断是不同层；不能只因有击刑就判所有事项失败。',
  '寻人案例的门义和修正解释不能直接移植为借贷或求职的免除条件；不新增寻人预测功能。'],
 rejectedShortcut:'仅本时旬首仪才记六仪击刑，或寄干不记击刑。',
 unresolved:'借贷追讨案例中这项事实的具体采用权重与例外仍未明确；本核对不能证明应保留一票否决，也不能证明可直接放行。',
 verificationScope:'只核四柱、阳一局、旬首仪及目标干宫位的主寄身份和刑支事实；未宣称全盘或现实结果独立验证。',
 accuracy:null},null,2)+'\n');
