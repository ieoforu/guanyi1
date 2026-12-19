import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const audit=fileURLToPath(new URL('../scripts/ziwei-rank-audit.mjs',import.meta.url));

test('职业排名对照使用封存记录，东西对调不计升位，降级、缺榜和弃判各自处理',t=>{
 const work=mkdtempSync(join(tmpdir(),'gy-rank-'));
 t.after(()=>rmSync(work,{recursive:true,force:true}));
 mkdirSync(join(work,'jan'));
 const write=(name,data)=>writeFileSync(join(work,name),JSON.stringify(data));
 // All inputs are synthetic and fully local. No source API or network is needed.
 const run=(mode,...args)=>execFileSync(process.execPath,[audit,mode,work,...args],
  {encoding:'utf8',stdio:'pipe',env:{...process.env,PATH:''}});
 const fixtures=[
  ['Maegashira 2 East',9,'no'],['Maegashira 3 West',7,'yes'],
  ['Komusubi West',7,'yes'],['Juryo 1 East',9,'no'],
  [null,8,'no'],['Maegashira 9 East',7,'abstain'],
 ];
 for(const [i,[rank,wins,strict]] of fixtures.entries()){
  const year=2015+i*2,id=i+1;
  const listing=(bashoId,east)=>({bashoId,east,west:[]});
  write('jan/'+year+'.json',listing(year+'01',[{rikishiID:id,wins,rank:'Maegashira 3 East'}]));
  write('locked-'+year+'.json',[{id,year,number:3,baseline:wins>=8?'yes':'no',strict,sensitivity:'abstain'}]);
  for(const division of ['Makuuchi','Juryo']){
   const present=rank&&(rank.startsWith('Juryo')===(division==='Juryo'));
   write(year+'03-'+division+'.json',listing(year+'03',present?[{rikishiID:id,rank}]:[]));
  }
 }
 const lock=run('freeze').trim().split(' ').at(-1);
 const done=JSON.parse(run('score',lock));
 assert.deepEqual(done.strict,{total:6,missingDOB:0,unknown:1,abstain:1,scored:4,hits:2,baselineHits:2,
  actualYes:2,calledYes:2,falsePositive:1,missed:1,onlyRule:2,onlyBaseline:2});
 assert.equal(done.sensitivity.scored,0);
 assert.equal(done.sensitivity.abstain,6);
 // A participant already seen in 2025 cannot be included even in 2014.
 mkdirSync(join(work,'replication','jan'),{recursive:true});
 for(const year of [2014,2016,2018,2020,2022,2024]){
  const east=[6,7].map(rikishiID=>({rikishiID,rank:'Maegashira 3 East',wins:9}));
  write('replication/jan/'+year+'.json',{bashoId:year+'01',east,west:[]});
  write('replication/locked-'+year+'.json',year===2014?[{id:7,year,number:3,baseline:'yes',strict:'no',sensitivity:'no'}]:[]);
 }
 assert.match(run('freeze','--replicate'),/^observations 1 SHA256 /);
 write('locked-2015.json',[{id:1,year:2015,number:3,baseline:'yes',strict:'yes',sensitivity:'abstain'}]);
 assert.throws(()=>run('score',lock),/differs from the frozen version/);
});

for(const [batch,total] of [['Audit',93],['Replication',16]]){
test('历史对照报告保留零覆盖、分歧和同批基线，不发布个人记录 · '+total+' 人',()=>{
 const data=JSON.parse(readFileSync(new URL('../src/data/ziweiRank'+batch+'.json',import.meta.url),'utf8'));
 const doc=readFileSync(new URL('../docs/ziwei-rank-audit.md',import.meta.url),'utf8');
 assert.deepEqual(Object.keys(data).sort(),['lock','observed','sensitivity','strict']);
 for(const key of [data.lock,data.observed]){
  assert.match(key,/^[0-9a-f]{64}$/);
  assert.ok(doc.includes(key));
 }
 for(const g of [data.strict,data.sensitivity]){
  assert.ok(Object.values(g).every(Number.isSafeInteger));
  assert.equal(g.total,total);
  assert.equal(g.unknown+g.missingDOB,0);
  assert.equal(g.scored+g.abstain,g.total);
  assert.equal(g.hits+g.falsePositive+g.missed,g.scored);
  assert.equal(g.hits-g.onlyRule,g.baselineHits-g.onlyBaseline);
 }
 assert.equal(data.strict.scored,0);
 const m=data.sensitivity;
 assert.equal(m.calledYes,0);
 assert.equal(m.hits,m.scored-m.actualYes);
 assert.ok(m.hits<m.baselineHits);
});
}
