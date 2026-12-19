import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {inspectZiweiStructures} from '../src/ziweiStructures.js';
const chart=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0].chart;
test('同宫与会照分别识别，组合位置不能推出具体事件',()=>{
 const c=chart(),life=c.palaces.find(p=>p.name==='命宫'),career=c.palaces.find(p=>p.name==='官禄');
 assert.ok(inspectZiweiStructures(c,life.branchIndex).matches.some(r=>r.id==='wu-fu'));
 const result=inspectZiweiStructures(c,career.branchIndex);
 assert.ok(result.matches.some(r=>r.id==='zi-xiang'));assert.ok(result.matches.some(r=>r.id==='wenchang-wenqu'));
 for(const r of result.matches){assert.ok(r.conditions.every(c=>c.status==='met'));assert.ok(r.evidence.length>=2);assert.ok(r.nature.includes('位置条件'));}
 assert.ok(result.rules.some(r=>r.status==='not-matched'&&r.conditions.some(c=>c.status==='not-met')));
});
test('缺少资料独立暂缓，不把缺星当作条件不成立',()=>{
 const c=chart();c.palaces.find(p=>p.supportStars.some(s=>s.name==='文曲')).supportStars=c.palaces.find(p=>p.supportStars.some(s=>s.name==='文曲')).supportStars.filter(s=>s.name!=='文曲');
 assert.equal(inspectZiweiStructures(c,0).status,'held');assert.equal(inspectZiweiStructures(null,0).status,'held');
 const bad=chart();bad.palaces[0].branchIndex=12;assert.equal(inspectZiweiStructures(bad,0).status,'held');
});
test('夹宫只看两侧；煞忌作为独立制约保留，识别不改写原盘',()=>{
 const c=chart(),before=JSON.stringify(c),p=c.palaces.find(p=>p.name==='疾厄');
 const r=inspectZiweiStructures(c,p.branchIndex).matches.find(r=>r.id==='zuoyou-flank');assert.ok(r);
 assert.equal(new Set(r.evidence.map(s=>s.branchIndex)).size,2);
 assert.ok(r.evidence.every(s=>[1,11].includes((s.branchIndex-p.branchIndex+12)%12)));
 for(const p of c.palaces)for(const match of inspectZiweiStructures(c,p.branchIndex).matches){
  assert.ok(match.constraints.every(s=>s.type==='tough'||s.mutagen==='忌'));
 }
 assert.equal(JSON.stringify(c),before);
});
