import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeJobPalaceOpposition} from '../src/qimenPalaceOpposition.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildJobSynthesis} from '../src/qimenJobSynthesis.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import external from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
const form={asker:'冲宫边界核验',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',questions:'能否取得这份工作？',deadline:'2026-12-31',success:'只核盘面与条文，不作预测'};
test('外八宫64种位置：方位对冲对称、同宫不冲，中五不能用五加五误判',()=>{
 const n=[1,8,3,4,9,2,7,6],pairs=new Set(['1-9','9-1','8-2','2-8','3-7','7-3','4-6','6-4']);
 for(const a of n)for(const b of n){const x=analyzeJobPalaceOpposition({palace:a,label:'工作',palaceName:''},{palace:b,label:'本人',palaceName:''});assert.equal(x.geometric,pairs.has(`${a}-${b}`));assert.equal(x.adopted,[2,8].includes(a)&&a!==b&&a+b===10?null:pairs.has(`${a}-${b}`));}
 assert.throws(()=>analyzeJobPalaceOpposition({palace:5},{palace:5}),/中五/);
});
test('原书196—197页日期盘对应二八位置，但不以调动例替代求职成败或卖货规则',()=>{
 const chart=castQimen('1997-04-15T10:00'),s=buildModernStudy(chart,form);
 assert.equal(s.roles.find(r=>r.id==='self').palace,2);assert.equal(s.roles.find(r=>r.id==='work').palace,8);
 const r=s.relations[0];assert.equal(r.kind,'same-element');assert(r.opposition.geometric);assert.equal(r.opposition.adopted,null);
 const a=s.reading.synthesis.paths[0].routes.find(r=>r.id==='adverse');assert.equal(a.met,null);assert.equal(a.parts[1].met,null);
 assert.match(a.parts[1].facts.join('；'),/202页卖货另有反吟限制/);
 const fanyin=structuredClone(chart);fanyin.starFanyin=true;fanyin.doorFanyin=true;assert.equal(buildModernStudy(fanyin,form).relations[0].opposition.adopted,null);
});
test('1080实际日期盘：相克方向与方位对冲并存，不能覆盖另一条努力路径',()=>{
 const coverage={same:0,pending28:0,reverseAndOpposite:0,none:0,controls:0};
 for(const f of external.fixtures){const chart=castQimen(f.input),before=JSON.stringify(chart),s=buildModernStudy(chart,form),r=s.relations[0],p=s.reading.synthesis.paths[0],a=p.routes.find(x=>x.id==='adverse'),e=p.routes.find(x=>x.id==='effort');
  if(r.kind==='same-palace'){coverage.same++;assert.equal(r.opposition.geometric,false);assert.equal(a.parts[1].met,false);}
  if(r.opposition.adopted===null){coverage.pending28++;assert.equal(r.kind,'same-element');assert.equal(a.parts[1].met,null);}
  if(r.kind==='controlled-by'&&r.opposition.adopted===true){coverage.reverseAndOpposite++;assert.equal(a.parts[1].met,true);assert.equal(e.parts[0].met,true);assert.equal(a.parts[0].met,null);}
  if(r.kind!=='controls'&&!r.opposition.geometric){coverage.none++;assert.equal(a.met,false);assert.equal(a.parts[0].met,null);}
  if(r.kind==='controls'){coverage.controls++;assert.equal(a.parts[1].met,true);}
  assert.notEqual(a.met,true);assert.equal(s.reading.synthesis.outcome,null);assert.equal(JSON.stringify(chart),before);
 }
 assert(Object.values(coverage).every(n=>n>0),JSON.stringify(coverage));
});
test('原文页码、二八边界随报告封存，历史无字段不补算，遮蔽包不带本局采用结果',async()=>{
 const r=makeQimenReport(castQimen('1997-04-15T10:00'),form),s=r.modernStudy;
 const ref=s.relations[0].opposition.sourceRefs[0];assert(MODERN_STUDY.sections.some(x=>x.id===ref.sectionId));
 assert.match(qimenMarkdown(r),/SQ-PALACE-OPPOSITION 正文102、146、190、197、202页/);
 const legacy=structuredClone(s);delete legacy.relations[0].opposition;
 const old=buildJobSynthesis(legacy,legacy.reading.compounds);assert(!old.paths[0].opposition);assert.equal(old.paths[0].routes[2].parts[1].met,null);
 const sealed=await sealQimenRecord({id:'opposition',report:{...r,caseInfo:{...r.caseInfo,purpose:'前瞻观察'}},feedback:{actual:''}});
 const packet=await buildResultMaskedPacket([sealed]);assert.doesNotMatch(JSON.stringify(packet),/"geometric"|"adopted"|GY-QM-PALACE-OPPOSITION-0.1/);
 sealed.report.questions[0].reasoning.synthesis.paths[0].opposition.adopted=true;assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});
