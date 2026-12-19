import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,buildQimenPlate,makeQimenReport,PALACES,RING} from '../src/qimen.js';
import {analyzeQimenTiming} from '../src/qimenTiming.js';
import {analyzeTimingScale} from '../src/qimenTimingScale.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};

const form={asker:'单位方向界面测试',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',questions:'何时获得这份工作？\n能否取得这份工作？\n何时收到书面录用？',deadline:'1996-06-30',success:'只核应期方向，不作预测'};
const report=()=>makeQimenReport(castQimen('1996-06-06T10:00'),form);

test('手录内外盘表：阳遁一八三四为内、阴遁反转，不由主机时间或期限决定',()=>{
 const roles=RING.map(n=>({id:'p'+n,label:PALACES[n].name,palace:n,palaceName:PALACES[n].name}));
 for(const dun of ['阳','阴']){
  const c=buildQimenPlate({ju:1,dun,hourGz:'乙丑'}),before=JSON.stringify(c),t=analyzeQimenTiming(c,roles,'2026-12-31');
  for(const o of t.scale.objects){const inner=(dun==='阳'?[1,8,3,4]:[9,2,7,6]).includes(o.palace);assert.equal(o.region,inner?'内盘':'外盘');assert.equal(o.direction,inner?'near-fast':'far-slow');assert.deepEqual(o.possibleUnits,inner?['日','时']:['年','月']);}
  assert.equal(JSON.stringify(c),before);assert.equal(t.scale.selectedRole,null);assert.equal(t.scale.selectedUnit,null);
 }
});

test('实际甲戌日盘：本人外盘慢向、工作内盘快向、九星反吟快向并存，不以二对一选日时',()=>{
 const r=report(),s=r.modernStudy.timing.scale,self=s.objects.find(x=>x.roleId==='self'),work=s.objects.find(x=>x.roleId==='work');
 assert.equal(self.palace,9);assert.equal(work.palace,1);assert.deepEqual(self.opposition,['fanyin']);assert.deepEqual(work.agreement,['fanyin']);assert.equal(s.status,'方向并存');
 assert.equal(s.selectedUnit,null);assert.equal(s.selectedRole,null);assert.equal(r.modernStudy.timing.unit,null);assert.equal(r.modernStudy.timing.computedDate,null);
 assert.deepEqual(s.source.printedPages,[146,148]);assert.deepEqual(s.source.pdfPages,[164,166]);assert.match(s.summary,/不能按条数/);
});

test('同宫角色及星门同类伏吟归组，不累计为独立票；方向同向也不直接选单位',()=>{
 // Keep a valid deadline for this 2026 chart, separate from the 1996 example.
 const c=castQimen('2026-01-01T18:00'),same=makeQimenReport(c,{...form,category:'合作',methodCase:'joint-business',deadline:'2026-12-31'}).modernStudy.timing.scale;
 assert(same.palaceGroups.some(p=>p.roles.includes('我方')&&p.roles.includes('合伙方')));
 const grouped=analyzeTimingScale({starFuyin:true,doorFuyin:true,starFanyin:false,doorFanyin:false},[{roleId:'a',role:'我方',palace:6,palaceName:'乾六',region:'外盘'}]);
 assert.equal(grouped.structures.length,1);assert.deepEqual(grouped.structures[0].layers,['九星','八门']);assert.equal(grouped.objects[0].status,'方向同向');assert.equal(grouped.status,'仅有方向信息');assert.equal(grouped.selectedUnit,null);assert.match(grouped.summary,/仍不能/);
});

test('1080局方向依据不修改盘面，星门伏反吟始终分别检查，任何方向组合都不自动配日期',()=>{
 const roles=RING.map(n=>({id:'p'+n,label:PALACES[n].name,palace:n,palaceName:PALACES[n].name}));
 for(const f of external.fixtures){
  const c=buildQimenPlate(f.expected),before=JSON.stringify(c),t=analyzeQimenTiming(c,roles,'2027-01-01'),s=t.scale;
  assert.equal(JSON.stringify(c),before);assert.equal(s.objects.length,8);assert.equal(s.selectedUnit,null);assert.equal(s.selectedRole,null);assert.equal(t.computedDate,null);
  for(const [suffix,id] of [['Fuyin','fuyin'],['Fanyin','fanyin']]){const g=s.structures.find(x=>x.id===id);assert.equal(!!g,!!(c['star'+suffix]||c['door'+suffix]));if(g){assert.equal(g.layers.includes('九星'),!!c['star'+suffix]);assert.equal(g.layers.includes('八门'),!!c['door'+suffix]);}}
 }
});

test('期限只改变窗口，不改变单位方向；无角色时不擅自将值符或时干当成本题对象',()=>{
 const c=castQimen('1996-06-06T10:00'),a=analyzeQimenTiming(c,[],'1996-06-30'),b=analyzeQimenTiming(c,[],'2036-12-31');
 assert.deepEqual(a.scale,b.scale);assert.notEqual(a.window,b.window);assert.deepEqual(a.scale.objects,[]);assert.equal(a.scale.selectedRole,null);
});

test('逐题保存：时间问题含方向依据，纯结果问题不附应期，未核书面环节不借分类方向代答',()=>{
 const r=report();assert(r.questions[0].reasoning.timing.scale);assert.equal(r.questions[1].reasoning.timing,null);
 const stage=r.questions[2].reasoning.timing;assert.equal(stage.scale,undefined);assert.match(stage.scopeWarning,/书面/);assert(stage.gates.some(x=>x.id==='TIMING-QUESTION-SCOPE'));
 const debt=makeQimenReport(castQimen('1995-09-12T07:30'),{...form,category:'回款',methodCase:'debt-collection',questions:'这笔工程款何时到账？'}).questions[0].reasoning;
 assert.equal(debt.evidence.length,0);assert.equal(debt.timing.scale,undefined);assert.match(debt.timing.scopeWarning,/借贷债务/);
 r.modernStudy.timing.scale.objects[0].fact='changed';assert.notEqual(r.questions[0].reasoning.timing.scale.objects[0].fact,'changed');
});

test('方向快照导出和防篡改；旧报告缺字段不补算，遮蔽包不带本报告单位方向分析',async()=>{
 const r=report(),md=qimenMarkdown(r);assert.match(md,/应期单位方向依据：/);assert.match(md,/求职本人在离九宫，阳遁外盘/);assert.match(md,/正文146、148页 \/ PDF164、166页/);
 const old=structuredClone(r);old.reportVersion='GY-QM-REPORT-0.2.9';delete old.modernStudy.timing.scale;for(const q of old.questions)if(q.reasoning?.timing)delete q.reasoning.timing.scale;
 assert.doesNotMatch(qimenMarkdown(old),/应期单位方向依据：|GY-QM-TIMING-SCALE/);
 const sealed=await sealQimenRecord({id:'timing-scale-test',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}}),packet=await buildResultMaskedPacket([sealed]);
 assert.doesNotMatch(JSON.stringify(packet),/GY-QM-TIMING-SCALE|求职本人在离九宫，阳遁外盘/);
 sealed.report.modernStudy.timing.scale.objects[0].possibleUnits=['日'];assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
