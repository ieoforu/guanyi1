import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQimenPlate,castQimen,makeQimenReport} from '../src/qimen.js';
import {analyzeQimenPatterns} from '../src/qimenPatterns.js';
import {STEM_COMBINATIONS} from '../src/data/qimenStemCombinations.js';
import fixture from './fixtures/qimen/pattern-conditions.json' with {type:'json'};
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';

// Local counterfactuals isolate one condition. These edited cells are not
// presented as naturally occurring plates or independent prediction cases.
function localCase(data){
 const c=buildQimenPlate({ju:1,dun:'阳',hourGz:'甲子'}),n=data.palace;
 Object.assign(c.cells[n],{heaven:data.heaven,earth:data.earth,heavenExtra:null,earthExtra:null,door:data.door,spirit:data.spirit});
 return {chart:c,palace:analyzeQimenPatterns(c).palaces.find(p=>p.number===n)};
}
const has=(p,id)=>p.groups.some(g=>g.ruleIds.includes(id));

test('九遁手录条件及每项缺失反例：门、神、宫、地干不由名称自动补齐',()=>{
 for(const row of fixture.nineDun){
  assert(has(localCase(row).palace,row.id),row.id);
  for(const field of row.requires){
   const changed={...row,[field]:{heaven:'壬',earth:'壬',door:'惊',spirit:'玄武',palace:2}[field]};
   assert(!has(localCase(changed).palace,row.id),`${row.id} 缺${field}`);
  }
 }
 const dingYi=localCase({palace:9,heaven:'丁',earth:'乙',door:'生',spirit:'九天'}).palace;
 assert.equal(dingYi.pairs[0].name,'人遁吉格');assert(!has(dingYi,'DUN-REN'));
 for(const [heaven,earth,id,door] of [['乙','己','DUN-DI','生'],['丙','丁','DUN-TIAN','开'],['丙','丁','DUN-TIAN','休']])assert(!has(localCase({palace:4,heaven,earth,door,spirit:'玄武'}).palace,id));
});

test('81种干叠完整，书页样本、编辑关系名及局部伏反吟名称可区分',()=>{
 assert.equal(Object.keys(STEM_COMBINATIONS).length,81);
 for(const h of '戊乙丙丁己庚辛壬癸')for(const e of '戊乙丙丁己庚辛壬癸')assert(STEM_COMBINATIONS[h+e]);
 for(const [key,name,page] of fixture.nameSamples){assert.equal(STEM_COMBINATIONS[key].name,name,key);assert.equal(STEM_COMBINATIONS[key].printedPage,page);assert.equal(STEM_COMBINATIONS[key].pdfPage,page+18);}
 for(const key of ['丙辛','丁壬','壬癸'])assert.equal(STEM_COMBINATIONS[key].labelKind,'编辑关系名');
 assert.match(STEM_COMBINATIONS.壬己.note,/不据此认定九星或八门反吟/);
});

test('相同条件的多个格名合并，共用干叠留引用；作者待验解释不改吉',()=>{
 const p=localCase({palace:7,heaven:'丁',earth:'戊',door:'休',spirit:'太阴'}).palace;
 const same=p.groups.find(g=>g.names.includes('人遁'));
 assert.deepEqual(new Set(same.names),new Set(['人遁','真诈','三奇之灵']));assert.equal(same.facts.length,3);assert.equal(same.pending,false);
 const pending=localCase({palace:9,heaven:'乙',earth:'辛',door:'休',spirit:'太阴'}).palace;
 assert.equal(pending.pairs[0].name,'青龙逃走');assert(pending.groups.some(g=>g.pending&&g.names.includes('三奇得使 · 作者待验解释')));
 assert(pending.groups.some(g=>g.pairIds.includes(pending.pairs[0].id)));assert(!('score' in pending));
 const dragon=localCase({palace:1,heaven:'乙',earth:'癸',door:'开',spirit:'九天'}).palace;
 assert.equal(dragon.groups.filter(g=>g.ruleIds.includes('DUN-LONG')).length,1);assert.equal(dragon.nineDun.find(d=>d.id==='DUN-LONG').variants.filter(v=>v.missing.length===0).length,2);
});

test('青龙返首和五假保留门迫、墓、刑例外，现代乙墓不借古典窄表',()=>{
 const p=localCase({palace:3,heaven:'戊',earth:'丙',door:'开',spirit:'九天'}).palace;
 assert(p.pairs[0].exceptions.some(x=>x.includes('门迫')));assert(p.pairs[0].exceptions.some(x=>x.includes('刑支')));
 assert(localCase({palace:6,heaven:'戊',earth:'丙',door:'休',spirit:'九天'}).palace.pairs[0].exceptions.some(x=>x.includes('戌墓')));
 for(const palace of [2,6])assert.equal(localCase({palace,heaven:'乙',earth:'庚',door:'景',spirit:'九天'}).palace.stemConditions[0].modernQiTomb,true);
 const five=localCase({palace:6,heaven:'丙',earth:'己',door:'景',spirit:'九天'}).palace.groups.find(g=>g.names.includes('天假'));assert(five.exceptions.some(x=>x.includes('墓')));assert(five.exceptions.some(x=>x.includes('门迫')));
});

test('五假保留门神分支，升殿与禄位不混名；奇仪合仍须吉门',()=>{
 for(const [heaven,door,spirit,name] of [['丁','杜','太阴','地假'],['己','伤','九地','神假（物假）'],['癸','伤','六合','物假（神假另说）'],['己','死','九地','鬼假'],['壬','惊','九天','人假']]){
  const p=localCase({palace:3,heaven,earth:'戊',door,spirit}).palace;assert(p.groups.some(g=>g.names.includes(name)),name);
  const missingGod=localCase({palace:3,heaven,earth:'戊',door,spirit:'玄武'}).palace;assert(!missingGod.groups.some(g=>g.names.includes(name)),name+'缺神');
 }
 const li=localCase({palace:9,heaven:'丙',earth:'戊',door:'开',spirit:'玄武'}).palace,xun=localCase({palace:4,heaven:'丙',earth:'戊',door:'生',spirit:'玄武'}).palace;
 assert(li.groups.some(g=>g.names.includes('三奇贵人升殿')));assert(!li.groups.some(g=>g.names.includes('奇游禄位')));
 assert(xun.groups.some(g=>g.names.includes('奇游禄位')));assert(!xun.groups.some(g=>g.names.includes('三奇贵人升殿')));
 for(const [door,expected] of [['开',true],['惊',false]])assert.equal(localCase({palace:9,heaven:'乙',earth:'庚',door,spirit:'玄武'}).palace.groups.some(g=>g.names.includes('奇仪相合')),expected);
 assert(!localCase({palace:9,heaven:'戊',earth:'己',door:'开',spirit:'玄武'}).palace.groups.some(g=>g.names.includes('奇仪相合')),'未核甲己对应不得以戊己自动代入');
});

test('1080局：寄干交叉项守恒、中五不重算，玉女数宫对应原书六时',()=>{
 let plates=0,hostAmbiguities=0;
 for(const sample of external.fixtures){
  const chart=buildQimenPlate(sample.expected),before=JSON.stringify(chart),s=analyzeQimenPatterns(chart);plates++;
  assert.equal(s.palaces.length,8);assert(!s.palaces.some(p=>p.number===5));assert.equal(JSON.stringify(chart),before);
  for(const p of s.palaces){
   const c=chart.cells[p.number],count=(c.heavenExtra?2:1)*(c.earthExtra?2:1);assert.equal(p.pairs.length,count);
   assert.equal(new Set(p.pairs.map(x=>x.id)).size,count);assert(p.pairs.every(x=>x.heaven.stem&&x.earth.stem));
   assert.equal(new Set(p.groups.map(g=>g.facts.join('|'))).size,p.groups.length);if(p.limitations.length)hostAmbiguities++;
  }
  const yunu=s.palaces.flatMap(p=>p.groups).some(g=>g.ruleIds.includes('YUNU'));assert.equal(yunu,chart.hourGz===fixture.yunuHours[chart.xun],sample.input);
 }
 assert.equal(plates,1080);assert(hostAmbiguities>0);
});

test('天显时仅用真实日干与时干支，伏吟保留；其他甲时不自动获得例外',()=>{
 const chart=buildQimenPlate({ju:1,dun:'阳',hourGz:'甲子'});
 assert.equal(analyzeQimenPatterns({...chart,dayGz:'甲辰'}).global[0].id,'TIANXIAN');assert.equal(chart.starFuyin,true);
 assert.equal(analyzeQimenPatterns({...chart,dayGz:'乙巳'}).global.length,0);assert.equal(analyzeQimenPatterns({...chart,dayHidden:'戊'}).global.length,0);
});

test('组合快照封存与导出，旧版不补新规则；遮蔽包不带原组合解读',async()=>{
 const report=makeQimenReport(castQimen('2026-11-14T10:00'),{asker:'本人',category:'回款',methodCase:'debt-collection',purpose:'前瞻观察',questions:'这笔借款能否全额到账？',deadline:'2026-12-31',success:'全部实际到账'});
 assert.equal(report.reportVersion,'GY-QM-REPORT-0.2.68');assert.match(qimenMarkdown(report),/十干组合与完整格局快照/);
 const old=structuredClone(report);delete old.modernStudy.patterns;old.reportVersion='GY-QM-REPORT-0.2.4';assert.doesNotMatch(qimenMarkdown(old),/完整格局快照|GY-QM-PATTERNS/);
 report.modernStudy.patterns.palaces[0].pairs[0].note='ORIGINAL_PATTERN_ANCHOR';
 const record=await sealQimenRecord({id:'patterns-snapshot',report,feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/ORIGINAL_PATTERN_ANCHOR|GY-QM-PATTERNS/);
 record.report.modernStudy.patterns.palaces[0].pairs[0].name='changed';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});







