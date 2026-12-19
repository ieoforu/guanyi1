import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arrangeZiweiSupport,branchForZiweiLunarYear,buildZiweiSupport} from '../src/ziweiSupport.js';
import {buildZiweiChart} from '../src/ziweiChart.js';
import {readZiweiPalace} from '../src/ziweiPalaceReading.js';
import {buildZiweiMajor} from '../src/ziweiMajor.js';
import {ZIWEI_TRANSFORMATION_DIFFERENCES,ZIWEI_SUPPORT_RULES} from '../src/data/ziweiSupport.js';
const ref=JSON.parse(readFileSync(new URL('./fixtures/ziwei-support-reference.json',import.meta.url)));
const positions=stars=>Object.fromEntries(stars.map(s=>[s.name,s.branch]));
test('十四辅星：六十年干支×十二月×十二时辰的8640组合逐星对照独立位置表',()=>{
  assert.equal(ref.integrated.length,204);assert.equal(ref.yearBranchHours.length,144);
  const years=ref.integrated.slice(144);assert.equal(new Set(years.map(y=>y.yearStem+y.yearBranch)).size,60);
  let checked=0;
  for(const y of years)for(const month of ref.months)for(const hour of ref.hours){
    const actual=arrangeZiweiSupport({monthKind:'regular',lunarMonth:month.month,hourIndex:hour.hour,yearStem:y.yearStem,yearBranch:y.yearBranch});
    const expected={...month.stars,...hour.stars,...ref.yearStems.find(s=>s.stem===y.yearStem).stars,...ref.yearBranchHours.find(b=>b.yearBranch===y.yearBranch&&b.hour===hour.hour).stars};
    assert.equal(actual.length,14);assert.deepEqual(positions(actual),expected);
    for(const s of actual)assert.ok(ZIWEI_SUPPORT_RULES.some(r=>r.id===s.ruleId));
    checked++;
  }
  assert.equal(checked,8640);
});
test('204份整合候选：历日到十四辅星、宫位绑定与软件实排对应',()=>{
  for(const sample of ref.integrated){
    const clock=sample.hour===0?'00':String(sample.hour*2).padStart(2,'0');
    const result=buildZiweiChart({wallTime:sample.solarDate+'T'+clock+':30',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'});
    const c=result.candidates[0];assert.equal(result.status,'ready');
    assert.equal(c.support.input.yearBranch,sample.yearBranch);assert.equal(c.support.input.yearStem,sample.yearStem);
    assert.equal(c.support.input.lunarMonth,sample.lunarMonth);assert.deepEqual(positions(c.chart.supportStars),sample.stars);
    assert.equal(c.chart.palaces.flatMap(p=>p.supportStars).length,14);
    for(const p of c.chart.palaces)for(const s of p.supportStars){assert.equal(s.palace,p.name);assert.equal(s.branchIndex,p.branchIndex);}
    assert.equal(c.major.candidates[0].supportStars,undefined);
  }
});
test('手录原页锚点：正月子时、己年羊陀、辛年魁钺与壬辰卯时火铃',()=>{
  const base={monthKind:'regular',lunarMonth:1,hourIndex:0,yearStem:'甲',yearBranch:'子'};
  assert.deepEqual(positions(arrangeZiweiSupport(base)),{左辅:'辰',右弼:'戌',文昌:'戌',文曲:'辰',天魁:'丑',天钺:'未',禄存:'寅',天马:'寅',擎羊:'卯',陀罗:'丑',火星:'寅',铃星:'戌',地空:'亥',地劫:'亥'});
  const ji=positions(arrangeZiweiSupport({...base,yearStem:'己',yearBranch:'巳'}));assert.deepEqual([ji.禄存,ji.擎羊,ji.陀罗],['午','未','巳']);
  const xin=positions(arrangeZiweiSupport({...base,yearStem:'辛',yearBranch:'亥'}));assert.deepEqual([xin.天魁,xin.天钺],['午','寅']);
  const ren=positions(arrangeZiweiSupport({...base,yearStem:'壬',yearBranch:'辰',hourIndex:3}));assert.deepEqual([ren.火星,ren.铃星],['巳','丑']);
});
test('来源、口径和输入门槛：不混入闰月、未知年支或不可能年干支',()=>{
  const input={monthKind:'regular',lunarMonth:1,hours:[0],lunarDay:1,yearStem:'甲',yearBasis:'candidate-lunar-year',lunarYear:2024};
  const out=buildZiweiSupport(input);assert.equal(out.formalEligible,false);assert.equal(out.input.yearBranch,'辰');
  assert.equal(out.candidates[0].steps.length,15);
  assert.throws(()=>buildZiweiSupport({...input,yearBranch:'子'}),/不一致/);
  assert.throws(()=>buildZiweiSupport({...input,yearBasis:'supplied-stem'}),/年干支/);
  assert.equal(buildZiweiSupport({...input,monthKind:'leap'}).candidates.length,0);
  assert.equal(branchForZiweiLunarYear(1984),'子');assert.equal(branchForZiweiLunarYear(2024),'辰');
  const raw={monthKind:'regular',lunarMonth:1,hourIndex:0,yearStem:'甲',yearBranch:'子'};
  for(const invalid of [{monthKind:'leap'},{monthKind:'unknown'},{lunarMonth:0},{lunarMonth:'1'},{hourIndex:12},{hourIndex:NaN},{yearBranch:'丑'},{yearStem:''}])assert.throws(()=>arrangeZiweiSupport({...raw,...invalid}));
});
test('四化分歧只作记录，主辅星位置层不补入化科或吉凶评分',()=>{
  assert.deepEqual(ZIWEI_TRANSFORMATION_DIFFERENCES.map(x=>[x.yearStem,x.reproduction,x.iztroDefault]),[['戊','太阳','右弼'],['庚','天府','太阴'],['壬','天府','左辅']]);
  assert.ok(ZIWEI_TRANSFORMATION_DIFFERENCES.every(x=>x.adopted===false));
  const r=buildZiweiChart({wallTime:'2024-02-10T12:00',recordBasis:'legal-clock',dayBoundary:'compare',calculationBasis:'standard-beijing'});
  for(const c of r.candidates)for(const p of c.chart.palaces){assert.equal(p.mutagen,undefined);assert.equal(p.score,undefined);}
});
test('逐宫辅星白话只读取所选盘面的同宫辅星，十四种都有已登记说明',()=>{
  const result=buildZiweiChart({wallTime:'2024-02-10T12:00',recordBasis:'legal-clock',dayBoundary:'compare',calculationBasis:'standard-beijing'}),chart=result.candidates[0].chart;
  const seen=[];
  for(const p of chart.palaces){
    const reading=readZiweiPalace(chart,p.branchIndex);assert.equal(reading.supportAvailable,true);
    assert.deepEqual(reading.supportNotes.map(s=>[s.name,s.branch,s.ruleId]),p.supportStars.map(s=>[s.name,s.branch,s.ruleId]));
    for(const note of reading.supportNotes){assert.ok(note.text&&!note.text.includes('暂无'));assert.ok(reading.supportFact.includes(note.name));seen.push(note.name);}
    assert.equal(reading.supportSource.url,'https://docs.iztro.com/learn/minor-star');
  }
  assert.equal(new Set(seen).size,14);
});
test('只含主星的旧结构不补造辅星，候选换年分别保留各自年支',()=>{
  const legacy=buildZiweiMajor({lunarMonth:1,monthKind:'regular',hours:[0],yearStem:'甲',lunarDay:1}).candidates[0];
  const reading=readZiweiPalace(legacy,legacy.palaces[0].branchIndex);
  assert.equal(reading.supportAvailable,false);assert.deepEqual(reading.supportNotes,[]);assert.equal(reading.supportFact,null);assert.equal(reading.supportSource,null);
  const result=buildZiweiChart({wallTime:'2024-02-09T23:30',recordBasis:'legal-clock',dayBoundary:'compare',calculationBasis:'standard-beijing'});
  assert.deepEqual(result.candidates.map(c=>c.support.input.yearBranch),['卯','辰']);
  assert.deepEqual(result.candidates.map(c=>c.chart.supportStars.find(s=>s.name==='天马').branch),['巳','寅']);
});
