import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {nativeQimenElement,compareQimenElements,analyzeQimenStates} from '../src/qimenStates.js';
import {analyzeQimenTiming} from '../src/qimenTiming.js';
import {analyzeStarDoorTiming} from '../src/qimenStarDoorTiming.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const timing=(date='2026-01-01T02:00',deadline='2026-12-31')=>analyzeQimenTiming(castQimen(date),[],deadline);
const form={asker:'星门后续条件程序核验',category:'求职',methodCase:'civil-job-self',purpose:'研习记录',questions:'何时取得这份工作？\n何时收到书面录用？\n能否取得这份工作？',success:'取得所问工作',deadline:'2026-12-31'};
const matrix={木:['same-element','generates','controls','controlled-by','generated-by'],火:['generated-by','same-element','generates','controls','controlled-by'],土:['controlled-by','generated-by','same-element','generates','controls'],金:['controls','controlled-by','generated-by','same-element','generates'],水:['generates','controls','controlled-by','generated-by','same-element']};
test('主本146页的星门本身五行与宫位关系：三种对象不混同，25组方向完整',()=>{
 assert.equal(nativeQimenElement('star','天心'),'金');assert.equal(nativeQimenElement('door','开'),'金');
 assert.equal(compareQimenElements(nativeQimenElement('star','天心'),'木'),'controls');
 assert.equal(compareQimenElements(nativeQimenElement('door','开'),'木'),'controls');
 assert.equal(compareQimenElements(nativeQimenElement('door','开'),'火'),'controlled-by');
 assert.equal(compareQimenElements(nativeQimenElement('door','开'),'水'),'generates');
 assert.equal(compareQimenElements(nativeQimenElement('door','开'),'土'),'generated-by');
 for(const a of Object.keys(matrix))for(const [i,b]of ['木','火','土','金','水'].entries())assert.equal(compareQimenElements(a,b),matrix[a][i]);
 assert.throws(()=>nativeQimenElement('spirit','六合'));assert.throws(()=>nativeQimenElement('star','constructor'));assert.throws(()=>nativeQimenElement('door','__proto__'));assert.throws(()=>compareQimenElements('未知','木'));
});
test('同宫不代替本身五行：庚在震三的天心、惊门均克宫，而星门同类',()=>{
 const t=timing(),o=t.starDoorTiming.objects.find(o=>o.instrument==='庚');assert.equal(o.palace,3);assert.equal(o.star.name,'天心');assert.equal(o.door.name,'惊门');assert.deepEqual(o.comparisons.map(c=>c.kind),['controls','controls','same-element']);assert.equal(o.prerequisite.met,true);assert(o.comparisons.every(c=>!c.adopted));assert.equal(o.selectedComparison,null);assert.equal(o.unit,null);assert.equal(o.computedDate,null);assert.deepEqual(o.candidates,[]);
});
test('值符、逐仪冲合及寄干三项前提合成，部分空不能变成已通过或整宫无空',()=>{
 const clear=timing().starDoorTiming;assert.equal(clear.objects.find(o=>o.instrument==='癸').prerequisite.met,false);assert.equal(clear.objects.find(o=>o.instrument==='戊').prerequisite.met,true);assert.equal(clear.objects.find(o=>o.hosted).prerequisite.met,null);
 const blocked=timing('2026-01-01T00:00').starDoorTiming;assert(blocked.objects.every(o=>o.prerequisite.met===false));
 const partial=timing('2026-01-01T20:00').starDoorTiming;assert(partial.objects.every(o=>o.prerequisite.met!==true));assert.equal(partial.objects.find(o=>o.instrument==='戊').prerequisite.met,false);assert.equal(partial.objects.find(o=>o.instrument==='庚').prerequisite.met,null);
});
test('随禽寄干始终核天禽，值符为天禽也不改名为天芮或把寄干当主干',()=>{
 const c=castQimen('2026-01-01T00:00'),t=analyzeQimenTiming(c,[],'2026-12-31'),o=t.starDoorTiming.objects.find(o=>o.hosted);assert.equal(c.chief.star,'天禽');assert.equal(o.star.name,'天禽');assert.equal(o.star.element,'土');assert.equal(c.cells[o.palace].star,'天芮');assert.match(o.prerequisite.reasons.join(''),/随禽寄干/);assert.equal(o.comparisons[2].kind,'generated-by');assert.equal(o.adopted,false);
});
test('缺前序、重复六仪、冲合记录不一致、错误主寄或星门身份时停止，不从别处借对象',()=>{
 const c=castQimen('2026-01-01T02:00'),t=timing(),v=t.instrumentTiming;assert.throws(()=>analyzeStarDoorTiming(c,null));
 for(const mutate of [x=>x.objects.pop(),x=>x.objects[0].instrument=x.objects[1].instrument,x=>x.objects[0].prerequisiteMet=null,x=>x.objects[0].starDoor.localPrerequisiteMet=false,x=>x.objects[0].checks[1].kind='clash',x=>x.objects[0].key='其他身份']){const copy=structuredClone(v);mutate(copy);assert.throws(()=>analyzeStarDoorTiming(c,copy));}
 for(const mutate of [x=>x.cells[7].star='未知星',x=>x.cells[7].door='未知门',x=>x.cells[7].element='未知',x=>x.cells[1].companion=null]){const copy=structuredClone(c);mutate(copy);assert.throws(()=>analyzeStarDoorTiming(copy,v));}
});
test('1080盘的6480逐仪链及19440关系：主寄、三态和五行方向完整，不改变基盘或选日期',()=>{
 const counts={true:0,false:0,null:0},kinds=new Set();let total=0;
 for(const f of external.fixtures){const c=castQimen(f.input),before=JSON.stringify(c),t=analyzeQimenTiming(c,[],'2026-12-31'),s=t.starDoorTiming,states=analyzeQimenStates(c);assert.equal(JSON.stringify(c),before);assert.equal(s.objects.length,6);
  for(const o of s.objects){counts[String(o.prerequisite.met)]++;const p=states.palaces.find(p=>p.number===o.palace);assert.equal(o.star.name,(o.hosted?p.companion:p.star).name);assert.equal(o.star.element,(o.hosted?p.companion:p.star).element);assert.equal(o.door.element,p.door.element);assert.equal(o.palaceElement,p.element);assert.equal(o.prerequisite.met===true,o.prerequisite.chief===true&&o.prerequisite.identity===true&&o.prerequisite.noRelation===true);for(const r of o.comparisons){kinds.add(r.kind);const i=['木','火','土','金','水'].indexOf(r.right.element);assert.equal(r.kind,matrix[r.left.element][i]);assert.equal(r.adopted,false);total++;}assert.equal(o.selectedComparison,null);assert.equal(o.unit,null);assert.deepEqual(o.candidates,[]);assert.equal(o.computedDate,null);}
  assert.equal(s.selectedInstrument,null);assert.equal(s.selectedComparison,null);assert.equal(s.unit,null);assert.equal(s.computedDate,null);assert.equal(t.computedDate,null);
 }
 assert.deepEqual(counts,{true:2470,false:3313,null:697});assert.equal(total,19440);assert.equal(kinds.size,5); // Rule coverage, not timing accuracy.
});
test('期限及八神变化不改变星门五行，不拿用户期限或神五行配应期',()=>{
 const c=castQimen('2026-01-01T02:00'),a=timing(undefined,'2026-02-01'),b=timing(undefined,'2027-12-31');assert.deepEqual(a.starDoorTiming,b.starDoorTiming);for(const p of Object.values(c.cells))p.spirit='合成改动八神';assert.deepEqual(analyzeQimenTiming(c,[],'2026-12-31').starDoorTiming,timing().starDoorTiming);
});
test('仅已核范围时间题保存本栏；逐题独立、白话无术语、旧档不补，遮蔽不带原分析',async()=>{
 const r=makeQimenReport(castQimen('2026-01-01T02:00'),form),s=r.modernStudy.timing.starDoorTiming;assert(r.questions[0].reasoning.timing.starDoorTiming);assert.notEqual(r.questions[0].reasoning.timing.starDoorTiming,s);assert(!r.questions[1].reasoning.timing.starDoorTiming);assert(!r.questions[2].reasoning.timing);assert(r.questions[0].plainAnswer.observations.some(o=>o.evidenceIds.includes('SQ-STAR-DOOR-TIMING')));assert.doesNotMatch(r.questions[0].plainAnswer.observations.map(o=>o.title+o.text).join(''),/六仪|星门|旬空|生克|入墓|天禽/);assert.equal(r.questions[0].plainAnswer.outcome,null);assert.match(qimenMarkdown(r),/SQ-STAR-DOOR-TIMING 正文146、147、148页/);
 const old=structuredClone(r);delete old.modernStudy.timing.starDoorTiming;delete old.questions[0].reasoning.timing.starDoorTiming;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-STAR-DOOR-TIMING/);
 const record=await sealQimenRecord({id:'star-door-timing',report:r,feedback:{actual:''}}),before=JSON.stringify(record),packet=await buildResultMaskedPacket([record]);assert.doesNotMatch(JSON.stringify(packet),/GY-QM-STAR-DOOR-TIMING|selectedComparison|几类时间线索还不能混作/);assert.equal(JSON.stringify(record),before);assert.equal((await verifyQimenRecord(record)).status,'valid');record.report.questions[0].reasoning.timing.starDoorTiming.objects[0].selectedComparison='star-door';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
