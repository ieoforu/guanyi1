import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const arg=process.argv.indexOf('--reference-root');assert(arg>=0&&process.argv[arg+1],'Provide --reference-root pointing at an isolated iztro package.');
const root=path.resolve(process.argv[arg+1]),require=createRequire(path.join(root,'package.json'));
const pkg=require('./package.json');assert.equal(pkg.name,'iztro');assert.equal(pkg.version,'2.6.5');
const astro=require('./lib/astro'),loc=require('./lib/star/location'),minor=require('./lib/star/minorStar'),lunar=require('lunar-lite');
astro.resetConfig();astro.config({yearDivide:'normal',dayDivide:'forward',language:'zh-CN'});
const branches=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'],stems=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const branch=index=>branches[(index+2)%12];
const months=Array.from({length:12},(_,i)=>{const r=loc.getZuoYouIndex(i+1);return {month:i+1,stars:{左辅:branch(r.zuoIndex),右弼:branch(r.youIndex)}};});
const hours=Array.from({length:12},(_,hour)=>{const r=loc.getChangQuIndex(hour),k=loc.getKongJieIndex(hour);return {hour,stars:{文昌:branch(r.changIndex),文曲:branch(r.quIndex),地空:branch(k.kongIndex),地劫:branch(k.jieIndex)}};});
const yearStems=stems.map(stem=>{const k=loc.getKuiYueIndex(stem),l=loc.getLuYangTuoMaIndex(stem,'子');return {stem,stars:{天魁:branch(k.kuiIndex),天钺:branch(k.yueIndex),禄存:branch(l.luIndex),擎羊:branch(l.yangIndex),陀罗:branch(l.tuoIndex)}};});
const yearBranchHours=branches.flatMap(yearBranch=>Array.from({length:12},(_,hour)=>{const h=loc.getHuoLingIndex(yearBranch,hour),l=loc.getLuYangTuoMaIndex('甲',yearBranch);return {yearBranch,hour,stars:{火星:branch(h.huoIndex),铃星:branch(h.lingIndex),天马:branch(l.maIndex)}};}));
const integrated=[];
function sample(year,month,hour){
  const solar=lunar.lunar2solar(`${year}-${month}-1`,false),solarDate=`${solar.solarYear}-${String(solar.solarMonth).padStart(2,'0')}-${String(solar.solarDay).padStart(2,'0')}`;
  const date=lunar.solar2lunar(solarDate),yearPair=lunar.getHeavenlyStemAndEarthlyBranchBySolarDate(solarDate,hour,{year:'normal'}).yearly;
  assert.equal(date.lunarYear,year);assert.equal(date.lunarMonth,month);assert.equal(date.lunarDay,1);assert.equal(date.isLeap,false);
  const stars=minor.getMinorStar(solarDate,hour,false).flatMap((list,index)=>list.map(star=>[star.name,branch(index)]));assert.equal(stars.length,14);
  integrated.push({solarDate,lunarYear:year,lunarMonth:month,hour,yearStem:yearPair[0],yearBranch:yearPair[1],stars:Object.fromEntries(stars)});
}
for(let month=1;month<=12;month++)for(let hour=0;hour<12;hour++)sample(2024,month,hour);
for(let i=0;i<60;i++)sample(1984+i,i%12+1,i%12);
const hash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const fixture={kind:'iztro-support-position-crosscheck',version:pkg.version,source:'https://github.com/SylarLong/iztro',config:astro.getConfig(),generatedAt:new Date().toISOString(),
  sourceHashes:{location:hash('lib/star/location.js'),minor:hash('lib/star/minorStar.js'),heavenlyStems:hash('lib/data/heavenlyStems.js')},
  scope:'Position only, ordinary lunar months, chosen lunar-year boundary. No brightness, transformations, interpretations, leap-month adoption or predictive validation.',months,hours,yearStems,yearBranchHours,integrated};
fs.writeFileSync(new URL('../../tests/fixtures/ziwei-support-reference.json',import.meta.url),JSON.stringify(fixture,null,2)+'\n');
console.log(JSON.stringify({months:months.length,hours:hours.length,yearStems:yearStems.length,yearBranchHours:yearBranchHours.length,integrated:integrated.length}));
