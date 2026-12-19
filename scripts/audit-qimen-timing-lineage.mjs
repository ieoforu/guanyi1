// Inspect source adoption without treating catalog records or search excerpts
// as a checked original. No source file or production rule is modified.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import lineage from './research/qimen-faqiao-lineage.json' with {type:'json'};
import fixtures from '../tests/fixtures/qimen/external-0.2.1.json' with {type:'json'};
import {castQimen} from '../src/qimen.js';
import {buildModernStudy} from '../src/qimenModern.js';
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
const pdf=process.argv[2];
if(!pdf)throw new Error('请提供私存SQ-2011 PDF，以核对仍在采用的现代见证版本。');
assert.equal(createHash('sha256').update(await readFile(pdf)).digest('hex'),lineage.activeWitness.sha256);
assert.equal(lineage.promotedToProduction,false);
assert(lineage.leads.every(l=>l.adoptedAsRule===false&&l.originalPagesRead===false));
assert(!MODERN_STUDY.sources.some(s=>s.id.startsWith('FAQIAO-')));
let example=null;
for(const row of fixtures.fixtures){
 const chart=castQimen(row.input);
 if(chart.xun!=='甲子'||chart.chief.starTarget!==6)continue;
 const before=JSON.stringify(chart),s=buildModernStudy(chart,{category:'求职',methodCase:'civil-job-self'}),t=s.timing;
 const route=t.routes.find(r=>r.id==='CHIEF-VOID');
 assert.deepEqual(route.candidates,['戌','亥']);assert.equal(route.sourceId,'SQ-TIMING');
 assert.equal(t.computedDate,null);assert.equal(t.unit,null);assert.equal(t.selectedMethod,null);
 assert.equal(JSON.stringify(chart),before);
 example={input:row.input,xun:chart.xun,chiefPalace:chart.chief.starTarget,voidCoverage:t.chief.voidCoverage,candidates:route.candidates,computedDate:t.computedDate,selectedMethod:t.selectedMethod};
 break;
}
assert(example,'固定日期盘中未找到本段全空条件例');
process.stdout.write(JSON.stringify({schema:'GY-QM-TIMING-LINEAGE-AUDIT-1',lineage,activePrimarySource:MODERN_STUDY.primarySource,modernWitnessDigestVerified:true,currentRuleExample:example,
 scope:'核来源采用状态、固定见证文件摘要及一个真实日期盘的条件输出；不声称已取得古籍原本、校定异文或验证预测效果。'},null,2)+'\n');
