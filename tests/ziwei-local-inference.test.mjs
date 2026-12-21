import {test} from 'node:test';
import assert from 'node:assert/strict';
import {birthDefaults} from '../src/ziweiHistory.js';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {periodReading,natalReading,palaceReading,decadeTimeline} from '../src/ziweiPlainReading.js';
import {expression,starConditions} from '../src/data/ziweiStarConditions.js';
import {brightness,major,support} from '../src/data/ziweiPlainStars.js';
import {topicReadings,transition} from '../src/data/ziweiEventReadings.js';
import {combinedConditions} from '../src/ziweiStarSynthesis.js';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';
import {periodStories} from '../src/ziweiPeriodStories.js';
import {reviewZiweiBoardLayer} from '../src/ziweiBoardLayer.js';
import {inferScenarios} from '../src/ziweiLocalInference.js';

const chart=(date,time,gender,extra={})=>buildProfessionalChart({...birthDefaults(),date,time,gender,
  longitude:116.4074,province:110000,city:110101,...extra}).candidates[0];
const query=(c,year)=>professionalPeriods(c,year+'-07-01');
const read=(c,year,work)=>periodReading(c,query(c,year),'yearly',work);
const male=chart('1984-02-26','08:20','男');
const female=chart('1984-02-26','08:20','女');
const demo=chart('1990-06-15','12:00','男');

test('星曜和情景规则完整，未标亮度时保持空白',()=>{
  assert.deepEqual(Object.keys(starConditions).sort(),Object.keys(major).sort());
  for(const name of Object.keys({...major,...support})){
    assert.equal(expression({name,brightness:''}),'');
    const lines=Object.keys(brightness).map(level=>expression({name,brightness:level}));
    assert.ok(lines.every(s=>s.length>6));
    assert.equal(new Set(lines).size,7);
  }
  for(const name of ZIWEI_PALACE_NAMES)for(const k of '禄权科忌'){
    assert.equal(topicReadings[name][k].length,2);
    for(const prior of '禄权科忌')assert.ok(transition[prior+k]);
  }
});

test('太阴在官禄旺与陷化科，实际表现、建议和本命路径都不同',()=>{
  const samples=[chart('1992-08-09','20:10','男'),chart('1980-09-13','18:00','女')];
  const [a,b]=samples.map(c=>palaceReading(c.chart,c.chart.palaces.find(p=>p.name==='官禄')).stars.find(s=>s.name==='太阴'));
  assert.deepEqual([a.level,b.level,b.mutagen],['旺','陷','科']);
  assert.notEqual(a.everyday,b.everyday);
  assert.notEqual(a.tip,b.tip);
  assert.match(b.everyday,/认可/);
  assert.match(natalReading(samples[1].chart).path,/细枝末节/);
});

test('武曲和禄存的合读须实坐，地劫同宫增加损耗条件',()=>{
  const p={name:'财帛',majorStars:[{name:'武曲'}],supportStars:[{name:'禄存'}]};
  assert.match(combinedConditions(p).join(''),/稳定到账/);
  p.supportStars.push({name:'地劫'});
  assert.match(combinedConditions(p).join(''),/即使收入增加/);
  assert.deepEqual(combinedConditions({...p,majorStars:[]}),[]);
});

test('大限忌叠流忌与禄遇忌给出不同的财务判断，不由单颗流魁抢占摘要',()=>{
  const [a,b]=[male,female].map(c=>read(c,2027));
  for(const r of [a,b]){
    assert.ok(r.summary.topics.includes('财帛'));
    assert.doesNotMatch(r.summary.line,/流魁/);
    assert.equal(r.summary.title,r.stories[0].title);
    assert.equal(new Set(r.stories.flatMap(s=>s.ids)).size,4);
    assert.equal(r.stories.flatMap(s=>s.ids).length,4);
  }
  const money=r=>r.stories.find(s=>s.topic==='财帛');
  assert.match(money(a).story,/旧账/);
  assert.match(money(b).story,/验收/);
  assert.match(money(a).summary,/再次拖慢回款/);
  assert.match(money(b).summary,/进账机会/);
});

test('命宫空宫的公开案例，三层天机、同年权忌及伴随的陀罗保留，未借入主星',()=>{
  const c=chart('','06:00','女',{calendarType:'lunar',lunarYear:1968,lunarMonth:8,lunarDay:24,calculationBasis:'standard-beijing'});
  const r=read(c,1998);
  assert.equal(r.summary.topics[0],'夫妻');
  assert.match(r.stories[0].story,/生年化忌、大限化权/);
  assert.match(r.stories[0].conditions,/陀罗/);
  assert.equal(r.stories[0].ids.length,2);
  const me=palaceReading(c.chart,c.chart.palaces.find(p=>p.name==='命宫'));
  assert.equal(me.borrowed,true);
  assert.ok(me.stars.every(s=>s.category!=='主星'));
});

test('确定性、去重、次序独立、流曜无法单独触发事件',()=>{
  const q=query(male,2027);
  const r=periodReading(male,q,'yearly');
  const context=Object.fromEntries(ZIWEI_PALACE_NAMES.map(n=>[n,[n,'禄','权','科','忌']]));
  const layer=reviewZiweiBoardLayer('yearly',q);
  const shuffled=[...r.events].reverse();
  const again=periodStories(male,q,'yearly',layer,[...shuffled,shuffled[1]],context,false);
  assert.deepEqual(again.stories,r.stories);
  assert.deepEqual(inferScenarios([],{}),[]);
  const noVisitors={...q,yearly:{...q.yearly,stars:q.yearly.stars.map(()=>[])}};
  assert.deepEqual(periodReading(male,noVisitors,'yearly').summary,r.summary);
  assert.deepEqual(periodReading(male,q,'yearly'),r);
});

test('逐年入口与同日解读一致，工作场景只改变表达，选项不改星盘',()=>{
  const q=query(demo,2027);
  const timeline=decadeTimeline(demo,'2027-07-01',0,q,'personal');
  const year=timeline.find(t=>t.year===2027);
  const r=read(demo,2027,'personal'),standard=read(demo,2027);
  assert.deepEqual([year.headline,year.line,year.second],[r.summary.title,r.summary.line,r.summary.second]);
  assert.deepEqual(standard.events,r.events);
  assert.deepEqual(standard.summary.topics,r.summary.topics);
  assert.match(r.summary.title,/新圈子/);
  assert.match(read(demo,2027,'independent').summary.title,/客源/);
  const early=read(demo,2005);
  assert.equal(early.stories.length,0);
  assert.doesNotMatch(JSON.stringify(early),/升职|签约|回款|同住|伴侣/);
});
