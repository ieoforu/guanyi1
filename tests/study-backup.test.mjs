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

test('研习日期随备份恢复，未标日期的旧札记不沿用其他内容的日期',()=>{
  const current={saved:[1],learned:[],notes:{1:'初读',2:'相同',3:'保留'},records:[],
    times:{'saved.1':300,'notes.1':400,'notes.2':500,'notes.3':600}};
  const old={version:1,saved:[1,2],learned:[4],notes:{1:'改写',2:'相同'},records:[]};
  const merged=mergeStudyBackup(current,old);
  assert.deepEqual(merged.times,{'saved.1':300,'notes.2':500,'notes.3':600});
  const backup={...old,times:{'saved.1':200,'saved.2':400,'notes.1':250,
    'learned.4':1e20,'learned.5':800,'notes.3':1000,'notes.2':'999'}};
  const restored=mergeStudyBackup(current,backup);
  assert.deepEqual(restored.times,{...merged.times,'saved.2':400,'notes.1':250});
  assert.equal(current.times['notes.1'],400);
  assert.deepEqual(mergeStudyBackup(restored,backup).times,restored.times);
});
