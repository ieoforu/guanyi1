// Read-only audit of a browser-exported archive. Never repair/reseal records.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {verifyQimenRecord,canonicalJson} from '../src/qimenAudit.js';
import {prepareQimenImport,buildResultMaskedPacket} from '../src/qimenValidation.js';
const path=process.argv[2],maskedPath=process.argv[3],baselinePath=process.argv[4];
if(!path)throw new Error('用法：node scripts/verify-qimen-archive.mjs <原始档案.json> [页面导出的遮蔽包.json] [此前完整档案.json]');
const bytes=fs.readFileSync(path),text=bytes.toString('utf8').replace(/^\uFEFF/,''),archive=JSON.parse(text);
assert(Array.isArray(archive.records),'必须提供带records数组的档案备份');
const before=canonicalJson(archive),result={schema:'GY-QM-ARCHIVE-VERIFICATION-1',archiveSchema:archive.schema,
 bytes:bytes.length,fileSha256:crypto.createHash('sha256').update(bytes).digest('hex'),records:archive.records.length,
 statuses:{valid:0,invalid:0,legacy:0},purposeCounts:{},reportVersions:{},events:0,independentReadings:0};
for(const record of archive.records){
 const a=await verifyQimenRecord(record);result.statuses[a.status]++;
 const purpose=record.report?.caseInfo?.purpose||'未标注',version=record.report?.reportVersion||'未记录';
 result.purposeCounts[purpose]=(result.purposeCounts[purpose]||0)+1;result.reportVersions[version]=(result.reportVersions[version]||0)+1;
 result.events+=record.events?.length||0;result.independentReadings+=record.readings?.length||0;
}
assert.equal(result.statuses.invalid,0,'存在封存或事件链不一致，停止后续导入演练');
const imported=await prepareQimenImport(text,[]);
assert.equal(imported.records.length,archive.records.length);
// Import preparation may explicitly mark legacy records; compare sealed records
// only, preserving the same meaning as the app's historical import workflow.
const importedMap=new Map(imported.records.map(r=>[r.id,r]));
for(const r of archive.records)if(r.seal)assert.equal(canonicalJson(importedMap.get(r.id)),canonicalJson(r));
result.readOnlyImportCheck='passed';
const regenerated=await buildResultMaskedPacket(archive.records);
result.masked={excludedTests:regenerated.excludedTests,cases:regenerated.cases.length};
if(maskedPath){
 const actual=JSON.parse(fs.readFileSync(maskedPath,'utf8').replace(/^\uFEFF/,''));
 const stripTime=p=>{const copy=structuredClone(p);delete copy.exportedAt;return copy;};
 assert.equal(canonicalJson(stripTime(actual)),canonicalJson(stripTime(regenerated)),'页面遮蔽包与档案重建内容不同');
 result.masked.matchesBrowserExport=true;
}
if(baselinePath){
 const baselineBytes=fs.readFileSync(baselinePath),baseline=JSON.parse(baselineBytes.toString('utf8').replace(/^\uFEFF/,''));
 assert(Array.isArray(baseline.records),'基线必须是完整档案');
 const current=new Map(archive.records.map(r=>[r.id,r])),seen=new Set();
 let unchanged=0,extended=0;
 for(const old of baseline.records){
  assert(!seen.has(old.id),'基线存在重复档案编号');seen.add(old.id);
  assert.equal((await verifyQimenRecord(old)).status,'valid','基线自身未通过封存校验');
  const next=current.get(old.id);assert(next,'已有档案在新导出中缺失');
  assert.equal(canonicalJson(next.report),canonicalJson(old.report),'已有原始报告发生改变');
  assert.equal(canonicalJson(next.seal),canonicalJson(old.seal),'已有原始封存发生改变');
  assert(next.events.length>=old.events.length,'已有追加历史被缩短');
  assert.equal(canonicalJson(next.events.slice(0,old.events.length)),canonicalJson(old.events),'已有追加历史前缀发生改变');
  if(next.events.length===old.events.length){assert.equal(canonicalJson(next),canonicalJson(old),'无追加事件却发生档案改变');unchanged++;}
  else extended++;
 }
 assert(fs.readFileSync(baselinePath).equals(baselineBytes));
 result.baseline={fileSha256:crypto.createHash('sha256').update(baselineBytes).digest('hex'),records:baseline.records.length,unchanged,historyExtended:extended,newRecords:archive.records.length-baseline.records.length,originalFileUnchanged:true};
}
assert.equal(canonicalJson(archive),before);
assert(fs.readFileSync(path).equals(bytes));result.originalFileUnchanged=true;
result.boundary='只核本地摘要一致、追加历史结构及导入演练与遮蔽输出；不证明可信时间戳、人员独立、现实结果真实性或预测准确率。演练未写浏览器、修改档案或重新封存。';
process.stdout.write(JSON.stringify(result,null,2)+'\n');
