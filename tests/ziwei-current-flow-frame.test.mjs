import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {reviewZiweiCurrentFlowFrame} from '../src/ziweiCurrentFlowFrame.js';
import {reviewWangTiming} from '../src/ziweiWangTiming.js';
import {reviewFeixingTiming} from '../src/ziweiFeixingTiming.js';
import {reviewZiweiFlowMethods} from '../src/ziweiFlowMethodReview.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],date='2026-12-02',q={date,timeIndex:0};
const facet=(r,key)=>r.facets.find(f=>f.key===key),software=(r,key)=>facet(r,key).values.find(v=>v.id==='software');
const value=(r,key,id)=>facet(r,key).values.find(v=>v.id===id);
const replacements=c=>[['monthly',professionalPeriods(c,'2026-11-01',0).monthly],['daily',professionalPeriods(c,'2026-12-03',0).daily],['hourly',professionalPeriods(c,date,1).hourly]];

test('当前月日时软件框架按十三时辰及两种换日核对，输入与星曜清单保持原样',()=>{
 for(const dayBoundary of ['midnight','zi-start']){const c=candidate({dayBoundary});for(let hour=0;hour<13;hour++){const p=professionalPeriods(c,date,hour),before=JSON.stringify([c,p]),r=reviewZiweiCurrentFlowFrame(c,date,hour,p);assert.equal(r.status,'ready');assert.ok(Object.values(r.layers).every(r=>r.status==='ready'));assert.equal(JSON.stringify([c,p]),before);}}
});

test('另一月、另一日及另一时辰的完整结果不能伪装成当前层，只暂停不对应的层',()=>{
 const c=candidate();for(const [key,old] of replacements(c)){
  const p=professionalPeriods(c,date,0);assert.notEqual(old.index,p[key].index);p[key]=old;const before=JSON.stringify(p),r=reviewZiweiCurrentFlowFrame(c,date,0,p);
  assert.equal(r.status,'partial');assert.equal(r.layers[key].status,'held');assert.match(r.layers[key].reason,/与当前候选、日期及时辰不对应/);assert.ok(Object.entries(r.layers).filter(([k])=>k!==key).every(([,v])=>v.status==='ready'));assert.equal(JSON.stringify(p),before);
 }
});

test('旧层不能进入两份文献的软件对照，独立文献公式与真实差异仍保留',()=>{
 const c=candidate(),fresh=professionalPeriods(c,date,0),original=reviewZiweiFlowMethods(c,fresh,q),wang=reviewWangTiming(c,date,0,fresh),zhang=reviewFeixingTiming(c,date,0,fresh);
 for(const [key,old] of replacements(c)){
  const p=professionalPeriods(c,date,0);p[key]=old;const w=reviewWangTiming(c,date,0,p),z=reviewFeixingTiming(c,date,0,p),r=reviewZiweiFlowMethods(c,p,q),wr=w.rows.find(r=>r.key===key),zr=z.rows.find(r=>r.key===key);
  assert.equal(wr.softwareStatus,'held');assert.equal(wr.softwareBranch,null);assert.equal(wr.agrees,null);assert.equal(wr.branch,wang.rows.find(r=>r.key===key).branch);
  assert.equal(zr.softwareStatus,'held');assert.equal(zr.softwareLanding,null);assert.equal(zr.agrees,null);assert.equal(zr.referenceStatus,'ready');assert.deepEqual(zr.referenceLanding,zhang.rows.find(r=>r.key===key).referenceLanding);
  assert.equal(software(r,key).status,'held');assert.match(software(r,key).text,/不把旧结果当作文献公式冲突/);assert.deepEqual(value(r,key,'zhang-reference').position,value(original,key,'zhang-reference').position);
  const known=facet(r,key).values.filter(v=>v.status==='ready');assert.equal(facet(r,key).hasDifferences,new Set(known.map(v=>v.position.branchIndex)).size>1);
 }
});

test('改动宫名或干支同样需要暂停，不能只凭合法的命宫索引认定层次有效',()=>{
 const c=candidate();for(const key of ['monthly','daily','hourly'])for(const change of [p=>p.heavenlyStem=p.heavenlyStem==='甲'?'乙':'甲',p=>p.earthlyBranch=p.earthlyBranch==='子'?'丑':'子',p=>p.palaceNames=[...p.palaceNames.slice(1),p.palaceNames[0]],p=>p.name='本命']){
  const p=professionalPeriods(c,date);change(p[key]);assert.equal(reviewZiweiCurrentFlowFrame(c,date,0,p).layers[key].status,'held');assert.equal(software(reviewZiweiFlowMethods(c,p,q),key).status,'held');
 }
});

test('缺层只暂停本层，陈旧查询或虚岁则暂停整组，非法资料不产生半份有效结果',()=>{
 const c=candidate();for(const key of ['monthly','daily','hourly']){const p=professionalPeriods(c,date);delete p[key];const r=reviewZiweiCurrentFlowFrame(c,date,0,p);assert.equal(r.layers[key].status,'held');assert.ok(Object.entries(r.layers).filter(([k])=>k!==key).every(([,v])=>v.status==='ready'));}
 for(const change of [p=>p.solarDate='2026-12-01',p=>p.age.nominalAge++]){const p=professionalPeriods(c,date);change(p);assert.ok(Object.values(reviewZiweiCurrentFlowFrame(c,date,0,p).layers).every(v=>v.status==='held'));}
 for(const [a,d,h,p] of [[null,date,0,null],[c,'2026-02-30',0,professionalPeriods(c,date)],[c,date,13,professionalPeriods(c,date)]]){const r=reviewZiweiCurrentFlowFrame(a,d,h,p);assert.equal(r.status,'held');assert.ok(Object.values(r.layers).every(v=>v.status==='held'));}
});

test('春节晚子按当前换日核对软件组，旧换日结果暂停但独立网页与讲义仍按当前采用日计算',()=>{
 const current=candidate(),forward=candidate({dayBoundary:'zi-start'}),date='2024-02-09',old=professionalPeriods(current,date,12),r=reviewZiweiFlowMethods(forward,old,{date,timeIndex:12});
 assert.equal(reviewZiweiCurrentFlowFrame(forward,date,12,old).status,'held');assert.ok(r.facets.every(f=>f.values.find(v=>v.id==='software').status==='held'));assert.equal(r.query.effectiveDate,'2024-02-10');assert.ok(r.facets.every(f=>f.values.find(v=>v.id==='zhang-reference').status==='ready'));assert.equal(value(r,'hourly','wang-lecture-hourly').status,'ready');
 assert.equal(reviewZiweiCurrentFlowFrame(forward,date,12,professionalPeriods(forward,date,12)).status,'ready');
});

test('普通日虚岁相同的旧采用日也暂停软件对照，不取消独立文献公式',()=>{
 const c=candidate({dayBoundary:'zi-start'}),date='2025-07-01',old=professionalPeriods(c,date,0),fresh=professionalPeriods(c,date,12),before=JSON.stringify([c,old]);
 assert.equal(old.age.nominalAge,fresh.age.nominalAge);const r=reviewZiweiFlowMethods(c,old,{date,timeIndex:12});
 const frame=reviewZiweiCurrentFlowFrame(c,date,12,old);assert.equal(frame.status,'held');assert.match(frame.reason,/农历日期.*采用日.*不对应/);
 assert.ok(r.facets.every(f=>f.values.find(v=>v.id==='software').status==='held'));assert.equal(r.query.effectiveDate,'2025-07-02');
 assert.ok(r.facets.every(f=>f.values.find(v=>v.id==='zhang-reference').status==='ready'));assert.equal(value(r,'hourly','wang-lecture-hourly').status,'ready');
 assert.equal(reviewZiweiCurrentFlowFrame(c,date,12,fresh).status,'ready');assert.equal(JSON.stringify([c,old]),before);
});

test('交友与仆役的等义宫名不制造陈旧差异，核对范围不把星曜清单当作已核',()=>{
 const c=candidate(),p=professionalPeriods(c,date);for(const key of ['monthly','daily','hourly']){p[key].palaceNames=p[key].palaceNames.map(n=>n==='仆役'?'交友':n);p[key].stars=[];}
 const r=reviewZiweiCurrentFlowFrame(c,date,0,p);assert.equal(r.status,'ready');assert.match(r.boundary,/未核星曜清单、四化/);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});

test('闰月文献位置暂停时仍须复核软件层，不能因为只剩一份对照就接受旧流时',()=>{
 const c=candidate(),date='2023-04-06',p=professionalPeriods(c,date,0);p.hourly=professionalPeriods(c,date,1).hourly;const r=reviewZiweiFlowMethods(c,p,{date,timeIndex:0});
 assert.equal(value(r,'hourly','wang-reference').status,'held');assert.equal(value(r,'hourly','zhang-reference').status,'held');assert.equal(software(r,'hourly').status,'held');assert.equal(value(r,'hourly','wang-lecture-hourly').status,'ready');assert.equal(facet(r,'hourly').hasDifferences,false);assert.equal(r.eventMergeStatus,'held');
});

test('主题依据中的陈旧软件对照一并暂停，原始资料不被重算结果覆盖',()=>{
 const c=candidate(),p=professionalPeriods(c,date);p.monthly=professionalPeriods(c,'2026-11-01').monthly;const before=JSON.stringify([c,p]),r=buildTopicReading(c,'study',p,q);
 assert.equal(software(r.flowMethodReview,'monthly').status,'held');assert.equal(value(r.flowMethodReview,'monthly','wang-reference').status,'ready');assert.equal(value(r.flowMethodReview,'monthly','zhang-reference').status,'ready');assert.equal(facet(r.flowMethodReview,'monthly').hasDifferences,false);
 assert.equal(r.sourceReview.findings.find(f=>f.id==='source:wang:timing:monthly').status,'held');assert.equal(r.sourceReview.findings.find(f=>f.id==='source:feixing:timing:monthly').status,'held');assert.equal(r.sourceReview.findings.find(f=>f.id==='source:feixing:timing:daily').status,'ready');assert.equal(JSON.stringify([c,p]),before);
});
