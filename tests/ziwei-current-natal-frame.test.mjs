import test from 'node:test';import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessionalChart.js';import {PROFESSIONAL_TOPICS} from '../src/ziweiTopicCatalog.js';import {reviewZiweiCurrentNatalFrame as review} from '../src/ziweiCurrentNatalFrame.js';import {buildTopicReading} from '../src/ziweiTopicReading.js';import {analyzeZiweiLayers,compareZiweiCandidates} from '../src/ziweiDynamics.js';import {reviewZiweiCurrentFlowFrame} from '../src/ziweiCurrentFlowFrame.js';import {reviewWangReading} from '../src/ziweiWangReading.js';import {resolveZiweiTopicPalaceNavigation,resolveZiweiMigrationOriginReturn} from '../src/ziweiTopicPalaceNavigation.js';import {resolveZiweiMigrationOriginNavigation} from '../src/ziweiMigrationNavigation.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},q={date:'2027-06-15',timeIndex:0},make=extra=>buildProfessionalChart({...input,...extra}).candidates[0];
test('改出生时辰但保留旧盘时，十二宫共享核对与既有来源入口一致暂停且不替换资料',()=>{
 const c=make();c.options.timeIndex=7;const p=professionalPeriods(c,q.date),before=JSON.stringify({c,p}),a=review(c);assert.equal(a.status,'held');assert.match(a.reason,/出生采用资料不对应/);assert.equal(reviewWangReading(c,PROFESSIONAL_TOPICS[0],p,q).reason,a.reason);
 const d=analyzeZiweiLayers(c,'move',p,q);assert.ok(d.scopes.every(s=>s.status==='held'&&!s.rows.length));assert.deepEqual(d.interactions,[]);assert.ok(Object.values(reviewZiweiCurrentFlowFrame(c,q.date,0,p).layers).every(l=>l.status==='held'));
 for(const t of PROFESSIONAL_TOPICS){const r=buildTopicReading(c,t.id,p,q);assert.equal(r.status,'held');assert.equal(r.reason,a.reason);assert.deepEqual(r.facts,[]);assert.deepEqual(r.relevant,[]);assert.deepEqual(r.layers,[]);assert.deepEqual(r.sourceReview.evidence,[]);}assert.equal(JSON.stringify({c,p}),before);
});
test('完整另一时辰或生年的宫架，以及宫名与宫干自洽轮换，也不能冒充当前候选',()=>{
 for(const extra of [{time:'14:00'},{date:'1991-06-15'}]){const c=make(),other=make(extra);c.chart.palaces=structuredClone(other.chart.palaces);assert.equal(review(c).status,'held');}
 const c=make(),names=c.chart.palaces.map(p=>p.name);c.chart.palaces.forEach((p,i)=>p.name=names[(i+1)%12]);assert.equal(review(c).status,'held');const a=make(),stems='甲乙丙丁戊己庚辛壬癸';a.chart.palaces.forEach(p=>{p.heavenlyStem=stems[(stems.indexOf(p.heavenlyStem)+2)%10];p.ganzhi=p.heavenlyStem+p.branch;});assert.equal(review(a).status,'held');
});
test('缺资料不借库默认选项补盘；索引、宫名和地支必须唯一且对应',()=>{
 for(const change of [c=>delete c.options,c=>c.options={},c=>c.options.dateStr='2026-02-30',c=>c.options.timeIndex=13,c=>c.options.gender='',c=>delete c.options.config.algorithm,c=>delete c.options.fixLeap,c=>delete c.options.config.dayDivide,c=>c.chart.palaces[0]=null,c=>c.chart.palaces.pop(),c=>c.chart.palaces[0].index=99,c=>c.chart.palaces[0].branchIndex=99,c=>c.chart.palaces[0].branch='丑']){const c=make();change(c);assert.doesNotThrow(()=>review(c));assert.equal(review(c).status,'held');assert.doesNotThrow(()=>buildTopicReading(c,'move',null,q));}
});
test('宫架核对不以主辅杂曜与完整四化为前提，不靠数组顺序定位',()=>{
 const c=make();c.chart.palaces.reverse();assert.equal(review(c).status,'ready');c.chart.rawDates.chineseDate.yearly=[];c.chart.palaces[0].majorStars=[];c.chart.palaces[1].supportStars=undefined;c.chart.palaces[2].adjectiveStars=undefined;assert.equal(review(c).status,'ready');
 const a=make(),p=professionalPeriods(a,q.date);p.yearly.mutagen=[];assert.equal(review(a).status,'ready');const d=analyzeZiweiLayers(a,'move',p,q);assert.equal(d.scopes.find(s=>s.key==='origin').status,'ready');assert.equal(d.scopes.find(s=>s.key==='decadal').status,'ready');assert.equal(d.scopes.find(s=>s.key==='yearly').status,'held');
});
test('合法换日、太阳时、闰月、四化表与年界各沿自身采用资料核对',()=>{
 for(const extra of [{time:'23:30',dayBoundary:'zi-start'},{time:'23:30',dayBoundary:'midnight'},{calculationBasis:'true-solar',longitude:116.4},{calendarType:'lunar',lunarYear:1990,lunarMonth:5,lunarDay:23},{transformationTable:'transcription'},{yearDivide:'exact',horoscopeDivide:'exact'},{algorithm:'default'}])for(const c of buildProfessionalChart({...input,...extra}).candidates)assert.equal(review(c).status,'ready');
});
test('候选比较不把两份旧宫架当作一致，独立正常候选仍保留已核事实',()=>{
 const clean=make(),a=make(),b=make();clean.id='clean';a.id='a';b.id='b';a.options.timeIndex=7;b.options.timeIndex=8;const p={candidates:[a,b],input:{}},r=compareZiweiCandidates(p,'move',q.date);assert.ok(r.rows.every(row=>row.status==='held'&&row.facets.every(f=>f.status==='held')));assert.ok(r.rows.every(row=>row.facets.every(f=>f.values.every(v=>!v.available))));
 const mixed=compareZiweiCandidates({candidates:[clean,a],input:{}},'move',q.date);for(const row of mixed.rows){assert.equal(row.status,'held');assert.ok(row.facets.every(f=>f.values[0].available&&!f.values[1].available));}
});
test('已打开的宫位和原星返回入口也核对当前宫架，出生设置改变后不复活旧位置',()=>{
 const c=make(),p=professionalPeriods(c,q.date),origin=c.chart.palaces.find(p=>p.name==='命宫'),generic={candidate:c,topicId:'move',branchIndex:origin.branchIndex},request={navigationKind:'migration-origin',candidate:c,topicId:'move',...q,frame:'yearly',sourceScope:'origin',kind:'科',table:'reference',star:'天府',branchIndex:origin.branchIndex,palaceName:origin.name,ganzhi:origin.ganzhi},target=resolveZiweiMigrationOriginNavigation(c,'move',request,p,q);assert.equal(target.status,'ready');assert.equal(resolveZiweiTopicPalaceNavigation(c,'move',generic).status,'ready');c.options.timeIndex=7;assert.equal(resolveZiweiTopicPalaceNavigation(c,'move',generic).status,'held');assert.equal(resolveZiweiMigrationOriginReturn(c,'move',target.request,q),null);
});
