import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildFeixingGraph,FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {reviewFeixingFrame} from '../src/ziweiFeixingFrame.js';
import {validateFeixingReference} from '../src/ziweiFeixingReference.js';
import {readFeixingHome} from '../src/ziweiFeixingHome.js';
import {readFeixingStudy} from '../src/ziweiFeixingStudy.js';
import {readFeixingMigration} from '../src/ziweiFeixingMigration.js';
import {analyzeFeixingRoles} from '../src/ziweiFeixingRoles.js';
import {reviewFeixingContactKinds} from '../src/ziweiFeixingContactKinds.js';
const input={date:'1990-06-15',time:'14:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],graph=()=>buildFeixingGraph(candidate());
const rows=g=>g.edges.filter(e=>e.kind==='忌').map(e=>({name:e.from,branch:e.fromBranch,branchIndex:e.fromBranchIndex,stem:e.stem}));
const kinds=['禄','权','科','忌'];
function rename(g,a,b){const name=n=>n===a?b:n===b?a:n;return {...g,edges:g.edges.map(e=>({...e,from:name(e.from),to:name(e.to)})),natal:g.natal.map(e=>({...e,to:name(e.to)}))};}
function changeStem(g,index,stem){return {...g,edges:g.edges.map(e=>{
 if(e.fromBranchIndex!==index)return e;
 const star=FEIXING_REFERENCE_TABLE[stem][kinds.indexOf(e.kind)],target=g.edges.find(x=>x.star===star);
 return {...e,stem,star,to:target.to,toBranch:target.toBranch,toBranchIndex:target.toBranchIndex,self:e.fromBranchIndex===target.toBranchIndex};
})};}
function resetBirth(g,stem){return {...g,yearStem:stem,natal:FEIXING_REFERENCE_TABLE[stem].map((star,i)=>{const e=g.edges.find(e=>e.star===star);return {id:'birth:'+kinds[i],kind:kinds[i],star,stem,from:'生年',fromBranch:null,fromBranchIndex:null,to:e.to,toBranch:e.toBranch,toBranchIndex:e.toBranchIndex,self:false};})};}

test('十个生年、男女及两种安星口径的实际盘宫序和寅首独立核对，原资料不变',()=>{
 const seen=new Set();
 for(let year=1984;year<1994;year++)for(const gender of ['男','女'])for(const algorithm of ['zhongzhou','default']){
  const a=candidate({date:year+'-06-15',gender,algorithm}),before=JSON.stringify(a),g=buildFeixingGraph(a),r=validateFeixingReference(g);
  assert.equal(g.status,'ready');assert.equal(g.frame.status,'ready');assert.equal(r.status,'ready');assert.equal(r.frame.year.status,'ready');assert.equal(r.natal.status,'ready');assert.equal(r.frame.rows.length,12);assert.equal(r.frame.rows[2].stem,r.frame.year.expectedTigerStem);assert.equal(JSON.stringify(a),before);seen.add(g.yearStem);
 }
 assert.equal(seen.size,10);
});

test('全局互换两个宫名仍为十二个唯一宫名、入边也对应，但宫序错误必须暂缓',()=>{
 const g=graph(),bad=rename(g,'父母','福德');assert.equal(new Set(bad.edges.map(e=>e.from)).size,12);
 assert.equal(validateFeixingReference(bad).status,'held');assert.match(validateFeixingReference(bad).reason,/逆序/);
 const a=candidate(),before=JSON.stringify(a),ps=a.chart.palaces.map(p=>({...p,name:p.name==='父母'?'福德':p.name==='福德'?'父母':p.name})),built=buildFeixingGraph({...a,chart:{...a.chart,palaces:ps}});assert.equal(built.status,'held');assert.equal(built.edges.length,0);assert.equal(JSON.stringify(a),before);
});

test('同一宫四化都按另一干正确投射，仍不能掩盖宫干顺排错误',()=>{
 const g=graph(),index=3,bad=changeStem(g,index,'辛');assert.ok(bad.edges.filter(e=>e.fromBranchIndex===index).every(e=>FEIXING_REFERENCE_TABLE[e.stem][kinds.indexOf(e.kind)]===e.star));
 const r=validateFeixingReference(bad);assert.equal(r.status,'held');assert.match(r.reason,/同一寅首/);
 const a=candidate(),ps=a.chart.palaces.map(p=>p.branchIndex===index?{...p,heavenlyStem:'辛'}:p);assert.equal(buildFeixingGraph({...a,chart:{...a.chart,palaces:ps}}).status,'held');
});

test('另一年组的完整四条生年关系不混入当前宫干路径，缺年干亦明确待核',()=>{
 const g=graph(),bad=resetBirth(g,'甲'),r=validateFeixingReference(bad);assert.equal(r.status,'ready');assert.equal(r.frame.year.status,'held');assert.equal(r.frame.year.agrees,false);assert.equal(r.natal.status,'held');assert.deepEqual(r.natal.rows,[]);assert.match(r.natal.reason,/寅首/);
 const missing={...g,yearStem:undefined};assert.equal(validateFeixingReference(missing).natal.status,'held');assert.equal(reviewFeixingFrame(rows(g),undefined).year.status,'held');
 const a=candidate(),built=buildFeixingGraph({...a,chart:{...a.chart,rawDates:{...a.chart.rawDates,chineseDate:{...a.chart.rawDates.chineseDate,yearly:['甲','午']}}}});assert.equal(built.status,'ready');assert.equal(built.edges.length,48);assert.deepEqual(built.natal,[]);assert.equal(built.frame.year.status,'held');
});

test('同一五虎年组可共用宫干，但生年四化仍按确切年干核对，不由框架相同当作同一年',()=>{
 const g=graph(),same=resetBirth(g,'乙'),r=validateFeixingReference(same);assert.equal(g.yearStem,'庚');assert.equal(r.frame.year.status,'ready');assert.equal(r.natal.status,'ready');assert.equal(r.natal.rows.find(e=>e.kind==='禄').star,'天机');assert.equal(g.natal.find(e=>e.kind==='禄').star,'太阳');
 const stale={...g,yearStem:'乙'};assert.equal(validateFeixingReference(stale).frame.year.status,'ready');assert.equal(validateFeixingReference(stale).natal.status,'held');
});

test('缓存的框架已通过标记不覆盖实际宫序和宫干，分主题及四类条件使用同一严格入口',()=>{
 const g=graph(),bad={...rename(g,'父母','福德'),frame:g.frame},r=analyzeFeixingRoles(g,g.edges.find(e=>e.from==='田宅').fromBranchIndex,[g.edges.find(e=>e.from==='兄弟').fromBranchIndex]);
 for(const read of [()=>readFeixingHome(bad,'禄'),()=>readFeixingStudy(bad,'科'),()=>readFeixingMigration(bad,'忌'),()=>reviewFeixingContactKinds(bad,r)])assert.equal(read().status,'held');
 assert.equal(validateFeixingReference(changeStem({...g,frame:g.frame},4,'癸')).status,'held');
});

test('年界前后与晚子候选按各自已采用干支核对，不从公历年份另猜',()=>{
 const alternatives=[];
 for(const date of ['2024-02-03','2024-02-05','2024-02-10','2025-01-28','2025-01-29','2025-02-03'])for(const yearDivide of ['normal','exact']){
  const packet=buildProfessionalChart({...input,date,time:'23:30',dayBoundary:'compare',yearDivide});assert.ok(packet.candidates.length);
  for(const a of packet.candidates){const g=buildFeixingGraph(a),r=validateFeixingReference(g);assert.equal(a.options.config.yearDivide,yearDivide);assert.equal(r.status,'ready');assert.equal(r.frame.year.status,'ready');assert.equal(r.natal.status,'ready');assert.equal(g.yearStem,a.chart.rawDates.chineseDate.yearly[0]);if(date==='2024-02-05')alternatives.push({yearDivide,yearStem:g.yearStem,tiger:g.frame.tigerStem});}
 }
 assert.equal(new Set(alternatives.map(a=>a.yearStem)).size,2);assert.equal(new Set(alternatives.map(a=>a.tiger)).size,2);
});

test('空值、越界、重复、地支错配或阴干寅首不抛异常，不补猜框架',()=>{
 const g=graph(),ps=rows(g);
 for(const bad of [null,[],[...ps,ps[0]],ps.map((p,i)=>i===0?null:p),ps.map((p,i)=>i===0?{...p,branchIndex:12}:p),ps.map((p,i)=>i===0?{...p,branch:'丑'}:p),ps.map((p,i)=>i===2?{...p,stem:'己'}:p)])assert.equal(reviewFeixingFrame(bad,'庚').status,'held');
 const reversed=[...ps].reverse(),r=reviewFeixingFrame(reversed,'庚');assert.equal(r.status,'ready');assert.deepEqual(r.rows.map(p=>p.branchIndex),Array.from({length:12},(_,i)=>i));assert.equal(r.score,undefined);
 const a=candidate();assert.equal(buildFeixingGraph({...a,chart:{...a.chart,palaces:a.chart.palaces.map((p,i)=>i===0?null:p)}}).status,'held');assert.equal(validateFeixingReference({...g,edges:g.edges.map((e,i)=>i===0?null:e)}).status,'held');assert.equal(validateFeixingReference({...g,natal:g.natal.map((e,i)=>i===0?null:e)}).natal.status,'held');
});
