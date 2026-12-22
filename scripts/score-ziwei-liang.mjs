// Offline, paired evaluation. The person collecting outcomes gets only "sheet"
// output. Keep predictions separate and freeze them before collecting replies.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export const modes=['基准','中州参考','梁氏飞星参考','观易综合'];
const choices=['会','不会','弃判','过宽'];
function date(s) {
  return typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10)===s;
}
function ids(records){
  assert.ok(Array.isArray(records)&&records.length,'缺少案例');
  const keys=new Set();
  for(const {id} of records){
    assert.ok(typeof id==='string'&&id.trim()&&!keys.has(id),'编号缺失或重复');
    keys.add(id);
  }
  return keys;
}

export function blindSheet(records){
  ids(records);
  return records.map(({id,event,criterion,start,end,locked,independent,predictions})=>{
    assert.equal(independent,true,'开发样本不参与盲测');
    assert.ok([event,criterion].every(s=>typeof s==='string'&&s.trim()),'事件或完成标准缺失');
    assert.ok(date(locked)&&date(start)&&date(end)&&locked<start&&start<=end,'题目未提前固定或区间错误');
    for (const m of modes)assert.ok(choices.includes(predictions?.[m]),'每项须有四种明确判断');
    return {id,event,criterion,start,end};
  });
}

export function score(records,outcomes) {
  const sheet=blindSheet(records);
  ids(outcomes);
  const results=new Map(outcomes.map(r=>[r.id,r]));
  assert.equal(results.size,sheet.length,'未回收也须注明缺资料，不能只统计成功样本');
  const totals=Object.fromEntries(modes.map(m=>[m,{total:sheet.length,hit:0,correctNegative:0,falseAlarm:0,miss:0,abstain:0,broad:0,unknown:0}]));
  for (const [i,task] of sheet.entries()) {
    const receipt=results.get(task.id);
    assert.ok(receipt&&Object.entries(task).every(([k,v])=>receipt[k]===v),'题目、时间或标准变化');
    assert.ok(['发生','未发生','缺资料'].includes(receipt.result),'结果不明');
    if (receipt.result!=='缺资料') assert.ok(date(receipt.reviewed)&&receipt.reviewed>task.end,'观察期未结束');
    for (const m of modes) {
      const p=records[i].predictions[m];
      const category=receipt.result==='缺资料'?'unknown':p==='弃判'?'abstain':p==='过宽'?'broad':
        receipt.result==='发生'?(p==='会'?'hit':'miss'):(p==='会'?'falseAlarm':'correctNegative');
      totals[m][category]++;
    }
  }
  for(const t of Object.values(totals)){
    t.judged=t.hit+t.correctNegative+t.falseAlarm+t.miss;
    t.correct=t.hit+t.correctNegative;
    t.accuracy=t.judged?t.correct/t.judged:null;
    t.coverage=t.total>t.unknown?t.judged/(t.total-t.unknown):null;
  }
  return totals;
}

if(fileURLToPath(import.meta.url)===process.argv[1]){
  const [, ,action,path,results]=process.argv;
  assert.ok(action==='sheet'||action==='score','用法见 docs/ziwei-liang/release.md');
  const read=file=>JSON.parse(readFileSync(file,'utf8'));
  const output=action==='sheet'?blindSheet(read(path)):score(read(path),read(results));
  console.log(JSON.stringify(output,null,2));
}
