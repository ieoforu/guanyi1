import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';
import {ZIWEI_STRUCTURE_RULES} from '../src/ziweiStructures.js';
import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';
import {readZiweiPalace} from '../src/ziweiPalaceReading.js';
import {palaceCheck,pairedReading,reviewReadingChart,transformationQuestions} from '../src/ziweiReadingLens.js';
import {buildNatalOutline,buildZiweiPalaceLifeReading,describeReadingPalace} from '../src/ziweiLifeReading.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {buildTopicReading} from '../src/ziweiTopicReading.js';
import {analyzeZiweiLayers} from '../src/ziweiDynamics.js';
import {buildTopicGuide} from '../src/ziweiTopicGuide.js';

const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',
  dayBoundary:'midnight',calculationBasis:'standard-beijing'};
const create=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
const candidate=create(),{chart}=candidate,query={date:'2027-06-15',timeIndex:0};
const periods=professionalPeriods(candidate,query.date,query.timeIndex);
const fixture=topic=>({candidate,...query,report:buildTopicReading(candidate,topic,periods,query),
  analysis:analyzeZiweiLayers(candidate,topic,periods,query)});
const career=fixture('career');
const interpret=(question,criterion='')=>interpretZiweiQuestion({question,criterion,referenceDate:'2026-05-01'});

test('十二宫有可核对的观察和替代解释，二十四组双主星顺序不改变核对问题',()=>{
  for(const name of ZIWEI_PALACE_NAMES){
    const check=palaceCheck(name);
    assert.ok(check.subject&&check.observe&&check.alternative);
    for(const kind of '禄权科忌')assert.match(transformationQuestions(name)[kind],/？$/);
  }
  const duals=ZIWEI_STRUCTURE_RULES.filter(r=>r.relation==='same'),questions=new Set();
  for(const rule of duals){
    const notes=rule.stars.map(name=>({name}));
    const text=pairedReading(notes);
    assert.match(text,/？/,rule.name);
    assert.equal(pairedReading(notes.reverse()),text);
    questions.add(text);
  }
  assert.equal(questions.size,24);
  assert.equal(pairedReading([{name:'天机'}]),'');
  const anchor=chart.palaces.find(p=>p.name==='命宫');
  const details=buildZiweiPalaceLifeReading(readZiweiPalace(chart,anchor.branchIndex));
  assert.match(details.pair,/预留/);
  assert.ok(details.stars.every(star=>!star.example));
});

test('命身同异与命财官迁按实盘连线，空宫不引入对宫主星或单星生活例子',()=>{
  const outline=buildNatalOutline(chart);
  assert.match(outline.focus,/命身同宫/);
  assert.deepEqual(outline.positions.map(p=>p.name),['命宫','官禄','财帛','迁移']);
  assert.deepEqual(outline.positions.map(p=>(p.branchIndex+12-outline.positions[0].branchIndex)%12),[0,4,8,6]);
  assert.deepEqual(outline.changes.map(c=>c.kind),['禄','权','科','忌']);
  for(const c of outline.changes){
    const p=chart.palaces.find(p=>p.branchIndex===c.branchIndex);
    assert.equal(c.palace,p.name);
    assert.ok([...p.majorStars,...p.supportStars].some(s=>s.name===c.star&&s.mutagen===c.kind));
    assert.equal(c.question,transformationQuestions(p.name)[c.kind]);
  }
  const other=buildNatalOutline(create({time:'16:00'}).chart);
  assert.notEqual(other.body,'命宫');
  assert.ok(other.focus.includes('身宫落'+other.body));
  const empty=describeReadingPalace(chart,chart.palaces.find(p=>p.name==='疾厄'));
  assert.equal(empty.stars,'无十四主星');
  assert.match(empty.anchor,/对宫父母.*只作参照/);
  assert.equal(empty.question,'');
});

test('本命复核检查未承化的主辅星、重复项和身宫标记，不把损坏的双星当成单星',()=>{
  assert.equal(reviewReadingChart(candidate).status,'ready');
  assert.equal(reviewReadingChart(null).status,'held');
  for(const mutate of [
    p=>p.majorStars.pop(),p=>p.majorStars[1].name=p.majorStars[0].name,p=>p.majorStars[0].brightness='错',
    p=>p.supportStars[0].branchIndex=-1,p=>p.isBody=!p.isBody,p=>p.supportStars=null,
  ]){
    const copy=create();
    mutate(copy.chart.palaces.find(p=>p.name==='官禄'));
    assert.equal(reviewReadingChart(copy).status,'held');
  }
});

test('全主题有主宫、三合、对宫、现实核对和其他解释，附加宫不冒充三方四正',()=>{
  for(const topic of PROFESSIONAL_TOPICS){
    const model=topic.id==='career'?career:fixture(topic.id);
    const guide=buildTopicGuide(model);
    assert.equal(guide.focus.name,topic.palaces[0]);
    assert.deepEqual(guide.links.map(p=>p.relation),['三合','三合','对宫']);
    const linked=[guide.focus.name,...guide.links.map(l=>l.name)];
    assert.deepEqual(guide.others.map(p=>p.name),topic.palaces.filter(p=>!linked.includes(p)));
    assert.ok(guide.title&&guide.action&&guide.counter);
    if(['health','review'].includes(topic.id)){
      assert.equal(guide.date,'');
      assert.equal(guide.prompts.length,0);
      assert.ok(guide.entries.every(g=>g.marks.every(m=>m.layer==='本命')));
    }
  }
});

test('按本命原位归组，单星多层不重复计数，层宫名和本命宫名不混用，科忌同时保留',()=>{
  const guide=buildTopicGuide(career);
  const martial=guide.entries.filter(e=>e.star==='武曲');
  assert.equal(martial.length,1);
  assert.deepEqual(martial[0].marks.map(m=>m.layer),['本命','大限']);
  assert.match(guide.focus.anchor,/统筹主导与协调/);
  assert.ok(guide.supports.some(t=>t.includes('文昌')));
  assert.ok(guide.conflicts.some(t=>t.includes('田宅')&&t.includes('认可')));
  assert.deepEqual(guide.prompts.map(p=>p.hits),[['流月 · 文昌化科']]);
  assert.ok(guide.entries.some(e=>e.palace==='兄弟'&&e.marks.some(m=>m.layerPalace==='官禄')));
  const analysis=analyzeZiweiLayers(candidate,'career',periods,{...query,date:'2028-10-05'});
  const stale=buildTopicGuide({...career,date:'2028-10-05',analysis});
  assert.ok(stale.held.length);
  assert.ok(stale.entries.every(g=>g.marks.every(m=>m.layer==='本命')));
  assert.deepEqual(stale.prompts,[]);
});

test('跨年、错月、缺标准、所问主题不一致或读心时收住运限，明确晋升时区分职责和职级',()=>{
  const criterion='以正式晋升文件生效为准';
  for(const interpretation of [interpret('2026年事业如何？'),interpret('2027年12月事业如何？'),
    interpret('2026年6月会升职吗？',criterion),interpret('2027年会升职吗？'),
    interpret('2027年能复合吗？','双方确认复合为准'),interpret('他心里喜欢我吗？')]){
    const guide=buildTopicGuide({...career,interpretation});
    assert.ok(guide.boundary,interpretation.text);
    assert.equal(guide.date,'');
    assert.equal(guide.event,null);
    assert.ok(guide.entries.every(g=>g.marks.every(m=>m.layer==='本命')));
  }
  const guide=buildTopicGuide({...career,interpretation:interpret('2027年6月会升职吗？',criterion)});
  assert.equal(guide.boundary,'');
  assert.match(guide.date,/2027-06-15/);
  assert.equal(guide.event.id,'promotion');
  assert.match(guide.action,/职级/);
  assert.match(guide.counter,/临时/);
});
