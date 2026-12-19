import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,PROFESSIONAL_TOPICS,professionalPeriods} from '../src/ziweiProfessional.js';
import {reviewWangReading} from '../src/ziweiWangReading.js';
import {buildWangReadingSynthesis} from '../src/ziweiWangReadingSynthesis.js';
import {reviewWangCareerLectureNative,buildWangCareerLectureSynthesis} from '../src/ziweiWangCareerLecture.js';
import {reviewWangCareerTanLang} from '../src/ziweiWangCareer.js';
import {reviewWangLectureCareerTerms} from '../src/ziweiWangLectureTerms.js';
import {reviewWangMoneyTianLiang} from '../src/ziweiWangMoney.js';
import {reviewWangPairedContrast} from '../src/ziweiWangPairedContrast.js';
import {reviewWangStudyInteraction} from '../src/ziweiWangStudyInteraction.js';
import {compareSynthesizedReadings} from '../src/ziweiSynthesisSensitivity.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},c=extra=>buildProfessionalChart({...input,...extra}).candidates[0],topic=PROFESSIONAL_TOPICS.find(t=>t.id==='career'),q={date:'2027-06-15',timeIndex:0};
const stale=extra=>{const a=c(),other=c(extra);a.chart.palaces=structuredClone(other.chart.palaces);return a;};

test('另一时辰或另一生年的完整自洽本命宫架不当作当前候选，停在文献观察入口',()=>{
 for(const extra of [{time:'14:00'},{date:'1991-06-15'}]){const a=stale(extra),before=JSON.stringify(a),r=reviewWangReading(a,topic);assert.equal(r.status,'held');assert.match(r.reason,/出生采用资料不对应/);assert.deepEqual(r.steps,[]);assert.equal(r.context,undefined);assert.equal(JSON.stringify(a),before);}
});

test('宫名完整轮换或同一寅首顺排的另一组宫干仍需核对当前出生设置',()=>{
 const a=c(),names=a.chart.palaces.map(p=>p.name);a.chart.palaces.forEach((p,i)=>p.name=names[(i+1)%12]);assert.equal(reviewWangReading(a,topic).status,'held');
 const b=c(),stems='甲乙丙丁戊己庚辛壬癸';b.chart.palaces.forEach(p=>{p.heavenlyStem=stems[(stems.indexOf(p.heavenlyStem)+2)%10];p.ganzhi=p.heavenlyStem+p.branch;});assert.match(reviewWangReading(b,topic).reason,/出生采用资料不对应/);
 const d=c();d.chart.palaces[0].ganzhi='甲寅';assert.equal(reviewWangReading(d,topic).status,'held');
});

test('缺采用资料和无效主辅星记录明确暂停，不由库默认日期补出一份当前盘',()=>{
 for(const mutate of [a=>delete a.options,a=>a.options={},a=>a.options.dateStr='2026-02-30',a=>a.options.timeIndex=13,a=>a.options.gender='',a=>delete a.options.config.algorithm,a=>delete a.options.config.dayDivide,a=>delete a.options.fixLeap,a=>a.chart.palaces[0]=null,a=>a.chart.palaces[0].supportStars.push(null),a=>a.chart.palaces[0].majorStars.push({name:''})]){const a=c();mutate(a);assert.doesNotThrow(()=>reviewWangReading(a,topic));assert.equal(reviewWangReading(a,topic).status,'held');}
});

test('四化、主辅杂曜内容的另行待核不与本命宫架对应混淆，也不按数组顺序对宫位',()=>{
 const a=c(),p=professionalPeriods(a,q.date);a.chart.palaces.reverse();const before=JSON.stringify(a);assert.equal(reviewWangReading(a,topic,p,q).status,'ready');assert.equal(JSON.stringify(a),before);
 a.chart.rawDates.chineseDate.yearly=[];a.chart.palaces[0].adjectiveStars=undefined;p.yearly.mutagen=[];const r=reviewWangReading(a,topic,p,q);assert.equal(r.status,'ready');assert.equal(r.layers[1].status,'ready');assert.equal(r.layers[1].transformsComplete,false);assert.ok(r.context.length&&r.focus.palaces.length);
});

test('旧宫架不能进入官禄、讲义术语、命福、财帛和学业的有限来源条件',()=>{
 const a=stale({time:'14:00'}),p=professionalPeriods(a,q.date);
 for(const review of [reviewWangCareerTanLang,reviewWangCareerLectureNative,reviewWangLectureCareerTerms,reviewWangMoneyTianLiang,reviewWangPairedContrast,reviewWangStudyInteraction]){const r=review(a,p,q);assert.equal(r.status,'held');assert.match(r.reason,/出生采用资料不对应/);}
 const s=buildWangReadingSynthesis(a,topic,p,q);assert.ok(s.findings.every(f=>f.status==='held'&&!f.refs.length));assert.deepEqual(s.evidence,[]);const career=buildWangCareerLectureSynthesis(a);assert.ok(career.evidence.every(e=>e.fact.status==='held'));assert.ok(career.findings.every(f=>f.status==='held'));
});

test('同样残留旧宫架的两个候选不会因都有十二宫而标成依据一致',()=>{
 const a=stale({time:'14:00'}),b=stale({time:'16:00'}),r=compareSynthesizedReadings([{id:'a',result:buildWangCareerLectureSynthesis(a)},{id:'b',result:buildWangCareerLectureSynthesis(b)}]).find(r=>r.id==='source:wang:career:lecture-native');assert.equal(r.status,'held');assert.ok(r.values.every(v=>!v.available));assert.deepEqual(r.knownDifferences,[]);
});

test('换日、真太阳时、四化表和农历输入各按自身采用资料复核，不强制统一宫位',()=>{
 for(const extra of [{time:'23:30',dayBoundary:'zi-start'},{time:'23:30',dayBoundary:'midnight'},{transformationTable:'transcription'},{calculationBasis:'true-solar',longitude:116.4},{calendarType:'lunar',lunarYear:1990,lunarMonth:5,lunarDay:23}]){const packet=buildProfessionalChart({...input,...extra});assert.ok(packet.candidates.length);for(const a of packet.candidates){assert.equal(reviewWangReading(a,topic).status,'ready');if(extra.calendarType)assert.equal(a.options.dateStr,'1990-06-15');}}
});
