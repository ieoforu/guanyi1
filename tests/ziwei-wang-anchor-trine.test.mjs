import test from 'node:test';
import assert from 'node:assert/strict';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {reviewWangPairs,WANG_STAR_PAIRS,WANG_PAIR_ANCHOR_TRINE_BASIS} from '../src/ziweiWangPairs.js';
import {reviewWangReferencedPairs} from '../src/ziweiWangReferencedPairs.js';
import {buildZiweiWangSynthesis} from '../src/ziweiWangSynthesis.js';
import {evidenceForZiweiFinding} from '../src/ziweiEvidenceRoles.js';
const row=(r,id)=>r.rows.find(r=>r.id===id);
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
// Figure 7's branch positions are a geometry example, not a reconstructed birth.
const diagram=()=>({palaces:Array.from({length:12},(_,i)=>({name:'图示宫'+i,branchIndex:i,branch:ZIWEI_BRANCHES[i],majorStars:[],supportStars:[],adjectiveStars:i===2?[{name:'天哭'}]:i===10?[{name:'天虚'}]:[]}))});

test('第122页寅戌天哭天虚例：换本宫后区分双飞两侧与本宫一座三合',()=>{
 const chart=diagram(),before=JSON.stringify(chart),at=branch=>row(reviewWangPairs(chart,ZIWEI_BRANCHES.indexOf(branch)),'天哭-天虚');assert.equal(at('午').relation,'balanced');assert.equal(at('寅').relation,'anchor-trine');assert.equal(at('戌').relation,'anchor-trine');assert.equal(at('戌').label,'本宫与一座三合宫相会');assert.equal(at('戌').relationBasis.page,122);assert.deepEqual(at('戌').members.map(s=>s.branch),['寅','戌']);assert.equal(JSON.stringify(chart),before);assert.deepEqual(WANG_PAIR_ANCHOR_TRINE_BASIS.example.members,[{star:'天哭',branch:'寅'},{star:'天虚',branch:'戌'}]);
});

test('真实盘同一府相原位随主题本宫形成不同会合，不增加来源或强弱排序',()=>{
 const c=candidate(),chart=c.chart,before=JSON.stringify(chart),life=chart.palaces.find(p=>p.name==='命宫'),money=chart.palaces.find(p=>p.name==='财帛'),a=row(reviewWangPairs(chart,life.branchIndex),'天府-天相'),b=row(reviewWangPairs(chart,money.branchIndex),'天府-天相');assert.equal(a.relation,'anchor-trine');assert.equal(b.relation,'balanced');assert.deepEqual(a.members.map(s=>[s.name,s.branchIndex]),b.members.map(s=>[s.name,s.branchIndex]));assert.match(a.relationBasis.note,/不套用原文力量排序/);assert.equal(a.score,undefined);assert.equal(a.rank,undefined);assert.equal(a.strength,undefined);assert.equal(JSON.stringify(chart),before);
});

test('新关系进入综合依据及自身引用角色，并保留具体图例页码',()=>{
 const c=candidate(),anchor=c.chart.palaces.find(p=>p.name==='命宫').branchIndex,r=buildZiweiWangSynthesis(c,anchor),f=r.findings.find(f=>f.id==='source:wang:pairs'),es=evidenceForZiweiFinding(r,f);assert.equal(f.status,'ready');assert.equal(f.condition.anchorTrineBasis.page,122);assert.equal(f.condition.rows.find(r=>r.id==='天府-天相').relation,'anchor-trine');assert.match(f.checks.find(r=>r.id==='天府-天相').text,/第122页/);assert.ok(es.some(e=>e.roles.includes('天府、天相 · 本宫与一座三合宫相会')));assert.equal(new Set(es.map(e=>e.id)).size,es.length);assert.equal(r.score,undefined);
});

test('参照路线落到本宫和三合宫，不据借入后的位置新造原位会合',()=>{
 const chart={palaces:Array.from({length:12},(_,i)=>({name:'宫'+i,branch:ZIWEI_BRANCHES[i],branchIndex:i,ganzhi:'甲'+ZIWEI_BRANCHES[i],majorStars:[0,4].includes(i)?[]:[{name:'占位主星'+i}],supportStars:[],adjectiveStars:[]}))};
 for(const star of WANG_STAR_PAIRS.flatMap(p=>p.stars))chart.palaces[star==='文昌'?6:star==='文曲'?10:1].adjectiveStars.push({name:star});
 const r=reviewWangReferencedPairs(chart,0),p=row(r,'文昌-文曲');assert.equal(r.complete,true);assert.equal(p.status,'present');assert.equal(p.requiresReference,true);assert.equal(p.nativeRelation,null);assert.equal(p.nativeRelationBasis,null);assert.ok(p.members.find(s=>s.name==='文昌').routes.some(r=>r.target.branchIndex===0));assert.ok(p.members.find(s=>s.name==='文曲').routes.some(r=>r.target.branchIndex===4));assert.match(r.boundary,/不从参照位置新造同宫/);
});

test('新会合缺一星或出现重复时仍为资料待核，不能当作单星不成对',()=>{
 for(const mode of ['missing','duplicate']){const chart=diagram();if(mode==='missing')chart.palaces[10].adjectiveStars=[];else chart.palaces[10].adjectiveStars.push({name:'天虚'});const p=row(reviewWangPairs(chart,10),'天哭-天虚');assert.equal(p.status,'held');assert.equal(p.relation,null);assert.match(p.reason,/缺失或重复/);}
});
