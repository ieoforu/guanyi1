import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {auditSourceNoticeTiming} from './research/qimen-source-notice-timing.mjs';
const paths=process.argv.slice(2);if(paths.length!==2)throw new Error('用法：node scripts/audit-qimen-notice-timing.mjs <私存SQ-2011.pdf> <私存KW-2004.pdf>');
const result=auditSourceNoticeTiming(),verifiedSources=[];
for(const [i,id]of ['SQ-2011','KW-2004'].entries()){
 const expected=result.sources.find(s=>s.sourceId===id),before=fs.readFileSync(paths[i]),hash=createHash('sha256').update(before).digest('hex');assert.equal(hash,expected.sha256);assert(before.equals(fs.readFileSync(paths[i])));verifiedSources.push({sourceId:id,sha256:hash,sourceFileUnchanged:true});
}
assert(result.sourcePlate.selectedFieldsMatch);assert.equal(result.civilTimeReconstruction.calendarMatch,false);assert.equal(result.calendarComparisons.equivalent,false);
process.stdout.write(JSON.stringify({...result,verifiedSources},null,2)+'\n');
