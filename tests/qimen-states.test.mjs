import test from 'node:test';
import assert from 'node:assert/strict';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {stemLifeState,phaseState,analyzeQimenStates} from '../src/qimenStates.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
import fixture from './fixtures/qimen/states-book-tables.json' with {type:'json'};
import {qimenMarkdown} from '../src/qimenExport.js';
import {sealQimenRecord,verifyQimenRecord} from '../src/qimenAudit.js';

test('十干120状态与配套正文手录表一致，并逐项核对主本50个关键点',()=>{
 for(const [stem,row] of Object.entries(fixture.stemRows)){
  assert.deepEqual([...fixture.branches].map(b=>stemLifeState(stem,b)),row.split(' '),stem);
  for(const [state,branch] of Object.entries(fixture.primaryKeys[stem]))assert.equal(stemLifeState(stem,branch),state,stem+branch);
 }
 assert.equal(stemLifeState('癸','未'),'墓');assert.throws(()=>stemLifeState('甲','乾'),/明确地支/);
});

test('天蓬十二月逐支对应主本实例，九星不误用普通五行旺相休囚死',()=>{
 const monthly={子:'水',丑:'土',寅:'木',卯:'木',辰:'土',巳:'火',午:'火',未:'土',申:'金',酉:'金',戌:'土',亥:'水'};
 assert.deepEqual([...fixture.branches].map(b=>phaseState('水',monthly[b],'star')),fixture.tianpengMonths.row.split(' '));
 assert.equal(phaseState('水','金','star'),'废');assert.equal(phaseState('水','金'),'相');
 assert.equal(phaseState('土','木','star'),'囚');assert.equal(phaseState('土','木'),'死');assert.throws(()=>phaseState('土','木','mixed'),/规则无效/);
});

test('同宫双支、随禽寄干与九星伴星分别保留，状态计算不修改基础盘',()=>{
 const chart=castQimen('1995-09-12T07:30'),before=JSON.stringify(chart),states=analyzeQimenStates(chart),qian=states.palaces.find(p=>p.number===6);
 assert.equal(states.monthBranch,'酉');assert.equal(states.monthElement,'金');assert.equal(qian.star.name,'天芮');assert.equal(qian.companion.name,'天禽');assert.equal(qian.stems.length,2);assert.equal(qian.stems[1].hosted,true);
 assert.deepEqual(qian.stems[0].branchStates,[{branch:'戌',state:'冠带'},{branch:'亥',state:'临官'}]);assert.equal(qian.star.monthState,'旺');assert.equal(qian.star.palaceState,'旺');assert.equal(JSON.stringify(chart),before);
 assert.throws(()=>analyzeQimenStates({...chart,monthGz:null}),/缺少节气月支/);
});

test('死门秋旺与五行秋休、本位月强调均可见，不静默选择统一旺衰',()=>{
 const states=analyzeQimenStates(castQimen('1995-09-12T07:30')),p=states.palaces.find(p=>p.door.name==='死门');
 assert.equal(p.door.elementMonthState,'休');assert.equal(p.door.publishedSeasonState,'旺');assert.match(p.door.adoption,/差异待核/);assert.equal('score' in p.door,false);
 assert(MODERN_STUDY.compatibility.some(c=>c.id==='MC-STAR-PRIORITY'));assert(MODERN_STUDY.compatibility.some(c=>c.id==='MC-GUI-LIFE'));
 assert.equal(states.palaces.find(p=>p.number===2).door.relation.kind,'press');
});

test('新状态封存在报告内并导出，旧报告不被套入当前状态，状态改动能被摘要发现',async()=>{
 const r=makeQimenReport(castQimen('1995-09-12T07:30'),{asker:'测试',category:'回款',methodCase:'debt-collection',questions:'能否回款？',deadline:'1995-09-30',success:'实际全额到账'});
 assert.equal(r.reportVersion,'GY-QM-REPORT-0.2.68');assert.equal(r.modernStudy.states.palaces.length,8);assert.match(qimenMarkdown(r),/九星月令/);assert.match(qimenMarkdown(r),/戌：冠带、亥：临官/);
 const old=structuredClone(r);delete old.modernStudy.states;assert.doesNotMatch(qimenMarkdown(old),/逐宫状态快照/);
 const sealed=await sealQimenRecord({id:'states-snapshot',report:r,feedback:{actual:''}});sealed.report.modernStudy.states.palaces[0].star.monthState='changed';assert.equal((await verifyQimenRecord(sealed)).status,'invalid');
});

test('甲干真实身份与旬仪定位分开，不把定位干标成真实日干或代用其十二状态',()=>{
 const chart=castQimen('2026-11-16T10:00');assert.equal(chart.dayGz[0],'甲');
 const r=makeQimenReport(chart,{asker:'本人',category:'求职',methodCase:'civil-job-self',questions:'能否录用？',deadline:'2026-12-31',success:'书面录用'}),role=r.modernStudy.roles.find(x=>x.id==='self');
 assert.deepEqual(r.selection.dayIdentity,{real:'甲',position:chart.dayHidden});assert.equal(role.realStem,'甲');assert.equal(role.positionStem,chart.dayHidden);assert.match(role.symbol,/甲（遁/);
 const p=r.modernStudy.states.palaces.find(x=>x.number===role.palace);assert(p.stems.some(x=>x.stem===chart.dayHidden));assert(!p.stems.some(x=>x.stem==='甲'));assert.match(qimenMarkdown(r),/日干真实天干甲/);
});







