import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {readZiweiPalace,ZIWEI_READING_SOURCE} from '../src/ziweiPalaceReading.js';
import {readZiweiEmptyPalace} from '../src/ziweiEmptyPalaceReading.js';
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'legal-clock',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
test('二十八颗主辅星逐星登记章节与原位状态，不把杂曜或十二神算进说明清单',()=>{
 const c=candidate(),seen={main:new Set(),support:new Set()};
 for(const p of c.chart.palaces){const r=readZiweiPalace(c.chart,p.branchIndex);
  for(const [kind,notes,stars,url] of [['main',r.starNotes,p.majorStars,'major-star'],['support',r.supportNotes,p.supportStars,'minor-star']]){
   assert.deepEqual(notes.map(n=>n.name),stars.map(s=>s.name));
   for(const n of notes){const s=stars.find(s=>s.name===n.name);seen[kind].add(n.name);assert.equal(n.basisStatus,'listed');assert.equal(n.kind,kind);assert.deepEqual(n.origin,{name:p.name,branch:p.branch,branchIndex:p.branchIndex,ganzhi:p.ganzhi});assert.equal(n.brightness,s.brightness||'');assert.equal(n.mutagen,s.mutagen||'');assert.equal(n.source.url,'https://docs.iztro.com/learn/'+url);assert.match(n.source.locator,new RegExp(n.name));assert.equal(n.source.checkedOn,'2026-12-15');assert.equal(n.source.siteLabel,'v2.7.1');assert.equal(n.source.version,undefined);assert.equal(n.source.sha256,undefined);assert.match(n.source.identity,/不证明正文版本已固定/);}
  }
 }
 assert.equal(seen.main.size,14);assert.equal(seen.support.size,14);assert.equal(seen.support.has('天喜'),false);assert.equal(seen.support.has('长生'),false);
});
test('原位阅读无副作用，逐星引用和定位对象不互相污染',()=>{
 const c=candidate(),before=JSON.stringify(c.chart),p=c.chart.palaces.find(p=>p.majorStars.length),r=readZiweiPalace(c.chart,p.branchIndex),n=r.starNotes[0];
 n.source.locator='changed';n.origin.name='changed';const again=readZiweiPalace(c.chart,p.branchIndex).starNotes[0];assert.notEqual(again.source.locator,'changed');assert.equal(again.origin.name,p.name);assert.equal(JSON.stringify(c.chart),before);assert.equal(ZIWEI_READING_SOURCE.locator,undefined);
});
test('参考章节使用原网页实际标题，天马禄存与火铃不机械补星字',()=>{
 const c=candidate(),notes=c.chart.palaces.flatMap(p=>readZiweiPalace(c.chart,p.branchIndex).supportNotes),expected={天马:'天马条目',禄存:'禄存条目',火星:'火星条目',铃星:'铃星条目',左辅:'左辅星条目',文昌:'文昌星条目'};
 for(const [name,locator] of Object.entries(expected))assert.equal(notes.find(n=>n.name===name).source.locator,locator);
});
test('未登记和原型属性星名没有冒领出处，不产生undefined象意',()=>{
 for(const name of ['未登记星','toString','constructor']){const c=candidate(),p=c.chart.palaces[0];p.majorStars=[{name}];p.supportStars=[{name:'天喜'},{name:'toString'}];const r=readZiweiPalace(c.chart,p.branchIndex);assert.equal(r.starNotes[0].basisStatus,'unregistered');assert.equal(r.starNotes[0].source,null);assert.ok(r.supportNotes.every(n=>n.basisStatus==='unregistered'&&n.source===null));assert.match(r.readingAngle,/尚未登记/);assert.doesNotMatch(r.readingAngle,/undefined/);}
});
test('空宫参照逐星出处随原星保留，原位不移入所选空宫',()=>{
 const c=candidate(),p=c.chart.palaces.find(p=>!p.majorStars.length&&c.chart.palaces.find(q=>q.branchIndex===(p.branchIndex+6)%12).majorStars.length),r=readZiweiEmptyPalace(c.chart,p.branchIndex),opposite=c.chart.palaces.find(q=>q.branchIndex===(p.branchIndex+6)%12);
 assert.ok(['ready','partial'].includes(r.status));assert.ok(r.referenceStarNotes.length);
 for(const n of [...r.referenceStarNotes,...r.referenceSupportNotes]){assert.equal(n.origin.branchIndex,opposite.branchIndex);assert.equal(n.origin.name,opposite.name);assert.equal(n.basisStatus,'listed');assert.match(n.source.locator,new RegExp(n.name));assert.equal(n.role,'空宫对宫参照');const s=[...opposite.majorStars,...opposite.supportStars].find(s=>s.name===n.name);assert.equal(n.brightness,s.brightness||'');assert.equal(n.mutagen,s.mutagen||'');}
 for(const n of r.ownSupportNotes)assert.equal(n.origin.branchIndex,p.branchIndex);
});
