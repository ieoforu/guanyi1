// End-to-end synthetic matrix, with the actual client serializer and Go verifier.
// No network/model calls, accounts or saved personal charts.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {buildFeixingGraph} from '../src/ziweiFeixing.js';
import {careerFactsHeading} from '../src/ziweiFeixingCareerFacts.js';
import {chartSummary} from '../src/ziweiPrivateFacts.js';
import {compileContract,contractFile} from './ziwei-reading-contract.mjs';

assert.equal(compileContract(),readFileSync(contractFile,'utf8'));
const records=[];
const histogram=[0,0,0,0];
for(let i=1;i<=56;i++){
  const date=new Date(Date.UTC(1990,4,i)).toISOString().slice(0,10);
  for(const transformationTable of ['transcription','software']){
    const c=buildProfessionalChart({...birthDefaults(),date,time:'12:00',gender:'男',
      longitude:116.4074,province:110000,city:110101,transformationTable}).candidates[0];
    const graph=buildFeixingGraph(c);
    const links=graph.edges.filter(e=>['财帛官禄','官禄财帛'].includes(e.from+e.to));
    if(transformationTable==='transcription') histogram[links.length]++;
    const tab=transformationTable==='transcription'?'natal':'yearly';
    const query=tab==='natal'?{}:{periods:professionalPeriods(c,'2027-07-01',0)};
    const {facts}=chartSummary(c,query,tab,'2027-07-01');
    assert.ok(facts.includes(careerFactsHeading));
    assert.ok(!facts.includes(date));
    const rows=facts.split('\n').filter(s=>s.includes('报酬｜')&&s.includes(' → '));
    assert.equal(rows.length,links.length);
    for(const e of links)assert.ok(rows.some(s=>s.includes(e.from+'宫（'+e.fromBranch+'）'+e.stem+'干 → '+e.star+'化'+e.kind+' → '+e.to+'宫')));
    if(tab==='natal'&&['1990-06-15','1990-05-08','1990-05-03'].includes(date))
      assert.equal(facts,readFileSync('server/testdata/'+date+'.txt','utf8').trimEnd());
    records.push({facts,edges:links.length});
  }
}
assert.deepEqual(histogram,[11,29,14,2]);
console.log('56 dates per table, direct edges by multiplicity',histogram,'total',histogram.reduce((n,count,i)=>n+i*count,0));
const dir=mkdtempSync(resolve('node_modules','.ziwei-check-'));
try{
  const file=join(dir,'samples.json');
  writeFileSync(file,JSON.stringify(records),{mode:0o600});
  execFileSync('go',['test','-tags=nomsgpack','-count=1','-run','^TestReadingMatrix$','-v'],{
    cwd:'server',env:{...process.env,GUANYI_TEST_SAMPLES:file},stdio:'inherit',
  });
}finally{rmSync(dir,{recursive:true,force:true})}
