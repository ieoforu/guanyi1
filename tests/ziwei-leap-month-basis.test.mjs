import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {astro} from 'iztro';import {Lunar} from 'lunar-javascript';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';import {reviewZiweiLeapMonthBasis as review} from '../src/ziweiLeapMonthBasis.js';import {ZIWEI_LEAP_SOFTWARE_SOURCE as source} from '../src/data/ziweiLeapSoftwareSource.js';
const input={date:'2023-04-06',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
test('软件文件身份对应固定安装实现，API说明与本地方法定位各自保留',()=>{
 assert.equal(JSON.parse(readFileSync(new URL('../node_modules/iztro/package.json',import.meta.url),'utf8')).version,'2.6.5');assert.equal(source.version,'iztro@2.6.5');assert.equal(source.files.length,5);
 for(const s of source.files){assert.equal(createHash('sha256').update(readFileSync(new URL('../node_modules/iztro/'+s.file,import.meta.url))).digest('hex'),s.sha256);assert.ok(s.method&&s.role);assert.ok(Object.isFrozen(s));}
 assert.ok(Object.isFrozen(source.files));assert.ok(Object.isFrozen(source));
});
test('多个软件闰月样例的初一、十五和十六按已选本命开关分开，不改农历日期',()=>{
 for(const [year,month] of [[2023,2],[2025,6],[2033,11]])for(const day of [1,15,16])for(const leapRule of ['split','same-month']){
  const c=candidate({date:Lunar.fromYmd(year,-month,day).getSolar().toYmd(),leapRule}),before=JSON.stringify(c),r=review(c);
  assert.equal(r.status,'ready');assert.equal(r.adopted.lunarMonth,month);assert.equal(r.adopted.lunarDay,day);assert.equal(r.adopted.isLeap,true);assert.equal(r.natalMonth,(month+(day>15&&leapRule==='split'?1:0)-1)%12+1);assert.equal(r.flowBirthMonth,month+(day>15?1:0));assert.equal(JSON.stringify(c),before);
 }
});
test('本命整月同名设置与流月公式出生月加项可不同，实际软件流月位置据自身公式保留',()=>{
 const a=candidate({leapRule:'split'}),b=candidate({leapRule:'same-month'}),ra=review(a),rb=review(b);
 assert.equal(ra.natalMonth,3);assert.equal(rb.natalMonth,2);assert.equal(ra.flowBirthMonth,3);assert.equal(rb.flowBirthMonth,3);assert.equal(ra.different,false);assert.equal(rb.different,true);assert.notEqual(a.chart.life,b.chart.life);
 for(const date of ['2026-03-01','2026-06-01']){const pa=professionalPeriods(a,date,0),pb=professionalPeriods(b,date,0);assert.equal(pa.monthly.index,pb.monthly.index);assert.equal(pa.monthly.heavenlyStem+pa.monthly.earthlyBranch,pb.monthly.heavenlyStem+pb.monthly.earthlyBranch);}
});
test('晚子先按本候选进日一次，再用十五或十六决定本命与流月月数',()=>{
 for(const leapRule of ['split','same-month']){
  const cs=buildProfessionalChart({...input,date:'2023-04-05',time:'23:30',dayBoundary:'compare',leapRule}).candidates,rs=cs.map(review);
  assert.ok(rs.every(r=>r.status==='ready'));assert.deepEqual(rs.map(r=>r.effectiveDate),['2023-04-05','2023-04-06']);assert.deepEqual(rs.map(r=>r.adopted.lunarDay),[15,16]);assert.deepEqual(rs.map(r=>r.natalMonth),leapRule==='split'?[2,3]:[2,2]);assert.deepEqual(rs.map(r=>r.flowBirthMonth),[2,3]);assert.deepEqual(rs.map(r=>r.late),[false,true]);
 }
});
test('用月来自校正后的采用日期，普通月不会误套闰标，也不从原农历日数倒推',()=>{
 const p=buildProfessionalChart({...input,calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true,time:'01:30',longitude:90,calculationBasis:'mean-solar',dayBoundary:'compare'}),rs=p.candidates.map(review);assert.deepEqual(rs.map(r=>r.natalMonth),[2,3]);assert.equal(p.input.lunarDay,16);assert.equal(rs[0].adopted.lunarDay,15);
 for(const leapRule of ['split','same-month']){const r=review(candidate({date:'2023-04-20',leapRule,algorithm:'default',gender:'女',yearDivide:'exact'}));assert.equal(r.status,'ready');assert.equal(r.adopted.isLeap,false);assert.equal(r.natalMonth,3);assert.equal(r.flowBirthMonth,3);assert.match(r.natalReason,/普通农历月/);}
});
test('缺少明确开关、日期时辰不符、旧农历或旧宫位框架均保留待核，不在说明中修复盘面',()=>{
 for(const change of [c=>delete c.options.fixLeap,c=>c.options.fixLeap='false',c=>delete c.options.config.dayDivide,c=>c.options.timeIndex=12,c=>c.time.calculationTime='2023-04-05T12:00:00',c=>c.chart.rawDates.lunarDate.lunarDay=15,c=>c.options.fixLeap=false,c=>c.chart.life='子',c=>c.chart.palaces[0].name='命宫']){
  const c=candidate();change(c);const before=JSON.stringify(c),r=review(c);assert.equal(r.status,'held');assert.ok(r.reason);assert.equal(r.natalMonth,undefined);assert.equal(JSON.stringify(c),before);
 }
 assert.equal(review(null).status,'held');
});
test('核对使用本候选配置，独立全局语言或换日默认值不进入候选，也不被本节改写',()=>{
 const old=astro.getConfig(),c=candidate({leapRule:'same-month'}),before=JSON.stringify(c);
 try{astro.config({language:'zh-TW',dayDivide:'forward'});const globalBefore=JSON.stringify(astro.getConfig()),r=review(c);assert.equal(r.status,'ready');assert.equal(r.natalMonth,2);assert.equal(JSON.stringify(astro.getConfig()),globalBefore);assert.equal(JSON.stringify(c),before);}finally{astro.config(old);}
});
