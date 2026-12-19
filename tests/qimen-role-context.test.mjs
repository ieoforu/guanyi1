import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from './fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {roleContextLines} from '../src/qimenRoleContext.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';
const form={asker:'角色状态测试',category:'回款',methodCase:'debt-collection',purpose:'界面测试',deadline:'2026-12-31',questions:'这笔借款能否追回？',success:'这笔借款至少部分实际收回'};
test('1080盘角色环境保留共宫、天乙星和天禽身份，不改变原盘或引入成败分值',()=>{
 let companion=0,shared=0;
 for(const f of fixtures.fixtures){
  const chart=castQimen(f.input),before=JSON.stringify(chart),s=buildModernStudy(chart,form),c=s.roleContext;
  assert.equal(JSON.stringify(chart),before);assert.equal(c.groups.flatMap(g=>g.roles).length,3);assert.equal(new Set(c.groups.map(g=>g.palace)).size,c.groups.length);
  for(const g of c.groups){
   if(g.stars.length>1)companion++;if(g.roles.length>1)shared++;
   assert(g.stars.every(star=>star.elementMonthState&&star.monthState&&star.palaceState));
   for(const r of g.roles){assert.equal(r.ownStem,null);if(r.starIdentity)assert(g.stars.some(star=>star.name===r.starIdentity));}
  }
  assert(!Object.hasOwn(c,'outcome'));assert(!Object.hasOwn(c,'score'));
 }
 assert(companion>0&&shared>0);
});
test('角色环境说明导出同源，旧档不补造；篡改和遮蔽包边界仍成立',async()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),form),before=JSON.stringify(r),md=qimenMarkdown(r);
 for(const line of roleContextLines(r.modernStudy.roleContext))assert(md.includes(line));
 assert.match(md,/欠债方取用星为天芮/);assert.match(md,/不自动作为本宫每个角色的本人状态/);assert.equal(JSON.stringify(r),before);
 const old=structuredClone(r);delete old.modernStudy.roleContext;assert.doesNotMatch(qimenMarkdown(old),/GY-QM-ROLE-CONTEXT/);
 const record=await sealQimenRecord({id:'role-context',report:r,feedback:{actual:''}}),packet=await buildResultMaskedPacket([record]);
 assert.doesNotMatch(JSON.stringify(packet),/GY-QM-ROLE-CONTEXT/);
 record.report.modernStudy.roleContext.groups[0].spirit='篡改';assert.equal((await verifyQimenRecord(record)).status,'invalid');
});
test('甲主体环境不把定位仪改标成真实干，角色快照不持有状态对象引用',()=>{
 const chart=castQimen('2026-01-01T02:00'),s=buildModernStudy(chart,{category:'求职',methodCase:'civil-job-self',natalGz:'甲寅'});
 const r=s.roleContext.groups.flatMap(g=>g.roles).find(r=>r.id==='natal');assert.equal(r.ownStem.realStem,'甲');assert.equal(r.ownStem.positionStem,'癸');assert.equal(r.ownStem.identity.real.stem,'甲');
 const before=JSON.stringify(s.roleContext);s.states.palaces[0].star.name='变更';assert.equal(JSON.stringify(s.roleContext),before);
});
