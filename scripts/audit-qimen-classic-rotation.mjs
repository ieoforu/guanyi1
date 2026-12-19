import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import fixture from '../tests/fixtures/qimen/classic-rotation-selected.json' with {type:'json'};
import witnesses from '../src/data/qimenWitnesses.json' with {type:'json'};
import {buildQimenPlate,RING} from '../src/qimen.js';
const root=process.argv[2];if(!root)throw new Error('请提供私存古籍PDF目录。');
const bytes=await readFile(join(root,'dunjia-yanyi-v1.pdf'));
assert.equal(createHash('sha256').update(bytes).digest('hex'),fixture.sourceSha256);
let checkedFields=0;
for(const row of fixture.initialCases){const c=buildQimenPlate(row);for(const key of ['origin','star','door']){assert.equal(c.chief[key],row[key]);checkedFields++;}if(row.host){assert.equal(c.chief.starTarget,row.host);assert.equal(c.chief.doorTarget,row.host);checkedFields+=2;}}
for(const row of fixture.movementCases){const c=buildQimenPlate(row);for(const key of ['starTarget','doorTarget']){assert.equal(c.chief[key],row[key]);checkedFields++;}for(const [stem,palace]of Object.entries(row.qi)){assert.equal(RING.find(n=>c.cells[n].heaven===stem||c.cells[n].heavenExtra===stem),palace);checkedFields++;}}
const pages=witnesses.witnesses.filter(w=>w.sourceId===fixture.sourceId&&fixture.manualPages.includes(w.page));
for(const page of pages){const preview=await readFile(new URL('../public'+page.preview,import.meta.url));assert.equal(createHash('sha256').update(preview).digest('hex'),page.previewSha256);}
process.stdout.write(JSON.stringify({schema:'GY-QM-CLASSIC-ROTATION-AUDIT-1',witnessVersion:witnesses.version,sourceSha256:fixture.sourceSha256,sourceBytes:bytes.length,checkedPages:pages.map(p=>p.page),initialExamples:fixture.initialCases.length,movementExamples:fixture.movementCases.length,checkedFields,previewDigestsVerified:true,numericalRulesChanged:false,accuracy:null,boundary:fixture.boundary+' 所核字段不是全盘逐格核验；旬首与逐时例可能共用位置，不能按例数当作独立验证样本。'},null,2)+'\n');
