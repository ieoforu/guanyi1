import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {compareZiweiPeople} from '../src/ziweiRelationship.js';
import {readZiweiPalace} from '../src/ziweiPalaceReading.js';
import {readZiweiEmptyPalace} from '../src/ziweiEmptyPalaceReading.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const people=()=>[candidate(),candidate({date:'1991-08-20',gender:'女'})];

test('双方四宫主辅星保留各自原位、庙旺、生年四化与逐星出处，不再裁成词义',()=>{
 const [a,b]=people(),before=JSON.stringify([a,b]),r=compareZiweiPeople(a,b,'2026-12-15');let main=0,support=0,mutagen=0;
 for(const row of r.rows)for(const [key,c] of [['a',a],['b',b]]){
  const p=c.chart.palaces.find(p=>p.name===row.name),reading=readZiweiPalace(c.chart,p.branchIndex),side=row[key];
  assert.deepEqual(side.notes,reading.starNotes);assert.deepEqual(side.supportNotes,reading.supportNotes);assert.equal(side.combinationNote,reading.combinationNote);
  for(const [kind,notes,stars] of [['main',side.notes,p.majorStars],['support',side.supportNotes,p.supportStars]])for(const n of notes){
   const s=stars.find(s=>s.name===n.name);assert.equal(n.kind,kind);assert.equal(n.origin.branchIndex,p.branchIndex);assert.equal(n.origin.name,p.name);assert.equal(n.origin.ganzhi,p.ganzhi);assert.equal(n.brightness,s.brightness||'');assert.equal(n.mutagen,s.mutagen||'');assert.match(n.source.locator,new RegExp(n.name));assert.match(n.source.identity,/不证明正文版本已固定/);assert.equal(n.basisStatus,'listed');kind==='main'?main++:support++;if(n.mutagen)mutagen++;
  }
 }
 assert.ok(main&&support&&mutagen);assert.equal(JSON.stringify([a,b]),before);
});

test('相同星名在双方不同宫位出现时，状态和来源宫不互相套用',()=>{
 const [a,b]=people(),r=compareZiweiPeople(a,b),an=r.rows.find(x=>x.name==='命宫').a.notes.find(n=>n.name==='武曲'),bn=r.rows.find(x=>x.name==='夫妻').b.notes.find(n=>n.name==='武曲');
 assert.equal(an.origin.name,'命宫');assert.equal(bn.origin.name,'夫妻');assert.equal(an.origin.ganzhi,'戊子');assert.equal(bn.origin.ganzhi,'庚子');assert.notEqual(an.mutagen,bn.mutagen);
 an.source.locator='changed';an.origin.name='changed';assert.equal(bn.origin.name,'夫妻');assert.notEqual(bn.source.locator,'changed');
 const again=compareZiweiPeople(a,b);assert.equal(again.rows[0].a.notes[0].origin.name,'命宫');assert.notEqual(again.rows[0].a.notes[0].source.locator,'changed');
});

test('空宫只从这一方自己的对宫参照，原位和本宫四化不移入另一方',()=>{
 const [a,b]=people(),r=compareZiweiPeople(a,b),p=b.chart.palaces.find(p=>p.name==='交友'),side=r.rows.find(x=>x.name==='交友').b,opp=b.chart.palaces.find(q=>q.branchIndex===(p.branchIndex+6)%12);
 assert.deepEqual(side.emptyReading,readZiweiEmptyPalace(b.chart,p.branchIndex));assert.equal(side.emptyReading.status,'ready');assert.deepEqual(side.majorStars,[]);assert.deepEqual(side.notes,[]);assert.ok(side.emptyReading.referenceStarNotes.length);
 assert.deepEqual(side.transformations,[...p.majorStars,...p.supportStars].filter(s=>s.mutagen).map(s=>({star:s.name,kind:s.mutagen})));
 for(const n of [...side.emptyReading.referenceStarNotes,...side.emptyReading.referenceSupportNotes]){assert.equal(n.origin.name,opp.name);assert.equal(n.origin.ganzhi,opp.ganzhi);assert.equal(n.origin.branchIndex,opp.branchIndex);assert.equal(n.role,'空宫对宫参照');assert.match(n.source.locator,new RegExp(n.name));}
 for(const n of side.emptyReading.ownSupportNotes)assert.equal(n.origin.branchIndex,p.branchIndex);
 assert.equal(r.rows.find(x=>x.name==='交友').a.emptyReading,null);
 const reversed=compareZiweiPeople(b,a);assert.deepEqual(reversed.rows.find(x=>x.name==='交友').a.emptyReading,side.emptyReading);
});

test('缺失或重复主星清单的空宫保持待核，不借另一人的完整清单补齐',()=>{
 for(const mode of ['missing','duplicate']){
  const [a,b]=people(),p=b.chart.palaces.find(p=>p.majorStars.length>1);
  if(mode==='missing')p.majorStars.pop();else p.majorStars[1]={...p.majorStars[0]};
  const r=compareZiweiPeople(a,b),e=r.rows.find(x=>x.name==='交友').b.emptyReading;
  assert.equal(e.status,'held');assert.match(e.reason,/缺失、重复或未知/);assert.equal(e.referenceStarNotes,undefined);assert.equal(e.known.length,2);assert.match(e.boundary,/星曜不移动/);
 }
});

test('未登记星名和未知状态不冒领已登记出处或补零值',()=>{
 const [a,b]=people(),p=b.chart.palaces.find(p=>p.name==='命宫');p.majorStars=[{name:'constructor'}];p.supportStars=[{name:'未登记星'}];const side=compareZiweiPeople(a,b).rows[0].b;
 for(const n of [...side.notes,...side.supportNotes]){assert.equal(n.basisStatus,'unregistered');assert.equal(n.source,null);assert.equal(n.brightness,'');assert.equal(n.mutagen,'');assert.equal(n.origin.ganzhi,p.ganzhi);}
 assert.match(side.angle,/尚未登记/);assert.equal(side.emptyReading,null);
});

test('查询年月和另一人的出生输入改变，不会把运限状态写入本命词义',()=>{
 const [a,b]=people(),r=compareZiweiPeople(a,b,'1995-01-01'),later=compareZiweiPeople(a,b,'2026-12-15',12);
 assert.deepEqual(r.rows,later.rows);
 const changed=compareZiweiPeople(a,candidate({date:'2000-01-01',gender:'女'}),'2026-12-15');for(let i=0;i<r.rows.length;i++)assert.deepEqual(changed.rows[i].a,r.rows[i].a);assert.notDeepEqual(changed.rows.map(x=>x.b),r.rows.map(x=>x.b));
});
