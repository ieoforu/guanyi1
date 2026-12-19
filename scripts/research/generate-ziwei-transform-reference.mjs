import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const i=process.argv.indexOf('--reference-root');assert(i>=0&&process.argv[i+1],'Provide isolated --reference-root');
const root=path.resolve(process.argv[i+1]),require=createRequire(path.join(root,'package.json')),pkg=require('./package.json');
assert.equal(pkg.version,'2.6.5');assert.equal(pkg.name,'iztro');
const astro=require('./lib/astro'),util=require('./lib/utils');
const stems=['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const configurations={};
for(const algorithm of ['default','zhongzhou']){
  astro.resetConfig();astro.config({language:'zh-CN',algorithm});
  configurations[algorithm]={config:astro.getConfig(),tables:Object.fromEntries(stems.map(s=>[s,util.getMutagensByHeavenlyStem(s)]))};
}
const hash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
astro.resetConfig();astro.config({language:'zh-CN',yearDivide:'normal',dayDivide:'forward'});
const samples=JSON.parse(fs.readFileSync(new URL('../../tests/fixtures/ziwei-support-reference.json',import.meta.url),'utf8')).integrated;
const integrated=samples.map(sample=>{
  const chart=astro.bySolar(sample.solarDate,sample.hour,'女',false,'zh-CN');
  const stars=chart.palaces.flatMap(p=>[...p.majorStars,...p.minorStars].filter(s=>s.mutagen).map(s=>({name:s.name,kind:s.mutagen,branch:p.earthlyBranch})));
  assert.equal(stars.length,4);
  return {solarDate:sample.solarDate,hour:sample.hour,yearStem:sample.yearStem,stars};
});
const result={kind:'iztro-birth-transformation-reference',version:pkg.version,generatedAt:new Date().toISOString(),sourceHashes:{heavenlyStems:hash('lib/data/heavenlyStems.js'),utils:hash('lib/utils/index.js'),config:hash('lib/astro/config.js')},configurations,integrated,scope:'Only tables and default natal star positions returned by pinned software configuration. Does not establish a traditional lineage, edition or predictive correctness.'};
fs.writeFileSync(new URL('../../tests/fixtures/ziwei-transform-reference.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({software:pkg.version,configurations:Object.keys(configurations),sameTables:JSON.stringify(configurations.default.tables)===JSON.stringify(configurations.zhongzhou.tables)}));
