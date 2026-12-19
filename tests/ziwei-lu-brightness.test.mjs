import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';
import {lookupLuMajorBrightness,reviewLuMajorBrightness,LU_MAJOR_BRIGHTNESS_ROWS,LU_MAJOR_BRIGHTNESS_NAMES} from '../src/ziweiLuBrightness.js';
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0];
test('书影169页十二行十四列完整；子午辰戌等非通行标记逐格复核',()=>{
 assert.equal(LU_MAJOR_BRIGHTNESS_NAMES.length,14);assert.equal(LU_MAJOR_BRIGHTNESS_ROWS.length,12);assert.ok(LU_MAJOR_BRIGHTNESS_ROWS.every(r=>r.length===14));
 for(const [star,branch,label] of [['紫微','子','平'],['紫微','辰','陷'],['紫微','戌','闲'],['七杀','子','旺'],['武曲','寅','旺'],['天府','巳','平'],['太阴','巳','陷'],['天梁','巳','陷'],['天机','申','闲'],['天相','午','旺'],['太阳','戌','陷'],['破军','亥','平']])assert.equal(lookupLuMajorBrightness(star,branch).label,label,star+branch);
});
test('保留两个地字及闲字，不按软件表或通行说法代填',()=>{
 for(const [star,branch] of [['贪狼','卯'],['天梁','酉']]){const r=lookupLuMajorBrightness(star,branch);assert.equal(r.original,'地');assert.equal(r.status,'held');assert.match(r.note,/不改填/);}
 const r=lookupLuMajorBrightness('紫微','戌');assert.equal(r.original,'閑');assert.equal(r.label,'闲');assert.match(r.note,/未.*等价关系/);
 assert.throws(()=>lookupLuMajorBrightness('文昌','子'),/十四主星/);assert.throws(()=>lookupLuMajorBrightness('紫微','假'),/十二地支/);
});
test('按地支原位查询，不按寅起宫索引或运限旋转；原盘不被改写',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewLuMajorBrightness(c);assert.equal(r.status,'ready');assert.equal(r.rows.length,14);assert.equal(r.appliedToChart,false);
 for(const row of r.rows){const star=c.chart.majorStars.find(s=>s.name===row.name);assert.equal(row.branch,star.branch);assert.equal(row.reference.branch,star.branch);assert.equal(row.current,star.brightness);}
 professionalPeriods(c,'2026-11-28');c.chart.palaces.reverse();assert.deepEqual(reviewLuMajorBrightness(c).rows,r.rows);c.chart.palaces.reverse();assert.equal(JSON.stringify(c),before);
});
test('不标状态与损坏原位暂停，不把缺资料当成字面相同',()=>{
 const c=candidate(),s=c.chart.palaces.find(p=>p.majorStars.length).majorStars[0];s.brightness='';let r=reviewLuMajorBrightness(c);assert.equal(r.rows.find(r=>r.name===s.name).status,'held');
 s.branchIndex=99;assert.equal(reviewLuMajorBrightness(c).status,'held');assert.equal(reviewLuMajorBrightness().status,'held');
 const d=candidate();d.chart.palaces[0].majorStars.push({...d.chart.majorStars[0]});assert.equal(reviewLuMajorBrightness(d).status,'held');
});
