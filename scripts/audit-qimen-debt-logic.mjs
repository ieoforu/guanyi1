// Independent transcription of SQ-2011 p.204's six debt clauses.
// Exhaustion proves properties of this transcription, not prediction efficacy.
import assert from 'node:assert/strict';
import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
const elements=['木','火','土','金','水'],states=['旺','相','休','囚','废'];
const birth={木:'火',火:'土',土:'金',金:'水',水:'木'},control={木:'土',土:'水',水:'火',火:'金',金:'木'};
const clauses=(creditor,debtor,collector,state)=>({
 'DEBT-BOTH-GENERATE':birth[collector]===creditor&&birth[debtor]===creditor,
 'DEBT-BOTH-CONTROL':control[collector]===creditor&&control[debtor]===creditor,
 'DEBT-RECOVER':birth[collector]===creditor&&control[collector]===debtor,
 'DEBT-BLOCKED':birth[collector]===debtor&&control[collector]===creditor,
 'DEBT-STRONG-CONTROL':['旺','相'].includes(state)&&control[debtor]===collector,
 'DEBT-WEAK-GENERATE':['休','囚'].includes(state)&&birth[debtor]===collector
});
const result={schema:'GY-QM-DEBT-LOGIC-AUDIT-1',source:{id:'SQ-DEBT',sourceId:'SQ-2011',printedPage:204,pdfPage:222},
 symbolicCases:0,ruleOccurrences:{},recoveryConflicts:[],fullConflicts:[],supportAgainstAmountConstraint:[],fixtureComparisons:0,
 boundary:'枚举三个角色宫五行及天乙九星月令状态，包含不一定可由实际历日排出的抽象组合。未计其他干叠、门迫、旬空、角色定位争议或真实事件结果；不代表准确率。'};
for(const creditor of elements)for(const debtor of elements)for(const collector of elements)for(const state of states){
 const c=clauses(creditor,debtor,collector,state),row={creditor,debtor,collector,state};result.symbolicCases++;
 for(const [id,met] of Object.entries(c))if(met)result.ruleOccurrences[id]=(result.ruleOccurrences[id]||0)+1;
 const positive=c['DEBT-BOTH-GENERATE']||c['DEBT-RECOVER'];
 const negative=c['DEBT-BOTH-CONTROL']||c['DEBT-BLOCKED']||c['DEBT-STRONG-CONTROL'];
 const amountNegative=c['DEBT-BOTH-CONTROL']||c['DEBT-WEAK-GENERATE'];
 if(positive&&negative)result.recoveryConflicts.push(row);
 if(c['DEBT-BOTH-GENERATE']&&amountNegative)result.fullConflicts.push(row);
 if(positive&&amountNegative)result.supportAgainstAmountConstraint.push(row);
}
for(const row of fixtures.fixtures){
 const s=buildModernStudy(castQimen(row.input),{category:'回款',methodCase:'debt-collection'});
 const roles=Object.fromEntries(s.roles.map(r=>[r.id,r])),p=s.states.palaces.find(p=>p.number===roles.debtor.palace);
 const star=[p.star,p.companion].find(x=>x?.name===roles.debtor.symbol);
 assert(star,'天乙实际星身份必须对应');
 const expected=clauses(roles.creditor.element,roles.debtor.element,roles.collector.element,star.monthState);
 for(const [id,met] of Object.entries(expected)){
  const actual=s.reading.items.some(e=>e.id===id);
  assert.equal(actual,met,`${row.input}: ${id}`);result.fixtureComparisons++;
 }
}
assert.equal(result.symbolicCases,625);assert.equal(result.fixtureComparisons,6480);
result.conclusion='结果仅说明已登记六条判式之间的逻辑关系。若主要正反式不并存，后续综合研究应定位到其他层的具体限制，不能继续泛称这些主判式互相冲突。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
