import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {registeredSubjectAuspicious} from '../src/qimenCompound.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};

test('同一事实的神遁别名不借三奇之灵进入主体吉格依据，原盘完整保留',()=>{
 let seen=0;
 for(const row of external.fixtures){
  const study=buildModernStudy(castQimen(row.input),{category:'求职',methodCase:'civil-job-self'});
  const role=study.roles.find(r=>r.id==='self'),p=study.patterns.palaces.find(p=>p.number===role.palace);
  const shared=p.groups.find(g=>g.ruleIds.includes('DUN-SHEN')&&g.ruleIds.some(id=>id.startsWith('QI-LING-'))&&g.facts.includes(p.stemConditions.find(h=>h.stem===role.positionStem)?.key));
  if(!shared)continue;
  const before=JSON.stringify(study),result=registeredSubjectAuspicious(study,role);
  const match=result.matches.find(g=>g.id===shared.id);
  if(!match)continue;
  seen++;assert(shared.names.includes('神遁'));assert(match.names.includes('三奇之灵'));assert(!match.names.includes('神遁'));
  assert.deepEqual(match.facts,shared.factText);assert.equal(JSON.stringify(study),before);
  // Already grouped facts remain one occurrence; no independent vote is added.
  assert.equal(result.matches.filter(g=>g.id===shared.id).length,1);
 }
 assert(seen>0,'必须覆盖自然生成的共用事实盘');
});
