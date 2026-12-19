import test from 'node:test';import assert from 'node:assert/strict';import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
const input={date:'2000-01-01',time:'00:00',rangeEnd:'2000-01-02T00:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'true-solar',longitude:104.065735,dayBoundary:'compare'};
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
function controlled(){
 const frames=new Map(),timers=new Map();let serial=0;
 const saved={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
 globalThis.requestAnimationFrame=fn=>{const id=++serial;frames.set(id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);globalThis.setTimeout=fn=>{const id=++serial;timers.set(id,fn);return id;};globalThis.clearTimeout=id=>timers.delete(id);
 const f=professionalLifecycle();
 const flush=async map=>{for(const [id,fn] of [...map])if(map.delete(id))fn();await settle();};
 return {...f,frames,timers,flushFrames:()=>flush(frames),flushTimers:()=>flush(timers),async drain(){for(let i=0;i<200;i++){await flush(frames);await flush(timers);if(!f.state.building.value)return;}assert.fail('production build did not finish');},restore(){f.unmount();Object.assign(globalThis,saved);}};
}
test('正式主盘先显示等待，首帧之后才枚举；首批样本可取消且释放排队回调',async()=>{
 const f=controlled(),s=f.state;try{
  s.form.value={...s.form.value,...input};const pending=s.create();assert.equal(s.building.value,true);assert.equal(s.packet.value,null);assert.equal(s.buildProgress.value,'');assert.equal(f.frames.size,1);assert.equal(f.timers.size,0);
  await f.flushFrames();assert.equal(s.buildProgress.value,'');assert.equal(f.timers.size,1);await f.flushTimers();assert.equal(s.buildProgress.value,'已核对时间范围 32/1441');assert.equal(s.packet.value,null);
  s.cancelBuild();assert.equal(f.frames.size,0);assert.equal(f.timers.size,0);assert.equal(s.building.value,false);assert.equal(s.buildProgress.value,'');await pending;assert.equal(s.packet.value,null);assert.equal(s.selectedId.value,'');assert.match(s.notice.value,/已取消/);
 }finally{f.restore();}
});
test('正式范围排盘沿用同一输入及计算规则，完成前不发表部分盘，完成后保留全部待选候选',async()=>{
 const f=controlled(),s=f.state;try{
  s.form.value={...s.form.value,...input};s.question.value='2027年能入职吗？';const submitted={...s.form.value},expected=JSON.stringify(buildProfessionalChart(submitted)),pending=s.create();
  await f.flushFrames();await f.flushTimers();assert.equal(s.packet.value,null);assert.equal(s.selectedId.value,'');await f.drain();await pending;
  assert.equal(JSON.stringify(s.packet.value),expected);assert.equal(s.packet.value.candidates.length,15);assert.equal(s.selectedId.value,'');assert.equal(s.chart.value,undefined);assert.equal(s.question.value,'2027年能入职吗？');assert.equal(s.building.value,false);assert.equal(s.buildProgress.value,'');assert.equal(f.timers.size,0);
 }finally{f.restore();}
});
test('正式单候选完成后自动选择，并以当前查询日期时辰生成真实运限',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  s.periodDate.value='2027-06-15';s.periodTime.value=12;await setProfessionalInput(s,{dayBoundary:'zi-start'});assert.equal(s.building.value,false);assert.equal(s.packet.value.candidates.length,1);assert.equal(s.selectedId.value,s.candidate.value.id);assert.deepEqual(s.periods.value,professionalPeriods(s.candidate.value,'2027-06-15',12));assert.equal(s.isDemo.value,false);
 }finally{unmount();}
});
test('改资料、清空、切到教学示例或卸载均停止进行中的正式排盘，旧盘不会重新出现',async()=>{
 for(const action of ['edit','clear','demo','unmount']){
  const f=controlled(),s=f.state;try{
   s.form.value={...s.form.value,...input};s.question.value='2027年入职吗？';const pending=s.create();await f.flushFrames();await f.flushTimers();
   if(action==='edit')s.form.value.date='2001-02-03';else if(action==='unmount')f.unmount();else s[action]();
   const packet=s.packet.value,notice=s.notice.value;assert.equal(f.frames.size,0);assert.equal(f.timers.size,0);await pending;assert.equal(s.packet.value,packet);assert.equal(s.notice.value,notice);assert.equal(s.building.value,false);assert.equal(s.buildProgress.value,'');
   if(action==='demo'){assert.equal(s.isDemo.value,true);assert.equal(s.candidate.value.options.dateStr,'1990-06-15');}else assert.equal(s.packet.value,null);
   if(action==='clear'){assert.equal(s.form.value.date,'');assert.equal(s.form.value.time,'');assert.equal(s.form.value.gender,'');assert.equal(s.question.value,'');assert.match(s.notice.value,/已清空/);}if(action==='edit')assert.match(s.notice.value,/重新排盘/);
  }finally{f.restore();}
 }
});
test('首帧前重复提交只保留新任务，旧任务结束不清空新任务的忙碌状态或进度',async()=>{
 const f=controlled(),s=f.state;try{
  s.form.value={...s.form.value,...input,time:'12:00',rangeEnd:''};const old=s.create(),fresh=s.create();assert.equal(f.frames.size,1);await old;assert.equal(s.building.value,true);assert.equal(s.packet.value,null);
  await f.flushFrames();await f.flushTimers();assert.equal(s.building.value,true);assert.match(s.buildProgress.value,/时间范围 1\/1/);await f.drain();await fresh;assert.equal(s.packet.value.candidates.length,1);assert.equal(s.isDemo.value,false);
 }finally{f.restore();}
});
test('当前排盘错误与待核记录分别呈现，修正后可恢复；失败不保留上一次命盘',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{
  await setProfessionalInput(s,{gender:''});assert.match(s.error.value,/性别/);assert.equal(s.packet.value,null);assert.equal(s.building.value,false);
  await setProfessionalInput(s,{recordBasis:'unknown'});assert.equal(s.error.value,'');assert.equal(s.packet.value.status,'held');assert.equal(s.chart.value,undefined);
  await setProfessionalInput(s);assert.equal(s.packet.value.status,'ready');assert.equal(s.error.value,'');assert.ok(s.chart.value);
 }finally{unmount();}
});
test('晚到的旧进度、旧失败及卸载后的异常不能覆盖新排盘或变成当前错误',async()=>{
 const jobs=[],buildAsync=(input,options)=>new Promise((resolve,reject)=>jobs.push({input,options,resolve,reject})),{state:s,unmount}=professionalLifecycle({buildAsync});try{
  s.form.value={...s.form.value,...input,time:'12:00',rangeEnd:''};const old=s.create(),fresh=s.create();assert.equal(jobs[0].options.shouldCancel(),true);jobs[1].options.onProgress({phase:'charts',processed:1,total:1});const progress=s.buildProgress.value;
  jobs[0].options.onProgress({phase:'samples',processed:999,total:999});jobs[0].resolve({status:'failed',error:new Error('old')});await old;assert.equal(s.building.value,true);assert.equal(s.error.value,'');assert.equal(s.buildProgress.value,progress);
  jobs[1].resolve({status:'ready',packet:buildProfessionalChart(jobs[1].input)});await fresh;assert.ok(s.chart.value);const packet=s.packet.value;
  const departed=s.create();unmount();assert.equal(jobs[2].options.shouldCancel(),true);jobs[2].reject(new Error('departed'));await departed;assert.equal(s.error.value,'');assert.equal(s.building.value,false);assert.equal(s.packet.value,null);assert.notEqual(packet,null);
 }finally{unmount();}
});
