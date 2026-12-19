import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {compareZiweiSynthesis,compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'},immediate={yieldControl:()=>Promise.resolve()};
const same=()=>{const c=buildProfessionalChart(input).candidates[0];return {candidates:[c,{...buildProfessionalChart(input).candidates[0],id:'second'}]};};
test('十四主题逐候选综合核对，同事实且数组倒序仍一致',async()=>{
 const p=same(),before=JSON.stringify(p);p.candidates[1].chart.palaces.reverse();p.candidates[1].chart.palaces.forEach(p=>{p.majorStars.reverse();p.supportStars.reverse();});
 for(const t of PROFESSIONAL_TOPICS){const r=await compareZiweiSynthesis(p,t.id,'2026-11-28',0,immediate);assert.equal(r.status,'ready');assert.ok(r.rows.every(row=>row.status===(((t.id==='business'&&row.id==='source:business:scope')||(t.id==='money'&&row.id==='source:money:temperament')||(t.id==='self'&&row.id==='source:self:talent:integration'))?'held':'same')),t.id);if(t.id==='business')assert.ok(r.rows.find(row=>row.id==='source:business:scope').values.every(v=>v.available===false));if(t.id==='self'){const held=r.rows.find(row=>row.id==='source:self:talent:integration');assert.ok(held.values.every(v=>v.available===false));assert.equal(held.hasDifferences,false);}assert.ok(r.rows.every(row=>row.values.length===2));}
 // Only the explicit test reordering changed the input; the calculation does not.
 const after=JSON.stringify(p);await compareZiweiSynthesis(p,'career','2026-11-28',0,immediate);assert.equal(JSON.stringify(p),after);assert.notEqual(before,after);
});
test('解释文字相同仍识别辅助星庙旺变化，实际晚子双候选显示依据差异',async()=>{
 const p=same(),anchor=p.candidates[1].chart.palaces.find(p=>p.name==='官禄'),q=p.candidates[1].chart.palaces.filter(p=>[0,4,8,6].some(o=>p.branchIndex===(anchor.branchIndex+o)%12)),star=q.flatMap(p=>p.supportStars).find(s=>s.type==='soft'||['禄存','天马'].includes(s.name));assert.ok(star);star.brightness='测试差异';
 const r=await compareZiweiSynthesis(p,'career','2026-11-28',0,immediate),balance=r.rows.find(r=>r.id==='balance');assert.equal(balance.status,'different');assert.equal(balance.values[0].text,balance.values[1].text);
 const late=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'}),s=await compareZiweiSynthesis(late,'career','2026-11-28',0,immediate);assert.ok(s.rows.some(r=>r.status==='different'));assert.ok(s.rows.some(r=>r.values.some(v=>v.state==='not-present')));
});
test('跨层结构按语义关系标识比较，缺失层资料不当作已核未见',()=>{
 const e={id:'x',fact:{star:'天同',kind:'忌'},roles:['分层四化'],source:{title:'合成四化依据',url:'https://example.org/semantic'},text:'原位'},f={id:'interaction:semantic',title:'联系',status:'ready',text:'解释',refs:['x']};
 const a={id:'a',label:'a',interactionsComplete:true,result:{findings:[f],evidence:[e]}},b={id:'b',label:'b',interactionsComplete:true,result:{findings:[],evidence:[]}};
 assert.equal(compareSynthesizedReadings([a,b]).find(r=>r.id===f.id).status,'different');b.interactionsComplete=false;const held=compareSynthesizedReadings([a,b]).find(r=>r.id===f.id);assert.equal(held.status,'held');assert.equal(held.values[1].available,false);
});
test('相同时间错误只暂缓运限，保留已核本命；损坏候选不形成一致',async()=>{
 const p=same(),r=await compareZiweiSynthesis(p,'career','1980-01-01',0,immediate);assert.equal(r.rows.find(r=>r.id==='anchor').status,'same');for(const id of ['decadal','yearly','monthly'])assert.equal(r.rows.find(r=>r.id==='layer:'+id).status,'held');
 p.candidates.forEach(c=>{c.chart.palaces=[];});const bad=await compareZiweiSynthesis(p,'career','2026-11-28',0,immediate);assert.ok(bad.rows.every(r=>r.status==='held'));
});
test('取消或输入变化不返回部分结果，重复标识与非法查询拒绝',async()=>{
 const p=same();let cancel=false;const r=await compareZiweiSynthesis(p,'career','2026-11-28',0,{...immediate,shouldCancel:()=>cancel,onProgress:()=>{cancel=true;}});assert.equal(r.status,'cancelled');assert.deepEqual(r.rows,[]);
 await assert.rejects(compareZiweiSynthesis(p,'fake','2026-11-28'),/主题/);await assert.rejects(compareZiweiSynthesis(p,'career','2026-11-28',13),/时辰/);p.candidates[1].id=p.candidates[0].id;await assert.rejects(compareZiweiSynthesis(p,'career','2026-11-28'),/标识/);
});

test('两个候选都未进入某层时仍比较已知门槛依据，不把同一状态文字当作依据一致',()=>{
 const record=(id,secondAge)=>({id,result:{findings:[{id:'source:feixing:timing:decadal-frame',title:'大限门槛',status:'not-started',text:'尚未进入',refs:['scope'],condition:{secondAge}}],evidence:[{id:'scope',text:'当前门槛',source:{title:'合成起运门槛',url:'https://example.org/adopted-premise'},roles:['起运年龄'],fact:{age:3,secondAge}}]}});
 const a=record('a',12),b=record('b',16),row=compareSynthesizedReadings([a,b]).find(r=>r.id==='source:feixing:timing:decadal-frame');assert.equal(row.status,'different');assert.ok(row.values.every(v=>v.available&&v.state==='not-started'));assert.equal(row.values[0].text,row.values[1].text);assert.equal(compareSynthesizedReadings([a,record('c',12)]).find(r=>r.id===row.id).status,'same');
});
