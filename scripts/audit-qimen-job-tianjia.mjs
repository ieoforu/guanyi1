import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
const audit={schema:'GY-QM-TIANJIA-SCOPE-AUDIT-1',source:{sourceId:'SQ-2011',printedPages:[125],pdfPages:[143]},
 finding:'主本天假条目含见贵求官的用事适宜性描述；未给出独立的录用成败判式。现有求职清单未采用它，不足以认定漏掉了一条可用预测规则。',
 sourceMode:'activity-suitability',
 classicalCrossReference:{title:'遁甲演义·三诈五假',fixedUrl:'https://zh.wikisource.org/w/index.php?oldid=2082234&title=遁甲演義',
  evidence:'此前本地保存文本亦列进谒、干求用途；本轮网络读取失败，不宣称重新验证固定网页或原版书影。',
  adoption:'仅作用途辨析线索，不覆盖主本定义或事项范围。'},
 prerequisites:['景门','乙丙丁之一','九天','五假避门迫与墓的条文条件'],
 modelIssue:'天假必须临景门，现有顺利路径另要求开休生之一，二者不是可直接拼接的同一判式。不得由此假定存在独立录用路径，更不能修改门名凑齐条件。',
 requiredBeforePrediction:['找到明确针对事件成败而非用事选择的采用依据','明确求官与一般文职求职的对应范围','核定主体、位置忌项及与其他条件的合成方式','用未参与规则编写的案例检查，再作前瞻验证'],
 adopted:false,cases:[]};
for(const f of fixtures.fixtures){
 const s=buildModernStudy(castQimen(f.input),{category:'求职',methodCase:'civil-job-self'});
 const r=s.roles.find(r=>r.id==='self'),p=s.patterns.palaces.find(p=>p.number===r.palace),h=p.stemConditions.find(h=>h.stem===r.positionStem);
 for(const g of p.groups.filter(g=>g.ruleIds.some(id=>id.startsWith('JIA-TIAN-'))&&g.facts.includes(h.key))){
  audit.cases.push({date:f.input,role:r,group:g,door:p.door,hosted:h.hosted,
   currentParts:s.reading.compounds[0].parts.map(p=>({id:p.id,met:p.met}))});
 }
}
audit.count=audit.cases.length;
audit.boundary='固定日期盘的规则覆盖研究，不是原书案例或真实结果；未改变占断引擎，不能按候选数量估计准确率。';
process.stdout.write(JSON.stringify(audit,null,2)+'\n');
