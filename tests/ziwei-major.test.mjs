import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arrangeZiweiMajorStars,buildZiweiMajor,locateZiweiMajor,stemForZiweiLunarYear,ziweiFiveElement,ziweiPalaceStems} from '../src/ziweiMajor.js';
const reference=JSON.parse(readFileSync(new URL('./fixtures/ziwei-major-reference.json',import.meta.url)));
test('十四主星：150组生日与五行局，对照独立软件冻结样本',()=>{
  assert.equal(reference.starts.length,150);
  for(const item of reference.starts){
    const position=locateZiweiMajor(item.day,item.bureau);
    assert.equal(position.branch,item.ziwei,JSON.stringify(item));
    assert.equal(position.tianfu,item.tianfu);
    assert.deepEqual(Object.fromEntries(arrangeZiweiMajorStars(position.branchIndex).map(s=>[s.name,s.branch])),item.stars);
  }
});
test('宫干：十年干×十二时辰，含子丑跨天干循环',()=>{
  assert.equal(reference.palaceStems.length,120);
  for(const item of reference.palaceStems){
    const result=buildZiweiMajor({lunarMonth:1,monthKind:'regular',hours:[item.hour],yearStem:item.yearStem,lunarDay:1});
    const chart=result.candidates[0];
    assert.equal(chart.life,item.life);assert.equal(chart.body,item.body);
    assert.equal(chart.palaces.find(p=>p.name==='命宫').stem,item.stem);
  }
  assert.equal(ziweiPalaceStems('甲')[0].stem,'丙');
  assert.equal(ziweiPalaceStems('甲')[1].stem,'丁');
});
test('六十甲子纳音五行局与独立软件逐一对照',()=>{
  assert.equal(reference.bureaus.length,60);
  for(const item of reference.bureaus)assert.equal(ziweiFiveElement(item.stem,item.branch).label,item.label);
});
test('书中算例与寅申轴：不把天府误作固定对宫',()=>{
  assert.equal(locateZiweiMajor(22,3).branch,'亥');
  assert.equal(locateZiweiMajor(20,5).branch,'巳');
  assert.equal(locateZiweiMajor(3,6).branch,'亥');
  assert.equal(ziweiFiveElement('辛','卯').value,3);
  assert.equal(ziweiFiveElement('丙','申').value,6);
  assert.equal(locateZiweiMajor(2,2).tianfu,'寅');
  const chart=buildZiweiMajor({lunarMonth:1,monthKind:'regular',hours:[0],yearStem:'甲',lunarDay:1}).candidates[0];
  assert.equal(chart.fiveElement.label,'火六局');
  assert.deepEqual(Object.fromEntries(chart.majorStars.map(s=>[s.name,s.branch])),{紫微:'酉',天机:'申',太阳:'午',武曲:'巳',天同:'辰',廉贞:'丑',天府:'未',太阴:'申',贪狼:'酉',巨门:'戌',天相:'亥',天梁:'子',七杀:'丑',破军:'巳'});
});
test('闰月暂缓、不匹配的年份及非法日期不能生成假命盘',()=>{
  const input={lunarMonth:1,monthKind:'regular',hours:[0],yearStem:'甲',lunarDay:1};
  assert.equal(buildZiweiMajor({...input,monthKind:'leap'}).candidates.length,0);
  assert.equal(buildZiweiMajor(input).formalEligible,false);
  assert.throws(()=>buildZiweiMajor({...input,lunarDay:31}));
  assert.throws(()=>buildZiweiMajor({...input,yearBasis:'candidate-lunar-year',lunarYear:2023}));
  assert.throws(()=>ziweiFiveElement('甲','丑'));
  assert.equal(stemForZiweiLunarYear(2024),'甲');
});
