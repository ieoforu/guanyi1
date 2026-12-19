// Historical stress test only. No names, profiles or individual predictions
// are distributed. See docs/ziwei-rank-audit.md before running.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chartOptions,normalizeProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {natalEngine,periodEngine} from '../src/ziweiEngine.js';
import {reviewZiweiCandidateMutagens} from '../src/ziweiCandidateMutagens.js';
import {forecastDirection} from '../src/ziweiForecast.js';

const [mode,folder,yearArg]=process.argv.slice(2).filter(a=>a!=='--replicate');
assert(folder,'Pass a local audit directory outside the repository.');
const replication=process.argv.slice(2).includes('--replicate');
const original=[2015,2017,2019,2021,2023,2025],years=replication?[2014,2016,2018,2020,2022,2024]:original;
const root=replication?resolve(folder,'replication'):resolve(folder);
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'));
const save=(name,data)=>writeFileSync(join(root,name),JSON.stringify(data)+'\n',{mode:0o600,flag:'wx'});
const checksum=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
const fetchData=name=>JSON.parse(execFileSync('curl',['-fsS','--retry','2','--max-time','45','https://sumo-api.com/api/'+name],{maxBuffer:8e6}));
const dayInJapan=t=>new Date(Date.parse(t)+9*3600000).toISOString().slice(0,10);
const list=(data,month)=>{
  assert.equal(String(data.bashoId),month);
  const all=[...data.east,...data.west];
  assert.equal(new Set(all.map(r=>r.rikishiID)).size,all.length);
  return all;
};
function entrants(batches,base,seen=new Set()){
  const rows=[];
  for(const year of batches){
    const january=JSON.parse(readFileSync(join(base,'jan',year+'.json'),'utf8'));
    for(const p of list(january,year+'01')){
      const rank=/^Maegashira (\d+) (East|West)$/.exec(p.rank);
      if(!rank||seen.has(p.rikishiID))continue;
      assert(Number.isSafeInteger(p.rikishiID)&&Number.isInteger(p.wins));
      seen.add(p.rikishiID);
      rows.push({id:p.rikishiID,year,number:+rank[1],baseline:p.wins>=8?'yes':'no'});
    }
  }
  return rows.sort((a,b)=>a.year-b.year||a.id-b.id);
}
function cohort(){
  // For the second sample, exclude all first-sample IDs, using January inputs only.
  const excluded=replication?entrants(original,resolve(folder)).map(r=>r.id):[];
  return entrants(years,root,new Set(excluded));
}
function masked(row,birth){
  if(!birth||!Number.isFinite(Date.parse(birth)))return {...row,strict:'unknown',sensitivity:'unknown'};
  const date=dayInJapan(birth),ballots={yes:0,no:0,abstain:0};
  if(date<'1950-01-01'||date>(row.year-18)+'-01-01')return {...row,strict:'unknown',sensitivity:'unknown'};
  // Vary every nominal civil slot. Early and late Zi each contribute one
  // hour, every other slot contributes two. No inferred time or location.
  for(let i=0;i<=12;i++){
    const hour=i===12?23:i*2;
    const options=chartOptions({gender:'男'},date+'T'+String(hour).padStart(2,'0')+':00:00','midnight');
    assert.equal(options.timeIndex,i);
    const candidate={options,chart:normalizeProfessionalChart(natalEngine(options).toJSON())};
    const engine=periodEngine(options),spans=[];
    for(let d=1;d<=31;d++){
      const day=row.year+'-03-'+String(d).padStart(2,'0');
      const {monthly}=engine.periods(day,6);
      const review=reviewZiweiCandidateMutagens(candidate,monthly);
      assert.equal(review.status,'ready');
      spans.push({palace:review.rows.find(r=>r.kind==='权').palace});
    }
    const direction=forecastDirection({event:'promotion',spans});
    ballots[direction]+=i===0||i===12?1:2;
  }
  assert.equal(ballots.yes+ballots.no+ballots.abstain,24);
  const choose=n=>ballots.yes>n?'yes':ballots.no>n?'no':'abstain';
  return {...row,strict:choose(23),sensitivity:choose(12),ballots};
}
function frozen(){
  const rows=years.flatMap(y=>read('locked-'+y+'.json'));
  assert.deepEqual(rows.map(({id,year,number,baseline})=>({id,year,number,baseline})),cohort());
  return rows;
}
function results(rows){
  const outcomes=new Map();
  for(const y of years){
    for(const division of ['Makuuchi','Juryo']){
      const code=y+'03',file=code+'-'+division+'.json';
      if(!existsSync(join(root,file)))save(file,fetchData('basho/'+code+'/banzuke/'+division));
      for(const p of list(read(file),code)){
        const key=code+'-'+p.rikishiID;
        assert(!outcomes.has(key));
        outcomes.set(key,p.rank);
      }
    }
  }
  return rows.map(r=>{
    const rank=outcomes.get(r.year+'03-'+r.id);
    const maegashira=/^Maegashira (\d+) (East|West)$/.exec(rank);
    let actual='unknown';
    if(maegashira)actual=+maegashira[1]<r.number?'yes':'no';
    else if(/^(Komusubi|Sekiwake|Ozeki|Yokozuna) /.test(rank))actual='yes';
    else if(/^Juryo /.test(rank))actual='no';
    return {...r,actual};
  });
}
function score(rows,field){
  const g={total:rows.length,missingDOB:0,unknown:0,abstain:0,scored:0,hits:0,baselineHits:0,actualYes:0,calledYes:0,
    falsePositive:0,missed:0,onlyRule:0,onlyBaseline:0};
  for(const r of rows){
    if(r.actual==='unknown')g.unknown++;
    if(r[field]==='unknown'){g.missingDOB++;continue;}
    if(r[field]==='abstain'){g.abstain++;continue;}
    if(r.actual==='unknown')continue;
    g.scored++;
    if(r.actual==='yes')g.actualYes++;
    if(r[field]==='yes')g.calledYes++;
    if(r.baseline===r.actual)g.baselineHits++;
    if(r[field]===r.actual)g.hits++;
    else if(r[field]==='yes')g.falsePositive++;
    else g.missed++;
    if(r.baseline!==r[field])g[r[field]===r.actual?'onlyRule':'onlyBaseline']++;
  }
  return g;
}
if(mode==='prepare'){
  mkdirSync(join(root,'jan'),{recursive:true});
  for(const y of years)save('jan/'+y+'.json',fetchData('basho/'+y+'01/banzuke/Makuuchi'));
  const births={};
  for(const q of ['rikishis?intai=true&limit=10000','rikishis?intai=true&skip=1000']){
    for(const r of fetchData(q).records)if(r.birthDate)births[r.id]=r.birthDate;
  }
  const selected={};
  for(const row of cohort()){
    selected[row.id]=births[row.id]||fetchData('rikishi/'+row.id).birthDate||null;
  }
  save('jan/births.json',selected);
}else if(mode==='mask'){
  const year=Number(yearArg);
  assert(years.includes(year));
  const births=read('jan/births.json');
  const rows=cohort().filter(r=>r.year===year).map(r=>masked(r,births[r.id]));
  save('locked-'+year+'.json',rows);
  console.log(year,'locked',rows.length);
}else if(mode==='freeze'){
  const rows=frozen();
  console.log('observations',rows.length,'SHA256',checksum(rows));
}else if(mode==='score'){
  const rows=frozen();
  assert.equal(checksum(rows),yearArg,'Prediction file differs from the frozen version');
  const evaluated=results(rows);
  console.log(JSON.stringify({lock:yearArg,observed:checksum(evaluated),strict:score(evaluated,'strict'),
    sensitivity:score(evaluated,'sensitivity')},null,2));
}else throw new Error('Expected prepare, mask, freeze or score');
