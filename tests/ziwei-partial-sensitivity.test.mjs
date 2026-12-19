import {fixtureLayerQuery} from './ziwei-layer-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {synthesizeZiweiTopic} from '../src/ziweiTopicSynthesis.js';
import {compareSynthesizedReadings,compareZiweiSynthesis} from '../src/ziweiSynthesisSensitivity.js';
const findingId='source:career:power',source={title:'测试用来源',url:'https://example.com/reference'};
const fact=(branch,to='田宅')=>({id:`feixing:${branch}:权`,text:`官禄权入${to}`,roles:['事业权条件'],source,fact:{scope:'natal-palace-reference',id:`${branch}:权`,from:'官禄',fromBranchIndex:branch,kind:'权',star:'武曲',to}});
function record(id,e= fact(2),status='held'){
 return {id,label:id,result:{findings:[{id:findingId,title:'事业权',status,text:'部分资料待核',condition:{unknown:'尚未核齐'},refs:[e.id],referenceRoles:{[e.id]:['事业权条件']}}],evidence:[e]}};
}
const compare=records=>compareSynthesizedReadings(records).find(r=>r.id===findingId);
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};

test('两份均待核时比较同一宫干来源角色，原始地支事实身份仍分别保留',()=>{
 const a=record('a',fact(2)),b=record('b',fact(3,'财帛')),before=JSON.stringify([a,b]),r=compare([a,b]);
 assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.equal(r.knownDifferences.length,1);
 assert.equal(r.knownDifferences[0].left.evidenceId,'feixing:2:权');assert.equal(r.knownDifferences[0].right.evidenceId,'feixing:3:权');
 assert.deepEqual(r.values[0].knownDifferenceIds,['feixing:2:权']);assert.deepEqual(r.values[1].knownDifferenceIds,['feixing:3:权']);assert.ok(r.values.every(v=>!v.available));
 assert.equal(JSON.stringify([a,b]),before);assert.equal(r.score,undefined);
});

test('相同待核始终不算一致，错误文字、缺资料或未知覆盖元数据不冒充已核差异',()=>{
 const a=record('a'),b=record('b');b.result.findings[0].text='另一个报错';b.result.findings[0].condition.unknown='另一份未知';
 let r=compare([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.deepEqual(r.knownDifferences,[]);
 for(const x of [a,b]){x.result.evidence[0].fact={scope:'coverage',state:'held',unknown:x.id};}
 r=compare([a,b]);assert.equal(r.hasDifferences,false);
 for(const x of [a,b]){x.result.evidence[0].fact={scope:'coverage',natalStatus:'held',unknown:x.id};}
 r=compare([a,b]);assert.equal(r.hasDifferences,false);
 for(const x of [a,b]){x.result.findings[0].refs=['missing'];x.result.evidence=[];}
 r=compare([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);
});

test('完整盘对部分盘只核双方共同事实，某方缺少引用不解释为事实未出现',()=>{
 const a=record('a',fact(2),'ready'),b=record('b',fact(2,'财帛'));
 b.result.findings[0].refs.push('missing');let r=compare([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);assert.equal(r.knownDifferences.length,1);
 b.result.evidence=[];r=compare([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);assert.deepEqual(r.values[0].knownDifferenceIds,[]);
});

test('同一对照角色出现多个候选条目或引用角色不足时不任选一条作差异证明',()=>{
 const a=record('a'),b=record('b',fact(3,'财帛')),alias=fact(4,'交友');b.result.evidence.push(alias);b.result.findings[0].refs.push(alias.id);b.result.findings[0].referenceRoles[alias.id]=['事业权条件'];
 let r=compare([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,false);
 b.result.findings[0].refs.pop();b.result.evidence.pop();b.result.findings[0].referenceRoles[b.result.findings[0].refs[0]]=[];
 r=compare([a,b]);assert.equal(r.hasDifferences,false);
});

test('只使用本条引用角色，其他条目的全局角色不改变部分比较，真实来源变化仍保留',()=>{
 const a=record('a'),b=record('b');b.result.evidence[0].roles.push('其他主题路径');
 assert.equal(compare([a,b]).hasDifferences,false);
 b.result.evidence[0].source={...source,url:'https://example.com/other'};let r=compare([a,b]);assert.equal(r.status,'held');assert.equal(r.hasDifferences,true);
 b.result.evidence[0].source=source;b.result.findings[0].referenceRoles[b.result.findings[0].refs[0]].push('本条另有身份');r=compare([a,b]);assert.equal(r.hasDifferences,true);
});

test('真实出生候选均缺生年参考时，事业学业置产的已核宫干差异仍可见',()=>{
 const p=buildProfessionalChart({...input,time:'08:59',rangeEnd:'1990-06-15T09:01'});p.candidates.forEach(c=>{c.chart.rawDates.chineseDate.yearly=[];});
 for(const topic of ['career','study','home']){
  const records=p.candidates.map(c=>{const h=professionalPeriods(c,'2026-11-30');return {id:c.id,result:synthesizeZiweiTopic(buildTopicReading(c,topic,h,{date:'2026-11-30',timeIndex:0}),analyzeZiweiLayers(c,topic,h,fixtureLayerQuery(h)))};});
  const row=compareSynthesizedReadings(records).find(r=>r.id===`source:${topic}:ji-conditional-contact`);
  assert.equal(row.status,'held');assert.equal(row.hasDifferences,true);assert.ok(row.knownDifferences.length);assert.ok(row.values.every(v=>!v.available));
  assert.ok(row.knownDifferences.every(d=>[d.left,d.right].every(e=>e.fact.scope==='natal-palace-reference'||e.fact.scope==='natal-role-palace-reference')));
  const same=compareSynthesizedReadings([records[0],{...records[0],id:'same-copy'}]).find(r=>r.id===row.id);assert.equal(same.status,'held');assert.equal(same.hasDifferences,false);
 }
});

test('真实晚子双候选中，已核与课件待核并存时展示双方原始关系，不覆盖待核结论',async()=>{
 const p=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),before=JSON.stringify(p),r=await compareZiweiSynthesis(p,'career','2026-11-30',0,{yieldControl:()=>Promise.resolve()}),row=r.rows.find(r=>r.id===findingId);
 assert.equal(row.status,'held');assert.equal(row.hasDifferences,true);assert.equal(row.values.filter(v=>v.available).length,1);assert.equal(row.knownDifferences.length,1);
 const d=row.knownDifferences[0];assert.equal(d.left.fact.from,'官禄');assert.equal(d.right.fact.from,'官禄');assert.notEqual(d.left.evidenceId,d.right.evidenceId);assert.notEqual(d.left.fact.to,d.right.fact.to);
 assert.equal(JSON.stringify(p),before);assert.match(r.boundary,/缺失不作差异/);
});
