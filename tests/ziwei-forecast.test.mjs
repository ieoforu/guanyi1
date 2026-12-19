import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,PROFESSIONAL_VERSION} from '../src/ziweiProfessionalChart.js';
import {registerForecast,forecastDirection,relationTo,nextWindow,shanghaiDay,followUp,
  exportRegister,importRegister,summarizeRegister,experiments} from '../src/ziweiForecast.js';

const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',
  dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const candidate=buildProfessionalChart(input).candidates[0];
const enroll=(day,extra={},controls={})=>registerForecast({
  candidate,candidateCount:1,demo:false,event:'offer',confirmed:true,records:[],baseline:'no',...extra,
},{clock:()=>day,yieldControl:()=>Promise.resolve(),...controls});
const review=(record,answer,occurred='',today='2024-02-02')=>followUp(record,{checked:true,answer,occurred},today);
const sample=await enroll('2023-03-02');

test('上海日期锁定下一完整公历月，覆盖闰日和跨年并限制上界',()=>{
  assert.equal(shanghaiDay(new Date('2024-03-31T15:59:59Z')),'2024-03-31');
  assert.equal(shanghaiDay(new Date('2024-03-31T16:00:00Z')),'2024-04-01');
  assert.deepEqual(nextWindow('2024-01-31'),{start:'2024-02-01',end:'2024-02-29'});
  assert.deepEqual(nextWindow('2024-12-01'),{start:'2025-01-01',end:'2025-01-31'});
  for(const d of ['2023-02-29','2099-12-01','2024-13-01',''])assert.throws(()=>nextWindow(d));
});

test('实际月界两边都入账，逐日承化星按本命三方四正分类，内外混合必须弃判',async()=>{
  assert.deepEqual(sample.spans,[
    {from:'2023-04-01',to:'2023-04-05',stem:'乙',branch:'卯',star:'紫微',palace:'官禄'},
    {from:'2023-04-06',to:'2023-04-30',stem:'丙',branch:'辰',star:'文昌',palace:'官禄'},
  ]);
  assert.equal(forecastDirection(sample),'yes');
  assert.equal(forecastDirection(await enroll('2023-04-02')),'abstain');
  assert.equal(forecastDirection(await enroll('2023-05-02')),'no');
  for(const spec of experiments){
    const anchor=candidate.chart.palaces.find(p=>p.name===spec.palace);
    for(const p of candidate.chart.palaces){
      const delta=(p.branchIndex+12-anchor.branchIndex)%12;
      const expected=delta===0?'本宫':delta===6?'对宫':[4,8].includes(delta)?'三合':'范围外';
      assert.equal(relationTo(spec.palace,p.name),expected);
    }
  }
  assert.throws(()=>relationTo('未知','命宫'));
});

test('拒绝未确认、先看盘再补现实判断、多候选、示例、错盘与重复登记',async()=>{
  for(const extra of [{confirmed:false},{baseline:''},{baseline:'abstain'},{candidateCount:2},{incomplete:true},{demo:true},
    {event:'disease'},{records:[sample]},{candidate:buildProfessionalChart({...input,date:'2024-12-01'}).candidates[0]}]){
    await assert.rejects(enroll('2023-03-20',extra));
  }
  const wrong=buildProfessionalChart(input).candidates[0];
  wrong.chart.palaces.find(p=>p.name==='官禄').majorStars.pop();
  await assert.rejects(enroll('2023-03-20',{candidate:wrong}),/主辅星/);
  await assert.rejects(enroll('2023-04-20',{records:[sample],candidate:buildProfessionalChart({...input,time:'14:00'}).candidates[0]}),/不一致/);
  await assert.rejects(enroll('2023-04-20',{}, {cancelled:()=>true}),/改变/);
  const days=['2023-03-31','2023-04-01'];
  await assert.rejects(enroll(null,{}, {clock:()=>days.shift()}),/跨日/);
  assert.throws(()=>{sample.baseline='yes';});
  assert.throws(()=>{sample.spans[0].palace='命宫';});
});

test('期满次日才回访，发生日期必须落在完整窗口内，结果不可覆盖',()=>{
  assert.throws(()=>review(sample,'no','','2023-04-30'),/观察期/);
  assert.throws(()=>followUp(sample,{answer:'unknown'},'2023-05-01'),/先核对/);
  for(const d of ['','2023-03-31','2023-05-01','2023-04-31'])assert.throws(()=>review(sample,'yes',d));
  for(const d of ['2023-04-01','2023-04-30'])assert.equal(review(sample,'yes',d,'2023-05-01').result.occurred,d);
  assert.throws(()=>review(sample,'unknown','2023-04-20'));
  const done=review(sample,'no');
  assert.equal(sample.result,null);
  assert.throws(()=>review(done,'yes','2023-04-19'),/不能覆盖/);
});

test('记录按白名单导出，无生辰和问题，导入去重、补回访，拒绝矛盾和伪造字段',()=>{
  const text=exportRegister([sample]);
  assert.doesNotMatch(text,/1990|12:00|dateStr|gender|question|longitude|candidate|timeIndex|chart/);
  assert.equal(sample.profile.version,PROFESSIONAL_VERSION);
  const done=review(sample,'no'),file=exportRegister([done]);
  const restore=(data,old=[])=>importRegister(data,old,'2024-02-03');
  assert.deepEqual(restore(text,[sample]),[sample]);
  assert.deepEqual(restore(file,[sample]),[done]);
  assert.deepEqual(restore(text,[done]),[done]);
  assert.throws(()=>restore(file,[review(sample,'unknown')]),/不同结果/);
  assert.throws(()=>restore(text,[{...sample,baseline:'yes'}]),/初始判断/);
  assert.throws(()=>importRegister(file,[],'2024-02-01'));
  assert.throws(()=>restore('bad'));
  assert.throws(()=>restore('测'.repeat(670000)),/文件超过/);
  for(const change of [
    r=>r.registered='2023-02-29',r=>r.end='2023-05-01',r=>r.baseline='maybe',r=>r.score=1,
    r=>r.profile.table='custom',r=>r.profile.version='unexpected',r=>r.profile.engine='unknown',
    r=>r.spans[0].from='2023-04-02',r=>r.spans.pop(),r=>r.spans[1].star='紫微',
    r=>r.spans[1].branch='?',r=>r.spans[1].palace='外宫',r=>r.spans[1].birth='extra',
    r=>r.result.reviewed=r.end,r=>r.result.occurred='2023-04-08',r=>r.result.answer='yes',
  ]){
    const data=JSON.parse(file);
    change(data.records[0]);
    assert.throws(()=>restore(JSON.stringify(data)));
  }
});

test('仅在同批有效样本比较命中、误报与漏报，弃判、缺失、逾期与未到期不消失',async()=>{
  const rows=[review(sample,'no'),review(await enroll('2023-04-02'),'yes','2023-05-20'),
    review(await enroll('2023-05-02'),'yes','2023-06-06'),review(await enroll('2023-06-02'),'unknown'),
    await enroll('2023-07-02'),await enroll('2024-02-02'),review(await enroll('2023-09-02'),'yes','2023-10-01'),
    await enroll('2023-03-02',{event:'promotion'}),await enroll('2023-03-02',{event:'payment'}),
    await enroll('2023-01-01',{candidate:buildProfessionalChart({...input,transformationTable:'transcription'}).candidates[0]})];
  const [group,...others]=summarizeRegister(rows,'2024-02-03');
  assert.equal(others.length,3);
  assert.deepEqual([group.onlyForecast,group.onlyBaseline],[1,1]);
  const {total,pending,overdue,unknown,abstain,scored,hits,baselineHits,falsePositive,missed,occurred}=group;
  assert.deepEqual({total,pending,overdue,unknown,abstain,scored,hits,baselineHits,falsePositive,missed,occurred},
    {total:7,pending:1,overdue:1,unknown:1,abstain:2,scored:3,hits:1,baselineHits:1,falsePositive:1,missed:1,occurred:2});
  assert.equal(importRegister(exportRegister(rows),[],'2024-02-03').length,rows.length);
});
