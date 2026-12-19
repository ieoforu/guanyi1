import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';
import {buildReadingPlan,organizeReadingLayers} from '../src/ziweiReadingPlan.js';

const input={date:'1990-06-15',time:'12:00',gender:'男',dayBoundary:'midnight',recordBasis:'standard-beijing',calculationBasis:'standard-beijing'};
const candidate=buildProfessionalChart(input).candidates[0],{chart}=candidate;
const query={date:'2027-06-15',timeIndex:0},periods=professionalPeriods(candidate,query.date,0);
const analysis=analyzeZiweiLayers(candidate,'career',periods,query);
const topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career'),anchor=chart.palaces.find(p=>p.name==='官禄');
const plan=(extra={})=>buildReadingPlan({anchor,chart,topic,layers:organizeReadingLayers(analysis,false),...extra});

test('本命官禄与流年官禄分列，重复的承化星不会算作两项依据',()=>{
 const p=plan();
 assert.ok(p.canTime);
 assert.deepEqual(p.direct.map(t=>t.star),['文昌']);
 assert.deepEqual(p.moving.map(t=>t.star),['天同']);
 assert.match(p.secondary,/流年官禄.*本命兄弟/);
 assert.deepEqual(p.tests.map(t=>t.kind),['科']);
 const doubled=organizeReadingLayers({scopes:[...analysis.scopes,...analysis.scopes]},false);
 assert.deepEqual(doubled.entries,organizeReadingLayers(analysis,false).entries);
});

test('多候选、不完整范围、未核实层次或结构复查不能外推应期',()=>{
 for(const args of [{count:2},{incomplete:true},{structuralOnly:true}])assert.equal(plan(args).canTime,false);
 const layers=organizeReadingLayers({...analysis,scopes:analysis.scopes.slice(0,-1)},false);
 assert.equal(plan({layers}).canTime,false);
 assert.match(plan({layers}).cause,/流月/);
 assert.deepEqual(plan({layers}).tests,[]);
});

test('同层科忌与跨层重复有不同口径，不捏造同时发生的事实',()=>{
 const scope=(key,name,kinds)=>({key,name,status:'ready',focus:kinds.map(kind=>({kind,palace:'官禄',branch:'辰',star:kind==='科'?'文昌':'天机'}))});
 const together=organizeReadingLayers({scopes:[scope('yearly','流年',['科','忌'])]},false);
 const apart=organizeReadingLayers({scopes:[scope('yearly','流年',['科']),scope('monthly','流月',['忌'])]},false);
 assert.match(together.conflicts[0],/同层/);
 assert.match(apart.conflicts[0],/不同层次/);
 assert.equal(plan({layers:apart}).mainConflict,true);
 assert.deepEqual(plan({layers:apart}).tests.map(t=>t.kind),['科','忌']);
});
