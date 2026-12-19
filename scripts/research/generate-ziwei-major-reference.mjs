import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=process.argv[process.argv.indexOf('--reference-root')+1];
assert(process.argv.includes('--reference-root')&&root,'Provide an isolated iztro package directory with --reference-root.');
const require=createRequire(path.join(path.resolve(root),'package.json'));
const pkg=require('./package.json');assert.equal(pkg.name,'iztro');assert.equal(pkg.version,'2.6.5');
const astro=require('./lib/astro'),location=require('./lib/star/location'),major=require('./lib/star/majorStar'),lunar=require('lunar-lite');
astro.resetConfig();astro.config({yearDivide:'normal',dayDivide:'forward',language:'zh-CN'});
const branches=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const stems=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const representatives={2:['丙','子'],3:['辛','卯'],4:['甲','子'],5:['庚','子'],6:['丙','寅']};
const starts=[];
for(const [bureau,pair] of Object.entries(representatives))for(let day=1;day<=30;day++){
  // HKO 2023: ordinary lunar month 2 began Feb 20 and ended Mar 21 (30 days).
  const solarDate=new Date(Date.UTC(2023,1,20)+86400000*(day-1)).toISOString().slice(0,10);
  const converted=lunar.solar2lunar(solarDate);assert.equal(converted.lunarDay,day);assert.equal(converted.lunarMonth,2);assert.equal(converted.isLeap,false);
  const param={solarDate,timeIndex:0,fixLeap:false,from:{heavenlyStem:pair[0],earthlyBranch:pair[1]}};
  const positions=location.getStartIndex(param),stars=major.getMajorStar(param).flatMap((list,index)=>list.map(s=>[s.name,branches[(index+2)%12]]));
  assert.equal(stars.length,14);
  starts.push({bureau:Number(bureau),day,solarDate,ziwei:branches[(positions.ziweiIndex+2)%12],tianfu:branches[(positions.tianfuIndex+2)%12],stars:Object.fromEntries(stars)});
}
const palaceStems=[];
for(let year=2024;year<=2033;year++){
  const solar=lunar.lunar2solar(year+'-1-1',false),solarDate=[solar.solarYear,solar.solarMonth,solar.solarDay].join('-');
  const yearStem=lunar.getHeavenlyStemAndEarthlyBranchBySolarDate(solarDate,0,{year:'normal'}).yearly[0];
  for(let hour=0;hour<12;hour++){
    const ref=astro.getSoulAndBody({solarDate,timeIndex:hour,fixLeap:false});
    palaceStems.push({yearStem,lunarYear:year,hour,life:ref.earthlyBranchOfSoul,stem:ref.heavenlyStemOfSoul,body:branches[(ref.bodyIndex+2)%12]});
  }
}
const bureaus=[];
for(let i=0;i<60;i++){const stem=stems[i%10],branch=branches[i%12];bureaus.push({stem,branch,label:astro.getFiveElementsClass(stem,branch)});}
const hash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const fixture={kind:'iztro-position-crosscheck',version:'2.6.5',source:'https://github.com/SylarLong/iztro',registry:'https://registry.npmjs.org/iztro/2.6.5',generatedAt:new Date().toISOString(),
  config:astro.getConfig(),referenceSourceHashes:{location:hash('lib/star/location.js'),major:hash('lib/star/majorStar.js'),palace:hash('lib/astro/palace.js')},
  scope:'Five-element class, palace stem, Ziwei/Tianfu anchors and fourteen main-star positions only. No brightness, transformations, leap-month adoption, late-zi day boundary or interpretation comparison.',
  boundary:'Software agreement does not establish traditional edition fidelity or predictive accuracy.',starts,palaceStems,bureaus};
const destination=new URL('../../tests/fixtures/ziwei-major-reference.json',import.meta.url);
fs.writeFileSync(destination,JSON.stringify(fixture,null,2)+'\n');
console.log(JSON.stringify({version:pkg.version,positions:starts.length,palaceStemCases:palaceStems.length,bureauCases:bureaus.length},null,2));
