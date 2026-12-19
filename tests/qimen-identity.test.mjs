import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {resolveModernRoles} from '../src/qimenModern.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';
import fixture from './fixtures/qimen/jia-book-examples.json' with {type:'json'};

const form={asker:'状态界面测试',category:'求职',methodCase:'civil-job-self',purpose:'界面测试',questions:'能否取得书面录用？',deadline:'1996-06-30',success:'仅核状态显示，不作预测'};
const report=()=>makeQimenReport(castQimen('1996-06-06T10:00'),form);

test('甲日原例两张手录盘核对：历法、值符值使及日时干位置分别对应',()=>{
 assert.equal(fixture.sourceSha256,MODERN_STUDY.sources.find(x=>x.id==='SQ-2011').sha256);
 assert(MODERN_STUDY.sections.some(x=>x.id===fixture.sourceId));
 for(const e of fixture.examples){
  const c=castQimen(e.date),roles=resolveModernRoles(c,'joint-business');
  for(const key of ['yearGz','monthGz','dayGz','hourGz','dun','ju'])assert.equal(c[key],e[key],e.date+' '+key);
  assert.equal(c.dayHidden,e.dayInstrument);assert.equal(c.hidden,e.hourInstrument);
  assert.equal(c.chief.star,e.chiefStar);assert.equal(c.chief.starTarget,e.chiefTarget);assert.equal(c.chief.door,e.door);assert.equal(c.chief.doorNumeric,e.doorNumeric);assert.equal(c.chief.doorTarget,e.doorTarget);
  assert.equal(roles.find(x=>x.id==='self').palace,e.dayPalace);assert.equal(roles.find(x=>x.id==='partner').palace,e.hourPalace);
  assert.notEqual(c.dayHidden,c.hidden,'日甲定位不能误借时旬仪');
 }
});

test('真实甲与定位己在同一午支的状态不同，分栏不冒名，也不把状态用于确定录用',()=>{
 const r=report(),[i]=r.modernStudy.states.identities;
 assert.equal(i.real.stem,'甲');assert.equal(i.position.stem,'己');assert.equal(i.palace,9);
 assert.equal(i.real.monthLife,'死');assert.equal(i.position.monthLife,'临官');
 assert.deepEqual(i.real.branchStates,[{branch:'午',state:'死'}]);assert.deepEqual(i.position.branchStates,[{branch:'午',state:'临官'}]);
 assert.equal(i.real.monthState,'休');assert.equal(i.position.monthState,'相');assert(i.sourceIds.includes('SQ-JIA-EXAMPLES'));
 assert.equal(r.modernStudy.prediction,false);assert(r.questions.every(x=>x.status==='未形成可验证预测'));
});

test('天蓬午月原例的普通五行囚与九星专用休并列，不覆盖既有星状态',()=>{
 const r=report(),p=r.modernStudy.states.palaces.find(x=>x.number===9),e=fixture.examples[1];
 assert.equal(p.star.name,e.ordinaryStarState.star);assert.equal(p.star.elementMonthState,e.ordinaryStarState.state);assert.equal(p.star.monthState,'休');assert.equal(p.star.palaceState,'休');
 assert.equal(r.modernStudy.states.version,'GY-QM-STATES-0.2');assert(r.modernStudy.conflicts.some(x=>x.id==='MC-STAR-SEASON'));
 const md=qimenMarkdown(r);assert.match(md,/真实干甲：五行月令休，月支十二状态死；落宫午：死/);assert.match(md,/定位仪己：五行月令相，月支十二状态临官；落宫午：临官/);assert.match(md,/天蓬：九星月令休，九星落宫休，星五行季态囚/);
});

test('历史报告缺少新增分栏时只导出原快照，新增甲身份状态篡改会被校验发现',async()=>{
 const r=report(),old=structuredClone(r);old.reportVersion='GY-QM-REPORT-0.2.8';delete old.modernStudy.states.identities;
 for(const p of old.modernStudy.states.palaces)for(const s of [p.star,p.companion].filter(Boolean))delete s.elementMonthState;
 const md=qimenMarkdown(old);assert.doesNotMatch(md,/真实干与定位仪分别核对|九星落宫[^\n]*，星五行季态|真实干甲：/);assert.match(md,/九星月令/);
 const sealed=await sealQimenRecord({id:'identity-state-test',report:r,feedback:{actual:''}});assert.equal((await verifyQimenRecord(sealed)).status,'valid');
 sealed.report.modernStudy.states.identities[0].real.monthLife='临官';assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});

test('时甲另列真实身份；非甲角色不生成多余分栏，已知原例不扩展甲主体吉格',()=>{
 let c;
 for(let hour=0;hour<24;hour++){const x=castQimen('2026-11-16T'+String(hour).padStart(2,'0')+':00');if(x.hourGz[0]==='甲'){c=x;break;}}
 // This date is in 2026; do not reuse the 1996 source example's deadline.
 assert(c);const r=makeQimenReport(c,{...form,category:'合作',methodCase:'joint-business',deadline:'2026-12-31'}),i=r.modernStudy.states.identities.find(x=>x.roleId==='partner');
 assert.equal(i.real.stem,'甲');assert.equal(i.position.stem,c.hidden);assert(!i.sourceIds.includes('SQ-JIA-EXAMPLES'),'日甲两例不冒充时甲格局证据');
 assert(r.modernStudy.reading.compounds.every(x=>x.met!==true));
 const ordinary=makeQimenReport(castQimen('2026-01-01T12:00'),{...form,category:'合作',methodCase:'joint-business',deadline:'2026-12-31'});assert.deepEqual(ordinary.modernStudy.states.identities,[]);
});
