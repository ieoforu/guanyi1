import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessionalChart.js';
import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';
import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import {ZIWEI_EVENT_TOPICS} from '../src/ziweiEventTopics.js';
import {eventsFor,eventReading,reconcileEvent} from '../src/ziweiEventPath.js';

const {chart}=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',
  calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
const read=(topic,id,interpretation)=>eventReading({chart,topic:PROFESSIONAL_TOPICS.find(t=>t.id===topic),id,interpretation});

test('20 类事件均能对应原主题和实盘原位，健康与复查不出现事件预测',()=>{
 const seen=new Set();
 for(const topic of PROFESSIONAL_TOPICS){
  const options=eventsFor(topic.id);
  if(['health','review'].includes(topic.id))assert.deepEqual(options,[]);
  for(const {id} of options){
   seen.add(id);
   assert.ok(ZIWEI_EVENT_TOPICS[id].includes(topic.id));
   const r=read(topic.id,id);
   assert.ok(r.basis&&r.signal&&r.proof&&r.counter);
   for(const room of [r.main,r.related]){
    const palace=chart.palaces.find(p=>p.name===room.name);
    assert.deepEqual(room.marks,[...palace.majorStars,...palace.supportStars].filter(s=>s.mutagen).map(s=>s.name+'化'+s.mutagen));
   }
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(ZIWEI_EVENT_TOPICS)));
 assert.equal(read('money','promotion'),null);
});

test('录用和入职、调薪和发薪、恋爱和复联的标准各自独立，婚姻登记不替代其他阶段',()=>{
 for(const [topic,a,b] of [['career','offer','onboard'],['money','raise','salary-payment'],['romance','relationship','reunion']]){
  assert.notEqual(read(topic,a).proof,read(topic,b).proof);
 }
 const interpretation=interpretZiweiQuestion({question:'2027年5月能完成婚姻登记吗？',criterion:'2027年5月完成婚姻登记'});
 assert.match(read('marriage','marry',interpretation).stage,/登记/);
 assert.equal(read('career','promotion',interpretation).stage,'');
});

test('过程、超期、记录不足和有反例四者不合并，手工回顾不计入预测命中',()=>{
 const r=read('money','payment');
 const check=fields=>reconcileEvent(r,{basis:true,material:'record',...fields}).key;
 assert.equal(check({basis:false,comparison:'same'}),'basis');
 assert.equal(check({material:'signal',comparison:'same'}),'signal');
 assert.equal(check({material:''}),'unknown');
 assert.equal(check({comparison:'outside'}),'outside');
 assert.equal(check({comparison:'different'}),'different');
 assert.equal(check({}),'review');
 assert.match(reconcileEvent(r,{basis:true,material:'record',comparison:'same'}).text,/不计入预测/);
});
