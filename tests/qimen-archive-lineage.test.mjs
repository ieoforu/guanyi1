import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {castQimen,makeQimenReport} from '../src/qimen.js';
import {sealQimenRecord,appendQimenFeedback,verifyQimenRecord} from '../src/qimenAudit.js';
import {buildResultMaskedPacket} from '../src/qimenValidation.js';

test('档案基线比较允许合法追加，拒绝有效重封存的改写及缺失旧记录',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'guanyi-lineage-'));
 const names=['current.json','masked.json','baseline.json'],files=names.map(n=>path.join(root,n));
 try{
  const report=makeQimenReport(castQimen('2026-01-15T08:00'),{asker:'档案基线合成测试',purpose:'界面测试',category:'求职',methodCase:'civil-job-self',questions:'能否取得这份工作？',success:'取得所问工作',deadline:'2026-12-31'});
  report.createdAt='2026-01-15T01:00:00Z';
  const old=await sealQimenRecord({id:'lineage-test',report,feedback:{result:'未到期',timing:'未核实',actual:''}},{at:report.createdAt});
  await fs.writeFile(files[2],JSON.stringify({schema:3,records:[old]}));
  const script=fileURLToPath(new URL('../scripts/verify-qimen-archive.mjs',import.meta.url));
  const run=async records=>{
   await fs.writeFile(files[0],JSON.stringify({schema:3,records}));
   await fs.writeFile(files[1],JSON.stringify(await buildResultMaskedPacket(records)));
   return spawnSync(process.execPath,[script,...files],{encoding:'utf8',timeout:15000});
  };
  const next=await appendQimenFeedback(old,{result:'未到期',timing:'未核实',actual:'仅合成追加测试'},'2026-01-16T01:00:00Z');
  const appended=await run([next]);assert.equal(appended.status,0,appended.stderr);assert.equal(JSON.parse(appended.stdout).baseline.historyExtended,1);
  const resealed=await sealQimenRecord({id:old.id,report:{...report,caseInfo:{...report.caseInfo,asker:'重新封存的改写'}},feedback:old.feedback},{at:report.createdAt});
  assert.equal((await verifyQimenRecord(resealed)).status,'valid');
  const rewritten=await run([resealed]);assert.notEqual(rewritten.status,0);assert.match(rewritten.stderr,/已有原始报告发生改变/);
  const missing=await run([]);assert.notEqual(missing.status,0);assert.match(missing.stderr,/已有档案在新导出中缺失/);
 }finally{
  for(const file of files)await fs.unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e;});
  await fs.rmdir(root);
 }
});
