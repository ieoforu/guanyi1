import test from 'node:test';
import assert from 'node:assert/strict';
import {buildZiweiBase,ZIWEI_BRANCH_POSITIONS,ZIWEI_BRANCHES} from '../src/ziweiBase.js';
import {ZIWEI_BASE_RULES,ZIWEI_RESEARCH_SOURCES} from '../src/data/ziweiResearch.js';
import {reviewZiweiRule} from '../src/ziweiRuleReview.js';
const base=(month,hours)=>buildZiweiBase({lunarMonth:month,monthKind:'regular',hours});

test('原文三个正月例分别复现，起点计数不多移一宫',()=>{
  const fixtures=[{hour:0,life:'寅',body:'寅'},{hour:1,life:'丑',body:'卯'},{hour:2,life:'子',body:'辰'}];
  for(const f of fixtures){const c=base(1,[f.hour]).candidates[0];assert.equal(c.life,f.life);assert.equal(c.body,f.body);assert.equal(c.steps.length,4);}
});
test('子、亥及年末月份跨界回绕不产生负下标或第十三宫',()=>{
  const a=base(1,[11]).candidates[0];assert.equal(a.life,'卯');assert.equal(a.body,'丑');
  const b=base(12,[0]).candidates[0];assert.equal(b.life,'丑');assert.equal(b.body,'丑');
  const c=base(12,[11]).candidates[0];assert.equal(c.life,'寅');assert.equal(c.body,'子');
});
test('十二宫从命宫沿地支逆布，身宫叠宫不改变十二宫顺序',()=>{
  const c=base(1,[0]).candidates[0];
  assert.deepEqual(c.palaces.map(p=>[p.name,p.branch]),[['命宫','寅'],['兄弟','丑'],['夫妻','子'],['子女','亥'],['财帛','戌'],['疾厄','酉'],['迁移','申'],['交友','未'],['官禄','午'],['田宅','巳'],['福德','辰'],['父母','卯']]);
  assert.equal(c.bodyPalace,'命宫');assert.equal(c.palaces.filter(p=>p.isBody).length,1);
});
test('全部144组普通月份与时辰均覆盖十二个不同地支，命身标记唯一',()=>{
  const possibleBody=new Set();
  for(let month=1;month<=12;month++)for(let hour=0;hour<12;hour++){
    const r=base(month,[hour]),c=r.candidates[0];
    assert.equal(c.palaces.length,12);assert.equal(new Set(c.palaces.map(p=>p.branch)).size,12);
    assert.equal(c.palaces.filter(p=>p.isBody).length,1);assert.equal(c.palaces.find(p=>p.name==='命宫').branch,c.life);
    assert.equal(c.palaces.find(p=>p.isBody).branch,c.body);possibleBody.add(c.bodyPalace);
    assert.equal(r.formalEligible,false);assert.ok(r.audit.every(a=>!a.formalEligible));
    assert.ok(c.steps.every(s=>ZIWEI_BASE_RULES.some(rule=>rule.id===s.ruleId)));
  }
  assert.deepEqual([...possibleBody].sort(),['命宫','夫妻','官禄','福德','财帛','迁移'].sort());
});
test('六月卯、辰保留两个不同候选，不择优、不平均，也不生成概率或预测',()=>{
  const r=base(6,[4,3,3]);assert.equal(r.status,'research-candidates');
  assert.deepEqual(r.candidates.map(c=>[c.hour,c.life,c.body,c.bodyPalace]),[['卯','辰','戌','迁移'],['辰','卯','亥','财帛']]);
  assert.equal(r.differences.length,12);assert.match(r.uncertainty,/不能按候选个数换算概率/);
  for(const c of r.candidates){assert.equal('probability' in c,false);assert.equal('prediction' in c,false);assert.equal('stars' in c,false);}
  assert.ok(r.audit.every(a=>a.state==='needs-information'));
});
test('时辰完全不明时保留十二候选，计算不修改原输入',()=>{
  const input=Object.freeze({lunarMonth:7,monthKind:'regular',hours:Object.freeze([11,0,10,1,9,2,8,3,7,4,6,5])});
  const r=buildZiweiBase(input);assert.equal(r.candidates.length,12);assert.equal(new Set(r.candidates.map(c=>c.life)).size,12);
  assert.equal(input.hours[0],11);assert.deepEqual(r.input.hours,[0,1,2,3,4,5,6,7,8,9,10,11]);
});
test('闰月和未确认闰月均暂停，分别记录条件不成立与条件缺失',()=>{
  const leap=buildZiweiBase({lunarMonth:2,monthKind:'leap',hours:[0]});
  assert.equal(leap.status,'held');assert.deepEqual(leap.candidates,[]);assert.match(leap.reason,/闰月/);assert.ok(leap.audit.every(a=>a.state==='condition-failed'));
  const unknown=buildZiweiBase({lunarMonth:2,monthKind:'unknown',hours:[0]});
  assert.equal(unknown.status,'held');assert.deepEqual(unknown.candidates,[]);assert.ok(unknown.audit.every(a=>a.state==='needs-information'));
});
test('空时辰、非法数值和未声明月份性质均明确拒绝',()=>{
  for(const input of [null,{lunarMonth:0,monthKind:'regular',hours:[0]},{lunarMonth:13,monthKind:'regular',hours:[0]},{lunarMonth:'1',monthKind:'regular',hours:[0]},{lunarMonth:1,monthKind:'regular',hours:[]},{lunarMonth:1,monthKind:'regular',hours:[12]},{lunarMonth:1,monthKind:'regular',hours:[1.5]},{lunarMonth:1,monthKind:'regular',hours:['0']},{lunarMonth:1,hours:[0]}])assert.throws(()=>buildZiweiBase(input));
});
test('固定地支图框没有重叠，四角与子丑位置符合声明的显示方位',()=>{
  assert.equal(new Set(ZIWEI_BRANCH_POSITIONS.map(p=>p.join(','))).size,12);
  const position=branch=>ZIWEI_BRANCH_POSITIONS[ZIWEI_BRANCHES.indexOf(branch)];
  assert.deepEqual(position('巳'),[1,1]);assert.deepEqual(position('申'),[1,4]);assert.deepEqual(position('寅'),[4,1]);assert.deepEqual(position('亥'),[4,4]);assert.deepEqual(position('子'),[4,3]);assert.deepEqual(position('丑'),[4,2]);
});
test('规则审核区分未知、明确不成立、停用、跨体系与跨范围',()=>{
  const rule=ZIWEI_BASE_RULES[0],context={method:rule.method,scope:rule.scope,facts:{lunarMonthConfirmed:true,regularMonth:true,hourBranchConfirmed:true}};
  assert.equal(reviewZiweiRule(null,context).state,'unknown-rule');
  assert.equal(reviewZiweiRule(rule,{...context,method:'feixing'},ZIWEI_RESEARCH_SOURCES).state,'method-mismatch');
  assert.equal(reviewZiweiRule(rule,{...context,scope:'annual-event'},ZIWEI_RESEARCH_SOURCES).state,'scope-mismatch');
  assert.equal(reviewZiweiRule({...rule,status:'disabled'},context,ZIWEI_RESEARCH_SOURCES).state,'disabled');
  const missing=reviewZiweiRule(rule,{...context,facts:{lunarMonthConfirmed:true}},ZIWEI_RESEARCH_SOURCES);assert.equal(missing.state,'needs-information');assert.deepEqual(missing.missing,['regularMonth','hourBranchConfirmed']);assert.deepEqual(missing.failed,[]);
  const failed=reviewZiweiRule(rule,{...context,facts:{lunarMonthConfirmed:true,regularMonth:false}},ZIWEI_RESEARCH_SOURCES);assert.equal(failed.state,'condition-failed');assert.deepEqual(failed.failed,['regularMonth']);assert.deepEqual(failed.missing,['hourBranchConfirmed']);
});
test('只有书目或转录未核书影的规则无法正式采用；逐条审核不能由整本书状态代替',()=>{
  const rule=ZIWEI_BASE_RULES[0],context={method:rule.method,scope:rule.scope,facts:{lunarMonthConfirmed:true,regularMonth:true,hourBranchConfirmed:true}};
  assert.equal(reviewZiweiRule(rule,context,ZIWEI_RESEARCH_SOURCES).state,'pending-review');
  const source={...ZIWEI_RESEARCH_SOURCES[0],bibliographyVerified:true,facsimileReviewed:true};
  assert.equal(reviewZiweiRule({...rule,status:'approved'},context,[source]).formalEligible,false);
  const reviewed={...rule,status:'approved',review:{transcription:true,facsimile:true,conditions:true,exceptions:true,methodCompatibility:true}};
  assert.equal(reviewZiweiRule(reviewed,context,[source]).formalEligible,true);
  assert.equal(reviewZiweiRule(reviewed,context,[{...source,evidenceKind:'official-bibliography'}]).formalEligible,false);
  assert.equal(reviewZiweiRule({...reviewed,original:''},context,[source]).formalEligible,false);
});
