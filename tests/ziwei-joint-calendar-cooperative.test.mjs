import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildZiweiJointCalendar} from '../src/ziweiJointCalendar.js';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
const make=extra=>buildProfessionalChart({date:'1990-06-15',time:'23:30',gender:'男',recordBasis:'standard-beijing',dayBoundary:'compare',calculationBasis:'standard-beijing',...extra});
const engine=createRequire(import.meta.url)('iztro/lib/astro/astro.js');

test('共同年历在首位候选的年内就能响应取消，不继续算完全年',async()=>{
 const p=make(),original=engine.withOptions;let queries=0;
 engine.withOptions=(...args)=>{const c=original(...args),h=c.horoscope;c.horoscope=(...qs)=>{queries++;return h.apply(c,qs);};return c;};
 try{const r=await buildZiweiJointCalendar(p,'career',2024,12,{yieldControl:()=>Promise.resolve(),shouldCancel:()=>queries>=9});assert.equal(r.status,'cancelled');assert.deepEqual(r.segments,[]);assert.ok(queries<=9,'should stop inside the candidate calendar; actual queries: '+queries);}finally{engine.withOptions=original;}
});

const baseline=JSON.parse(readFileSync(new URL('./fixtures/ziwei-joint-calendar-1.217.1.json',import.meta.url),'utf8'));
const packetFor=spec=>{const p=buildProfessionalChart({...baseline.syntheticBase,...spec.extra});if(spec.missingDecades)delete p.candidates[1].decades;return p;};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const immediate={yieldControl:()=>Promise.resolve()};

test('三组共同年历完整输出保持一致，含不同换日、闰月及四化配置和单份待核',async()=>{
 for(const {spec,segments,sha256}of baseline.records){const p=packetFor(spec),before=JSON.stringify(p),r=await buildZiweiJointCalendar(p,spec.topicId,spec.year,spec.timeIndex,immediate);assert.equal(r.segments.length,segments);
  for(const c of p.candidates){
   const first=r.segments.find(s=>s.states.some(v=>v.candidateId===c.id&&v.available));
   const expected=spec.timeIndex<c.options.timeIndex?'2024-12-31':c.options.dateStr;
   assert.equal(first.start,expected);
  }
  assert.equal(hash(r),sha256);assert.equal(JSON.stringify(p),before);}
});

test('请求开始后整组候选或原位资料改变，不进入这一轮部分日段或部分资料对照',async()=>{
 const {spec,sha256}=baseline.records[0],p=packetFor(spec);let edited=false;
 const r=await buildZiweiJointCalendar(p,spec.topicId,spec.year,spec.timeIndex,{...immediate,onProgress:()=>{if(!edited){edited=true;p.candidates.reverse();p.candidates[0].time.policyLabel='后续编辑';p.candidates[0].options.config.horoscopeDivide='exact';delete p.candidates[1].decades;}}});
 assert.equal(hash(r),sha256);assert.notDeepEqual(r.candidates.map(c=>c.id),p.candidates.map(c=>c.id));
 const fresh=await buildZiweiJointCalendar(p,spec.topicId,spec.year,spec.timeIndex,immediate);assert.notEqual(hash(fresh),sha256);
});

test('只有日历事实相同才在本次请求内复用，候选身份和后续来源阅读仍独立',async()=>{
 const p=make(),c=p.candidates[0],same={candidates:[c,{...c,id:'same-calendar-independent-id'}]},original=engine.withOptions;let natal=0;
 engine.withOptions=(...args)=>{natal++;return original(...args);};
 try{
  let stopped=false;const r=await buildZiweiJointCalendar(same,'career',2024,0,{...immediate,shouldCancel:()=>stopped,onProgress:p=>{if(p.phase==='calendars'&&p.done===2)stopped=true;}});assert.equal(r.status,'cancelled');assert.equal(natal,1);
  stopped=false;natal=0;await buildZiweiJointCalendar(p,'career',2024,0,{...immediate,shouldCancel:()=>stopped,onProgress:p=>{if(p.phase==='calendars'&&p.done===2)stopped=true;}});assert.equal(natal,2);
 }finally{engine.withOptions=original;}
});

test('首次已取消不排本命，进度回调异常不伪装成某份资料缺失',async()=>{
 const p=make(),original=engine.withOptions;let calls=0;
 engine.withOptions=(...args)=>{calls++;return original(...args);};try{
  const r=await buildZiweiJointCalendar(p,'career',2024,0,{...immediate,shouldCancel:()=>true});assert.deepEqual(r,{status:'cancelled',segments:[]});assert.equal(calls,0);
  await assert.rejects(buildZiweiJointCalendar(p,'career',2024,0,{...immediate,onProgress:p=>{if(p.phase==='calendar-boundaries')throw new Error('合成界面进度错误');}}),/合成界面进度错误/);
 }finally{engine.withOptions=original;}
});
