import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen} from '../src/qimen.js';
import {analyzeJobContext} from '../src/qimenJobContext.js';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
test('原书毕业分配例：年日同干共用位置，但学校不是一般求职自动角色',()=>{
 const chart=castQimen('1996-02-09T18:00'),before=JSON.stringify(chart),c=analyzeJobContext(chart);
 assert.equal(c.roles.find(r=>r.id==='superior').palace,1);
 assert.equal(c.roles.find(r=>r.id==='self').palace,1);
 assert(c.sharedFacts.some(f=>f.roleIds.includes('self')&&f.roleIds.includes('superior')));
 assert(!c.roles.some(r=>r.id==='school'));assert.equal(c.contextualCandidates[0].adopted,false);
 assert.equal(JSON.stringify(chart),before);assert.equal(c.status,'research-only');
 const self=c.relations.find(r=>r.from==='self'&&r.to==='work'),superior=c.relations.find(r=>r.from==='superior'&&r.to==='work');
 assert.equal(self.kind,'generates');assert.equal(superior.kind,'generates');assert.equal(self.factKey,superior.factKey);
 assert.equal(c.relations.find(r=>r.from==='work'&&r.to==='self').kind,'generated-by');
 assert.equal(self.interpretationAdopted,false);
 const promotion=c.sourceApplications.find(a=>a.id==='promotion-support');
 assert.equal(promotion.ownCondition,null);assert.equal(promotion.combinedConclusion,null);
 assert.equal(promotion.checks.find(r=>r.from==='superior').kind,'same-palace');
 assert(c.sourceApplications.every(a=>a.adoptedAsForecast===false));
 assert.equal(c.sourceApplications.find(a=>a.id==='school-allocation').scope,'毕业分配原例');
});
test('1080日期盘角色定位守恒，甲角色采用自身身份且不冒充已核定',()=>{
 let jia=0,hosted=0;
 for(const f of fixtures.fixtures){
  const chart=castQimen(f.input),before=JSON.stringify(chart),c=analyzeJobContext(chart);
  assert.equal(c.roles.length,6);assert.equal(new Set(c.roles.map(r=>r.id)).size,6);
  assert.equal(c.relations.length,30);
  const inverse={generates:'generated-by','generated-by':'generates',controls:'controlled-by','controlled-by':'controls','same-element':'same-element','same-palace':'same-palace'};
  for(const r of c.relations){
   const reversed=c.relations.find(x=>x.from===r.to&&x.to===r.from);
   assert.equal(reversed.kind,inverse[r.kind]);assert.equal(reversed.factKey,r.factKey);
   assert(c.relationFacts.find(f=>f.factKey===r.factKey).rolePairs.some(p=>p.from===r.from&&p.to===r.to));
  }
  for(const r of c.roles.filter(r=>r.kind==='stem')){
   const cell=chart.cells[r.palace];assert.equal(r.hosted?cell.heavenExtra:cell.heaven,r.positionStem);
   if(r.realStem==='甲'){jia++;assert.equal(r.identityAdoption,'pending');assert.equal(r.positionStem,{'甲子':'戊','甲戌':'己','甲申':'庚','甲午':'辛','甲辰':'壬','甲寅':'癸'}[r.identityGz]);}
   if(r.hosted)hosted++;
  }
  assert.equal(JSON.stringify(chart),before);
 }
 assert(jia>0);assert(hosted>0);
});
