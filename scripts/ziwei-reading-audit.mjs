// Deterministic regression panel. No observed outcomes or visitor data.
import assert from 'node:assert/strict';
import {chartSummary} from '../src/ziweiPrivateFacts.js';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {palaceReading,natalReading,periodReading,decadeTimeline} from '../src/ziweiPlainReading.js';

const pad=n=>String(n).padStart(2,'0');
const day='2026-07-01';
const stats={charts:0,years:0,topics:{},first:{},second:{},first2027:{},changedWithoutKui:0,
  cards:0,changedWithFlatGrades:{portrait:0,blend:0,stories:0,periodText:0}};
const bodies=new Set();
stats.privateFacts={palaces:0,years:0,maxBytes:0};
function checkFacts({facts}){
  const bytes=Buffer.byteLength(facts);
  stats.privateFacts.maxBytes=Math.max(stats.privateFacts.maxBytes,bytes);
  assert.ok(bytes<=18000);
  assert.doesNotMatch(facts,/undefined|NaN|宫宫/);
  return facts;
}
const inc=(obj,k)=>{obj[k]=(obj[k]||0)+1;};
const different=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
const profile=c=>{
  const r=natalReading(c.chart);
  return [r.title,r.portrait,r.strength,r.watch,r.path,r.life,r.together,r.body];
};
const periodText=r=>r.rows.map(({line,pair,bridge})=>[line,pair,bridge]);
for(let i=0;i<36;i++){
  const date=[1972+(7*i)%30,pad(1+(5*i+Math.floor(i/12))%12),pad(1+(11*i)%27)].join('-');
  const form={...birthDefaults(),date,time:pad(2*(i%12))+':00',gender:(i+Math.floor(i/12))%2?'女':'男',
    longitude:116.4074,province:110000,city:110101};
  const c=buildProfessionalChart(form).candidates[0];
  const q=professionalPeriods(c,day);
  const timeline=decadeTimeline(c,day,0,q);
  assert.equal(timeline.length,10);
  stats.charts++;
  const summaries=c.chart.palaces.map(p=>checkFacts(chartSummary(c,{periods:q},'palace',day,'general',p)));
  assert.equal(new Set(summaries).size,12);
  stats.privateFacts.palaces+=summaries.length;
  for(const t of timeline){
    const periods=professionalPeriods(c,t.date);
    const result=periodReading(c,periods,'yearly');
    const facts=checkFacts(chartSummary(c,{periods},'yearly',t.date));
    const changes=facts.split('【四化按原星归位】')[1].split('【')[0];
    for(const label of ['生年','大限','流年']){
      for(const kind of '禄权科忌')assert.equal(changes.split(label+'化'+kind).length,2);
    }
    stats.privateFacts.years++;
    assert.deepEqual([t.headline,t.line,t.second,t.topics],[result.summary.title,result.summary.line,result.summary.second,result.summary.topics]);
    assert.doesNotMatch(JSON.stringify(result),/undefined|NaN/);
    const ids=result.stories.flatMap(s=>s.ids);
    assert.deepEqual([...new Set(ids)].sort(),result.events.map(e=>e.id).sort());
    assert.equal(ids.length,new Set(ids).size);
    stats.years++;
    inc(stats.first,t.topics[0]||'无');
    inc(stats.second,t.topics[1]||'无');
    for(const s of result.stories){
      inc(stats.topics,s.topic);
      bodies.add(s.story);
      stats.cards++;
    }
  }
  const copy=s=>({...s,brightness:s.brightness?'平':''});
  const flat={...c,chart:{...c.chart,palaces:c.chart.palaces.map(p=>({...p,
    majorStars:p.majorStars.map(copy),supportStars:p.supportStars.map(copy)}))}};
  const normal=periodReading(c,q,'yearly'),altered=periodReading(flat,q,'yearly');
  const changed=stats.changedWithFlatGrades;
  changed.portrait+=Number(different(profile(c),profile(flat)));
  changed.stories+=Number(different(normal.stories.map(s=>s.story),altered.stories.map(s=>s.story)));
  changed.periodText+=Number(different(periodText(normal),periodText(altered)));
  changed.blend+=c.chart.palaces.filter((p,j)=>different(palaceReading(c.chart,p).blend,
    palaceReading(flat.chart,flat.chart.palaces[j]).blend)).length;
  const year=professionalPeriods(c,'2027-07-01');
  const noKui={...year,yearly:{...year.yearly,stars:year.yearly.stars.map(ls=>ls.filter(s=>s.name!=='流魁'))}};
  const summary=p=>periodReading(c,p,'yearly').summary;
  const original=summary(year);
  inc(stats.first2027,original.topics[0]);
  stats.changedWithoutKui+=Number(different(original,summary(noKui)));
}
console.log(JSON.stringify({...stats,uniqueBodies:bodies.size},null,2));
