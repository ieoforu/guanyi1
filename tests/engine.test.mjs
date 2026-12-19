import test from 'node:test';
import assert from 'node:assert/strict';
import lunar from 'lunar-javascript';
import {hexagrams,trigrams,getHex,palace,najia,chart,castMeihua,context,kin,coins,lineStudy} from '../src/engine.js';
const date='2026-11-10T12:00';
test('64 卦原文与 384 条自编爻解均完整，卦画唯一',()=>{
 assert.equal(hexagrams.length,64);assert.equal(new Set(hexagrams.map(h=>h.bits.join(''))).size,64);
 for(const [i,h] of hexagrams.entries()){assert.equal(h.number,i+1);assert.ok(h.guaci.length>2);assert.ok(h.tuan.length>5);assert.ok(h.xiang.length>=7);assert.ok(h.yaoci.length>=6);assert.equal(h.guide.lines.length,6);assert.ok(h.source.includes('wikisource'));for(let j=0;j<6;j++){assert.ok(h.xiang[j+1]);assert.ok(lineStudy(h,j).gloss.length>5)}}
 assert.match(hexagrams[0].yaoci[1].text,/见龙在田/);assert.match(hexagrams[0].xiang[0],/自强不息/);
});
test('八宫各八卦，乾宫世应及归魂有据可核',()=>{
 const groups=Object.fromEntries(trigrams.map(t=>[t.name,[]]));for(const h of hexagrams){const p=palace(h);groups[p.trigram.name].push(h.name);assert.equal((p.shi+3)%6,p.ying)}for(const list of Object.values(groups))assert.equal(list.length,8);
 assert.deepEqual(groups.乾.sort(),['乾','姤','遁','否','观','剥','晋','大有'].sort());
 assert.equal(palace(hexagrams[0]).shi,5);assert.equal(palace(hexagrams[13]).shi,2);assert.equal(palace(hexagrams[34]).shi,3);
});
test('乾坤纳甲与六亲对应正确，变爻沿用本宫五行',()=>{
 assert.deepEqual(najia(hexagrams[0],'金').map(l=>l.gan+l.branch),['甲子','甲寅','甲辰','壬午','壬申','壬戌']);
 assert.deepEqual(najia(hexagrams[1],'土').map(l=>l.gan+l.branch),['乙未','乙巳','乙卯','癸丑','癸亥','癸酉']);
 assert.deepEqual(najia(hexagrams[0],'金').map(l=>l.kin),['子孙','妻财','父母','官鬼','兄弟','父母']);
 assert.equal(kin('金','水'),'子孙');assert.equal(kin('金','火'),'官鬼');
 const r=chart([7,7,7,7,9,7],date);assert.equal(r.main.name,'乾');assert.equal(r.future.name,'大有');assert.equal(r.lines[4].changed.kin,kin('金',r.lines[4].changed.element));
});
test('全部 4096 种四象组合均生成有效本变卦、互卦及世应',()=>{
 for(let n=0;n<4096;n++){let m=n;const values=Array.from({length:6},()=>{const v=6+m%4;m=Math.floor(m/4);return v});const r=chart(values,date);assert.ok(r.main&&r.future&&r.mutual);assert.equal(r.lines.length,6);for(let i=0;i<6;i++){assert.equal(r.future.bits[i],values[i]===6?1:values[i]===9?0:values[i]%2)}}
});
test('双数法，余零取八/六，单动爻体用互变正确',()=>{
 const r=castMeihua('numbers',1,8,date),c=chart(r.values,date);assert.equal(c.main.name,'否');assert.equal(c.future.name,'遁');assert.deepEqual(c.moving,[2]);assert.equal(c.body.name,'乾');assert.equal(c.use.name,'坤');assert.equal(c.relation,'用生体');
 const r2=chart(castMeihua('numbers',8,16,date).values,date);assert.equal(r2.main.name,'坤');assert.deepEqual(r2.moving,[5]);
 assert.throws(()=>castMeihua('numbers',0,2,date));assert.throws(()=>castMeihua('numbers',1.3,2,date));
});
test('年月日时采用农历数：壬申年四月十一巳时',()=>{
 const solar=lunar.Lunar.fromYmdHms(1992,4,11,10,0,0).getSolar();const d=solar.toYmd()+'T10:00';const ctx=context(d);assert.equal(ctx.yearNumber,9);assert.equal(ctx.hourNumber,6);
 const r=chart(castMeihua('time',0,0,d).values,d);assert.equal(r.main.name,'师');assert.deepEqual(r.moving,[5]);assert.equal(r.future.name,'蒙');
});
test('历法测试：2024 春节、零点换日与旬空、日干六神',()=>{
 assert.equal(context('2024-02-10T12:00').day,1);assert.equal(context('2024-02-10T12:00').month,1);assert.equal(context('2024-02-10T12:00').yearBranch,'辰');assert.equal(context('2024-02-09T12:00').yearBranch,'卯');
 assert.equal(context('2026-11-10T23:30').dayGz,context('2026-11-10T12:00').dayGz);assert.equal(context('2026-11-10T23:30').hourBranch,'子');
 const r=chart([7,7,7,7,7,7],date);assert.equal(r.context.dayGz,'戊子');assert.equal(r.context.voids,'午未');assert.equal(r.lines[0].spirit,'勾陈');assert.equal(r.lines[3].void,true);assert.equal(r.lines[3].day,'日冲');assert.equal(r.future.name,r.main.name);assert.equal(r.body,null);
 assert.throws(()=>context(''));assert.throws(()=>context('2100-01-01T12:00'));assert.throws(()=>chart([1,2],date));
});
test('三钱生成合法数值，实际投币轨迹与合计相符',()=>{for(let i=0;i<100;i++){const r=coins();assert.equal(r.coins.length,3);assert.ok(r.coins.every(v=>v===2||v===3));assert.equal(r.value,r.coins.reduce((a,b)=>a+b,0));assert.ok(r.value>=6&&r.value<=9)}});
