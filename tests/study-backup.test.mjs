import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeStudyBackup} from '../src/studyBackup.js';

test('研习备份中空记录和非数组爻值不阻断有效数据，原存档在计算时保持原样',()=>{
  const existing={id:1,values:[6,7,8,9,7,8],date:'2026-12-19',question:'合成原记录'};
  const current={saved:[1],learned:[],notes:{1:'原来的札记'},records:[existing]};
  const backup={version:1,saved:[2,1],learned:[2],notes:{1:'备份札记','2.5':'无效卦号'},
    records:[null,{...existing,id:2,values:'678978'},{...existing,question:'重复原记录'},{...existing,id:3}]};
  const merged=mergeStudyBackup(current,backup);
  assert.deepEqual(merged.saved,[1,2]);
  assert.deepEqual(merged.learned,[2]);
  assert.deepEqual(merged.notes,{1:'备份札记'});
  assert.deepEqual(merged.records.map(row=>row.id),[3,1]);
  assert.equal(merged.records[1].question,existing.question);
  assert.equal(current.notes[1],'原来的札记');
  assert.throws(()=>mergeStudyBackup(current,{...backup,notes:[]}),/格式不正确/);
});
