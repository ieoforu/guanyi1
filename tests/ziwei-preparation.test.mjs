import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareZiweiQuestion,normalizeZiweiDraft,loadZiweiDraft,saveZiweiDraft,ZIWEI_DRAFT_KEY} from '../src/ziweiPreparation.js';
import {QIMEN_CAST_ENABLED,assertQimenCastingEnabled} from '../src/availability.js';

test('奇门公开起卦开关关闭，创建入口明确拒绝新起卦',()=>{
  assert.equal(QIMEN_CAST_ENABLED,false);
  assert.throws(assertQimenCastingEnabled,/起卦暂时关闭/);
});
test('问题单保留原问题、任务和期限，两套方法不擅自生成结论',()=>{
  const packet=prepareZiweiQuestion({topic:'career',task:'event',questions:'能正式晋升吗？\r\n只有加薪算不算晋升？',period:'2027年',criterion:'正式职级变化'});
  assert.deepEqual(packet.questions.map(q=>q.question),['能正式晋升吗？','只有加薪算不算晋升？']);
  assert.equal(packet.draft.period,'2027年');assert.equal(packet.missing.length,0);
  assert.equal(packet.status,'preparation-only');
  assert.deepEqual(packet.methods.map(m=>[m.id,m.conclusion]),[['zhongzhou',null],['feixing',null]]);
  assert.equal('chart' in packet,false);
});
test('时间问题缺少范围和结果定义时，列出缺项而不是推断补齐',()=>{
  const packet=prepareZiweiQuestion({task:'timing',questions:'几月能入职？'});
  assert.deepEqual(packet.missing,['观察时间范围','怎样才算实际发生']);
  assert.equal(packet.draft.period,'');assert.match(packet.cautions[0],/时间粒度/);
});
test('结构、选择和复查各自要求不同，不能强套事件标准',()=>{
  assert.deepEqual(prepareZiweiQuestion({task:'structure',questions:'事业结构怎样？'}).missing,[]);
  assert.deepEqual(prepareZiweiQuestion({task:'decision',questions:'A还是B？'}).missing,['待比较的实际选项与约束']);
  assert.deepEqual(prepareZiweiQuestion({task:'review',questions:'为什么宫位不同？'}).missing,['原输入、原结论或需要复查的差异']);
});
test('空问题与超限问题明确拒绝，不丢弃尾部问题',()=>{
  assert.throws(()=>prepareZiweiQuestion({questions:' \n '}),/至少一个/);
  assert.throws(()=>prepareZiweiQuestion({questions:Array(9).fill('一个问题').join('\n')}),/最多整理八个/);
});
test('草稿存储与奇门档案隔离，保存后可完整恢复',()=>{
  const values=new Map([['guanyi.qimen.records.v1','历史档案原值']]);
  const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const draft={topic:'romance',task:'event',questions:'明年能确认恋爱关系吗？',period:'2027年',criterion:'双方确认',context:'目前单身'};
  assert.equal(saveZiweiDraft(storage,draft).ok,true);
  assert.deepEqual(loadZiweiDraft(storage),{state:'restored',draft});
  assert.equal(values.get('guanyi.qimen.records.v1'),'历史档案原值');
  assert.equal(values.size,2);assert.ok(values.has(ZIWEI_DRAFT_KEY));
});
test('存储满、被禁用或草稿损坏不报告保存成功，也不删除旧值',()=>{
  let writes=0;const storage={getItem:()=>'{broken',setItem:()=>{writes++;throw new Error('QuotaExceeded');}};
  assert.equal(loadZiweiDraft(storage).state,'unavailable');assert.equal(writes,0);
  assert.equal(saveZiweiDraft(storage,{questions:'原问题'}).ok,false);assert.equal(writes,1);
  assert.equal(loadZiweiDraft({getItem:()=>{throw new Error('Denied');}}).state,'unavailable');
});
test('异常草稿回到有效选项，文本作为文本保留，重要主题显式分清现实依据',()=>{
  const d=normalizeZiweiDraft({topic:'fake',task:'fake',questions:'<script>原问题</script>',context:null});
  assert.equal(d.topic,'career');assert.equal(d.task,'event');assert.equal(d.questions,'<script>原问题</script>');assert.equal(d.context,'');
  for(const topic of ['health','finance','dispute'])assert.match(prepareZiweiQuestion({topic,questions:'该怎么办？'}).cautions[0],/专业依据/);
});

test('首版草稿跨产品版本恢复，不自动重写原存储；未来不兼容格式仍明确拒绝',()=>{
  const draft={topic:'career',task:'event',questions:'升级前原问题',period:'2027年',criterion:'正式晋升',context:''};
  let writes=0;
  const storage={getItem:()=>JSON.stringify({kind:'guanyi.ziwei.draft',version:'GY-ZW-PREP-0.1.0',draft}),setItem:()=>writes++};
  assert.deepEqual(loadZiweiDraft(storage),{draft,state:'restored'});assert.equal(writes,0);
  assert.equal(loadZiweiDraft({getItem:()=>JSON.stringify({kind:'guanyi.ziwei.draft',schemaVersion:2,draft})}).state,'unavailable');
});
test('过长问题明确拒绝，不截断或遗漏后续问题',()=>{
  assert.throws(()=>prepareZiweiQuestion({questions:'甲'.repeat(1601)+'\n尾部原问题'}),/不会截掉/);
});
