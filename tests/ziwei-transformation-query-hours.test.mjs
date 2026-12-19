import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewZiweiTransformationScopes} from '../src/ziweiTransformationScopes.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const date='2028-06-15',layer=(r,key)=>r.layers.find(l=>l.key===key);
const read=(c,date,timeIndex,p=professionalPeriods(c,date,timeIndex))=>reviewZiweiTransformationScopes(c,p,{date,timeIndex});

test('十三个钟表时段的日时层各自核对实际天干、四化及本命原位，保留当前配置',()=>{
 for(const transformationTable of ['software','transcription']){
  const c=candidate({transformationTable}),before=JSON.stringify(c.options);
  for(let hour=0;hour<=12;hour++){
   const p=professionalPeriods(c,date,hour),snapshot=JSON.stringify(p),r=read(c,date,hour,p);
   assert.ok(r.queryHour?.endsWith('时'));assert.equal(r.queryTimeIndex,hour);
   for(const key of ['daily','hourly']){
    const l=layer(r,key);assert.ok(l);assert.equal(l.stem,p[key].heavenlyStem);assert.equal(l.frameOrigin,'current-software');assert.match(l.scopeNote,/不代表/);
    assert.equal(l.rows.length,4);l.rows.forEach((row,i)=>{const active=row.values.find(v=>v.id==='active');assert.equal(active.status,'ready');assert.equal(active.star,p[key].mutagen[i]);assert.ok(active.position.palace);});
   }
   assert.equal(r.eventMergeStatus,'held');assert.equal(JSON.stringify(p),snapshot);
  }
  assert.equal(JSON.stringify(c.options),before);
 }
});

test('旧查询时辰只暂停不对应的流时层，日月年与本命仍独立核对',()=>{
 const c=candidate(),old=professionalPeriods(c,date,0),r=read(c,date,1,old);
 assert.equal(layer(r,'hourly').status,'held');assert.match(layer(r,'hourly').reason,/查询/);
 for(const key of ['origin','daily','monthly','yearly'])assert.ok(layer(r,key).rows.length);
 assert.equal(r.queryHour,'丑时');
});

test('另一日结果不能只凭同月同岁借用；晚子两种换日按各自采用日核对',()=>{
 for(const dayBoundary of ['midnight','zi-start']){
  const c=candidate({dayBoundary}),r=read(c,date,12);
  assert.equal(r.queryHour,'晚子时');assert.equal(r.effectiveDate,dayBoundary==='zi-start'?'2028-06-16':date);
  assert.ok(layer(r,'daily').rows.length);assert.ok(layer(r,'hourly').rows.length);
  const stale=read(c,date,12,professionalPeriods(c,'2028-06-14',12));
  assert.equal(layer(stale,'daily').status,'held');assert.equal(layer(stale,'hourly').status,'held');assert.ok(layer(stale,'origin').rows.length);
 }
});

test('坏日时层或实际四化不符各自暂缓，不借参考表修复当前软件结果',()=>{
 const c=candidate();
 for(const key of ['daily','hourly']){
  const p=professionalPeriods(c,date,0);p[key].palaceNames=[];
  assert.equal(layer(read(c,date,0,p),key).status,'held');
  const other=key==='daily'?'hourly':'daily';assert.ok(layer(read(c,date,0,p),other).rows.length);
  const broken=professionalPeriods(c,date,0);broken[key].mutagen[2]='不存在的承化星';
  const l=layer(read(c,date,0,broken),key);assert.equal(l.status,'partial');
  for(const row of l.rows){assert.equal(row.values[0].status,'held');assert.equal(row.values[1].status,'ready');assert.equal(row.values[2].status,'ready');}
 }
});

test('缺少有效时辰或越过2100年的晚子，不继续比较旧日时层',()=>{
 const c=candidate({dayBoundary:'zi-start'}),p=professionalPeriods(c,date);
 for(const q of [{date,timeIndex:13},{date},{date:'2099-12-31',timeIndex:12}]){
  const r=reviewZiweiTransformationScopes(c,p,q);assert.equal(layer(r,'daily').status,'held');assert.equal(layer(r,'hourly').status,'held');assert.ok(layer(r,'origin').rows.length);assert.equal(r.queryHour,null);
 }
});
