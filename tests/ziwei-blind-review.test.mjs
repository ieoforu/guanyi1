import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {exportRegister,importRegister,registerForecast,summarizeRegister,followUp} from '../src/ziweiForecast.js';
import {applyBlindAnswers,answerBlindSheet,evaluatePersonalEvidence,exportBlindSheet,readBlindSheet} from '../src/ziweiBlindReview.js';

const candidate=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',dayBoundary:'midnight',
  recordBasis:'standard-beijing',calculationBasis:'standard-beijing'}).candidates[0];
const enroll=day=>registerForecast({candidate,candidateCount:1,demo:false,event:'offer',baseline:'no',records:[],confirmed:true},
  {clock:()=>day,yieldControl:async()=>{}});
const first=await enroll('2023-03-03'),second=await enroll('2023-04-03'),later=await enroll('2023-05-03');
const today='2023-06-10',records=[first,second,later];
const file=await exportBlindSheet(records,today),rows=readBlindSheet(file,today);
const answers=Object.fromEntries(rows.map(r=>[r.id,{answer:'yes',occurred:r.start,checked:true}]));
const receipt=answerBlindSheet(rows,answers,today);
const merge=(text,source=records)=>applyBlindAnswers(text,source,today);
const edit=(text,fn)=>{const data=JSON.parse(text);fn(data.cases);return JSON.stringify(data);};

test('只给已到期未回访的全部案例出题，隐藏两种判断、原始资料和运限，保留弃判',async()=>{
 assert.equal(rows.length,2);
 assert.equal(rows[1].start,'2023-05-01');
 assert.deepEqual(Object.keys(rows[0]).sort(),['end','event','id','start']);
 assert.doesNotMatch(file,/"1990-06-15"|"12:00"|"baseline"|"spans"|"profile"|"direction"|"result"|"palace"|"registered"|"star"|"answer"|"version"/);
 assert.throws(()=>readBlindSheet(receipt,today));
 await assert.rejects(exportBlindSheet([later],today));
 const done=await merge(receipt);
 assert.equal(done[0].result.method,'masked');
 assert.equal(done[2].result,null);
 const g=summarizeRegister(done,today)[0];
 assert.deepEqual([g.masked,g.maskedScored,g.maskedHits,g.maskedBaseline,g.abstain,g.pending],[2,1,1,0,1,1]);
 assert.equal(records[0].result,null);
 assert.deepEqual(await merge(receipt,done),done);
 assert.deepEqual(importRegister(exportRegister(done),[],today),done);
});

test('回执与原始登记逐一配对，整批原子导入，已核对或换过判断的原始记录不可替换',async()=>{
 await assert.rejects(merge(receipt,[first]));
 await assert.rejects(merge(receipt,[{...first,baseline:'yes'},second]));
 await assert.rejects(merge(receipt,[followUp(first,{answer:'no',checked:true},today),second]));
 for(const mutate of [c=>c.push(c[0]),c=>c[1].id=c[0].id,c=>c[1].result.answer='no',c=>c[1].result.reviewed=c[1].end,
   c=>c[0].result.occurred='2023-04-31',c=>c[0].result.reviewed='2024-01-01',c=>c[1].end='2023-06-01',
   c=>c[0].result.score=1,c=>c[1].event='promotion',c=>c[0].extra='test']){
  await assert.rejects(merge(edit(receipt,mutate)));
 }
 assert.equal(first.result,null);
 assert.throws(()=>answerBlindSheet(rows,{},today));
 assert.throws(()=>readBlindSheet(file,'2023-05-01'));
});

test('老版登记可盲核并保留原排盘口径，材料不足不计为实际未发生',async()=>{
 const old=JSON.parse(exportRegister([first]));
 old.records[0].profile.version='GY-ZW-1.218.0';
 const journal=importRegister(JSON.stringify(old),[],today);
 const sheet=readBlindSheet(await exportBlindSheet(journal,today),today);
 const back=answerBlindSheet(sheet,{[sheet[0].id]:{checked:true,answer:'unknown'}},today);
 const done=await merge(back,journal);
 const g=summarizeRegister(done,today)[0];
 assert.equal(g.profile.version,'GY-ZW-1.218.0');
 assert.deepEqual([g.unknown,g.scored,g.masked,g.maskedScored],[1,0,1,0]);
});

test('个人退出标准按到期数、覆盖、回访和分歧逐级生效，不看未到期或单一高比例',()=>{
 const summary={total:24,pending:12,dueAbstain:0,unknown:0,overdue:0,scored:12,onlyForecast:4,onlyBaseline:2,hits:8,baselineHits:6,occurred:6};
 const check=extra=>evaluatePersonalEvidence({...summary,...extra}).status;
 assert.equal(check({pending:13}),'collect');
 assert.equal(check({dueAbstain:7}),'sparse');
 assert.equal(check({overdue:1,unknown:2}),'missing');
 assert.equal(check({onlyForecast:2}),'collect');
 assert.equal(check({occurred:3}),'stop');
 assert.equal(check({hits:6}),'stop');
 assert.equal(check({}),'review');
});
