import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {MODERN_STUDY,MODERN_CASES} from '../src/data/qimenModernStudy.js';
import {castQimen} from '../src/qimen.js';
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {inspectLoanApplication} from './research/qimen-loan-application.mjs';
import {auditLoanSourceCases} from './research/qimen-loan-source-cases.mjs';
const paths=process.argv.slice(2);if(paths.length!==2)throw new Error('用法：node scripts/audit-qimen-loan-application.mjs <私存SQ-2011.pdf> <私存KW-2004.pdf>');
const verifiedSources=[];
for(const [i,id] of ['SQ-2011','KW-2004'].entries()){
 const bytes=await readFile(paths[i]),source=MODERN_STUDY.sources.find(s=>s.id===id),sha256=createHash('sha256').update(bytes).digest('hex');
 assert.equal(sha256,source.sha256);assert.equal(bytes.length,source.bytes);verifiedSources.push({id,bytes:bytes.length,sha256});
}
const audit=auditLoanSourceCases();assert(audit.cases.every(c=>c.chartFieldsMatch));
assert(!MODERN_CASES.some(c=>/loan-application/.test(c.id)));
const distribution={total:0,relationKinds:{},relationSupport:0,relationConstraint:0,relationUnspecified:0,supportWithVoidOverlap:0,supportWithFullVoidCoverage:0,samePalaceWithVoidOverlap:0};
for(const fixture of fixtures.fixtures){
 const chart=castQimen(fixture.input),before=JSON.stringify(chart),inspection=inspectLoanApplication(chart);assert.equal(JSON.stringify(chart),before);
 const kind=inspection.relation.kind,s=inspection.coexistence;distribution.total++;distribution.relationKinds[kind]=(distribution.relationKinds[kind]||0)+1;
 if(s.relationSupport)distribution.relationSupport++;else if(s.relationConstraint)distribution.relationConstraint++;else distribution.relationUnspecified++;
 if(s.relationSupport&&s.voidOverlap)distribution.supportWithVoidOverlap++;
 if(s.relationSupport&&inspection.voids.anyFullCoverage)distribution.supportWithFullVoidCoverage++;
 if(kind==='same-palace'&&s.voidOverlap)distribution.samePalaceWithVoidOverlap++;
}
process.stdout.write(JSON.stringify({...audit,verifiedSources,distribution,
 distributionBoundary:'固定日期盘仅统计条件覆盖与并存，不是真实贷款申请样本，不据盘量决定采用规则或计算准确率。'},null,2)+'\n');
