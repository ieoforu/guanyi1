// SQ-2011 p.190 has a separate adverse premise. Audit its missing evidence,
// not the complement of the successful route and not forecast efficacy.
import assert from 'node:assert/strict';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
const result={schema:'GY-QM-JOB-ADVERSE-PREMISE-AUDIT-1',source:{sourceId:'SQ-2011',printedPages:[146,190],pdfPages:[164,208]},plates:0,
 conflict:{true:0,false:0,null:0},localSupportWhenConflict:{},localFalsePartsWhenConflict:{},localPendingPartsWhenConflict:{},examples:{},adverseRoute:{true:0,false:0,null:0}};
const inc=(bag,key)=>bag[key]=(bag[key]||0)+1;
for(const row of fixtures.fixtures){
 const chart=castQimen(row.input),before=JSON.stringify(chart),s=buildModernStudy(chart,{category:'求职',methodCase:'civil-job-self'});
 const path=s.reading.synthesis.paths.find(p=>p.roleId==='self'),adverse=path.routes.find(r=>r.id==='adverse'),smooth=path.routes.find(r=>r.id==='smooth');
 const own=adverse.parts.find(p=>p.id==='own-unfavourable'),conflict=adverse.parts.find(p=>p.id==='work-opposes-self');
 const local=smooth.parts.filter(p=>p.id!=='relation');
 assert.equal(local.length,5);assert.equal(own.met,null);assert.notEqual(adverse.met,true);assert.equal(JSON.stringify(chart),before);
 inc(result.conflict,String(conflict.met));inc(result.adverseRoute,String(adverse.met));result.plates++;
 if(conflict.met===true){
  const kind=local.every(p=>p.met===true)?'local-support-complete':local.some(p=>p.met===false)?'local-support-false':'local-support-pending';
  inc(result.localSupportWhenConflict,kind);
  for(const p of local){if(p.met===false)inc(result.localFalsePartsWhenConflict,p.id);if(p.met===null)inc(result.localPendingPartsWhenConflict,p.id);}
  result.examples[kind]??={date:row.input,localParts:structuredClone(local),conflict:structuredClone(conflict),own:structuredClone(own)};
 }
}
assert.equal(result.plates,1080);
assert.equal(Object.values(result.conflict).reduce((a,b)=>a+b,0),1080);
assert.equal(Object.values(result.localSupportWhenConflict).reduce((a,b)=>a+b,0),result.conflict.true);
result.logicalBoundary=[
 '顺利条文登记的是一组充分支持条件；缺少其中一项，不能推导出原文负向条文的独立前提已成立。',
 '工作宫冲克仅为负向条文的一部分；即使关系对应，仍缺本人不得天时地利的明确采用依据。',
 'null表示方法或采用前提未核；false表示当前所列条件未满足，两者均不等于现实落选。',
 '工作宫无冲克时，不利路径的合取条件可为false，仍不证明一定录用。',
 '各支持缺项可重叠，不按缺项数、格局名数量或状态多数表决成败。'
];
result.nextEvidence='需要同体系明确说明负向自身前提的组成、月令与落宫作用及例外，或具有完整论证且盘式可核的不同实例。不能用正向条件的逻辑取反补齐。';
result.scope='固定1080日期盘、无年命本人文职模型。定位程序覆盖缺口，不是真实求职结果样本。';
result.accuracy=null;process.stdout.write(JSON.stringify(result,null,2)+'\n');
