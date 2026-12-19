import test from 'node:test';
import assert from 'node:assert/strict';
import {Lunar} from 'lunar-javascript';
import {calculateLuGround,reviewLuGround,LU_WANG_GROUND_SOURCE} from '../src/ziweiLuGround.js';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
const input={date:Lunar.fromYmd(1973,5,17).getSolar().toYmd(),time:'10:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const candidate=(overrides={})=>buildProfessionalChart({...input,...overrides}).candidates[0];

test('陆著王注印刷148页地盘例图：独立逐星核对全部十四主星',()=>{
 const g=calculateLuGround({yearStem:'癸',bodyBranch:'亥',lunarDay:17});
 assert.equal(g.bureau.ganzhi,'癸亥');assert.equal(g.bureau.nayin,'大海水');assert.equal(g.bureau.label,'水二局');assert.equal(g.position.branch,'酉');
 const expected={紫微:'酉',天机:'申',太阳:'午',武曲:'巳',天同:'辰',廉贞:'丑',天府:'未',太阴:'申',贪狼:'酉',巨门:'戌',天相:'亥',天梁:'子',七杀:'丑',破军:'巳'};
 assert.deepEqual(Object.fromEntries(g.stars.map(s=>[s.name,s.branch])),expected);
 assert.equal(g.stars.length,14);assert.notEqual(g.source.id,g.formulaSource.id);
 assert.match(LU_WANG_GROUND_SOURCE.identity,/具体印次未核/);
});

test('软件候选以身宫癸亥另排水二局，保留当前命丑金四局及所有原始资料',()=>{
 const c=candidate(),before=JSON.stringify(c),r=reviewLuGround(c);
 assert.equal(r.status,'ready');assert.equal(c.chart.life,'丑');assert.equal(c.chart.body,'亥');assert.equal(r.natalBureau,'金四局');assert.equal(r.ground.bureau.label,'水二局');
 assert.equal(r.rows.length,12);assert.equal(r.rows.find(p=>p.branch==='丑').name,'命宫');assert.deepEqual(r.rows.find(p=>p.branch==='酉').reference,['紫微','贪狼']);
 assert.equal(r.selectionImplemented,false);assert.equal(JSON.stringify(c),before);
 assert.match(r.boundary,/未重排辅杂曜、四化、庙旺及运限/);assert.ok(r.rows.every(p=>p.reference.every(s=>typeof s==='string')));
});

test('同局时不制造差异，改变宫位数组顺序仍按地支对应',()=>{
 const c=candidate({date:'1990-06-15',time:'08:00'}),r=reviewLuGround(c);assert.equal(r.status,'ready');assert.equal(r.differences.length,0);
 c.chart.palaces.reverse();assert.deepEqual(reviewLuGround(c).rows,r.rows);
});

test('闰月及关键日期、年干、身宫缺失暂停，不以软件结果补造来源规则',()=>{
 assert.equal(reviewLuGround(candidate({date:'2023-04-01'})).status,'held');
 for(const mutate of [c=>{delete c.chart.rawDates.lunarDate.isLeap;},c=>{c.chart.rawDates.lunarDate.lunarDay=31;},c=>{delete c.chart.rawDates.chineseDate;},c=>{c.chart.body='';},c=>{c.chart.body='子';}]){
  const c=candidate();mutate(c);const r=reviewLuGround(c);assert.equal(r.status,'held');assert.deepEqual(r.rows,[]);
 }
 assert.equal(reviewLuGround().status,'held');
});

test('缺宫重名、假主星、原位不符及错误宫干不能生成对照',()=>{
 const mutations=[c=>c.chart.palaces.pop(),c=>{c.chart.palaces[1].name=c.chart.palaces[0].name;},c=>{c.chart.palaces[0]=null;},
  c=>{c.chart.palaces.find(p=>p.majorStars.length).majorStars[0].name='假星';},c=>{c.chart.palaces.find(p=>p.majorStars.length).majorStars[0].branchIndex=100;},
  c=>{c.chart.palaces[0].heavenlyStem='假';},c=>{c.chart.palaces[0].ganzhi='癸亥';},c=>{c.chart.palaces.forEach(p=>p.isBody=false);}];
 for(const mutate of mutations){const c=candidate();mutate(c);assert.equal(reviewLuGround(c).status,'held');}
});
