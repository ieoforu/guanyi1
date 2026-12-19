import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQimenPlate,castQimen,makeQimenReport} from '../src/qimen.js';
import {analyzeQimenPatterns} from '../src/qimenPatterns.js';
import {analyzeAdversePatterns} from '../src/qimenAdverse.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
function local(h,e,door='开',extra={}){
 const c=buildQimenPlate({ju:1,dun:'阳',hourGz:'甲子'});Object.assign(c,extra);Object.assign(c.cells[1],{heaven:h,earth:e,heavenExtra:null,earthExtra:null,door});
 return analyzeAdversePatterns(c,analyzeQimenPatterns(c));
}
test('同一庚丙兼贼格和四干格仍为一组；真实甲不能用旬仪冒充',()=>{
 const a=local('庚','丙','开',{yearGz:'丙午',monthGz:'丙寅',dayGz:'丙子',hourGz:'丙子'}),g=a.palaces[0].groups;
 assert.equal(g.length,1);for(const name of ['年格','月格','日格（伏干格）','时格'])assert(g[0].names.includes(name));assert(g[0].names.some(n=>n.includes('贼格')));
 const jia=local('庚','戊','开',{dayGz:'甲子'});assert(!jia.palaces[0].groups.some(g=>g.names.includes('日格（伏干格）')));assert(jia.unresolved.some(x=>x.includes('真实甲')));
});
test('悖格保留三吉门例外，不能把青龙返首或鸟跌穴一概改凶',()=>{
 for(const [h,e] of [['丙','戊'],['戊','丙']]){
  const a=local(h,e),g=a.palaces[0].groups.find(g=>g.names.includes('悖格'));assert(g);assert(g.exceptions.some(x=>x.includes('不可一概论凶')));
  assert(!local(h,e,'惊').palaces[0].groups.find(g=>g.names.includes('悖格')).exceptions.some(x=>x.includes('三吉门')));
 }
});
test('实际甲午时也有癸癸，保留与唯一时辰说法的差异；逢癸不泛算天网',()=>{
 const c=castQimen('2026-01-02T12:00'),a=analyzeAdversePatterns(c,analyzeQimenPatterns(c));assert.equal(c.hourGz,'甲午');
 const net=a.palaces.flatMap(p=>p.groups).find(g=>g.names.includes('天网四张'));assert(net);assert(net.exceptions.some(x=>x.includes('仅癸亥')));
 assert(!local('乙','癸').palaces[0].groups.some(g=>g.names.includes('天网四张')));
});
test('五不遇用真实日时干且同阴阳；天显伏吟例外不删除全盘事实',()=>{
 const a=local('庚','戊','开',{dayGz:'甲子',hourGz:'庚午'});assert(a.global.some(g=>g.name==='五不遇时'));
 assert(!local('庚','戊','开',{dayGz:'乙丑',hourGz:'庚午'}).global.some(g=>g.name==='五不遇时'));
 const c=castQimen('2026-01-02T12:00'),b=analyzeAdversePatterns(c,analyzeQimenPatterns(c));assert(b.global.some(g=>g.name==='九星伏吟'&&g.note.includes('天显')));
});
test('1080局按主寄身份归组且不改盘，新快照能导出和验篡改',async()=>{
 for(const f of external.fixtures){const c=buildQimenPlate(f.expected),before=JSON.stringify(c),a=analyzeAdversePatterns(c,analyzeQimenPatterns(c));assert.equal(JSON.stringify(c),before);for(const p of a.palaces)assert.equal(new Set(p.groups.map(g=>g.pairId)).size,p.groups.length);}
 const r=makeQimenReport(castQimen('2026-01-02T12:00'),{asker:'测试',category:'求职',methodCase:'civil-job-self',questions:'能否录用？',deadline:'2026-01-31',success:'书面录用'});assert.match(qimenMarkdown(r),/常用凶格与例外快照/);
 const old=structuredClone(r);delete old.modernStudy.adverse;assert.doesNotMatch(qimenMarkdown(old),/常用凶格与例外快照/);
 const sealed=await sealQimenRecord({id:'adverse-test',report:r,feedback:{actual:''}});sealed.report.modernStudy.adverse.global[0].note='changed';assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
