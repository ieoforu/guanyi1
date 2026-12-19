import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,buildTopicReading} from '../src/ziweiProfessional.js';
import {readZiweiEmptyPalace} from '../src/ziweiEmptyPalaceReading.js';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0],chart=()=>JSON.parse(JSON.stringify(c.chart));
test('主题入口接入同一空宫细读，对宫组合不伪装成主题本宫组合',()=>{
 const r=buildTopicReading(c,'health'),p=r.structures.find(p=>p.name==='疾厄');assert.ok(p.empty);assert.equal(p.combination,null);assert.equal(p.emptyReading.target.name,'疾厄');assert.equal(p.emptyReading.reference.name,'父母');assert.equal(p.emptyReading.combinations[0].name,'日月同宫');assert.ok(r.structures.filter(p=>!p.empty).every(p=>p.emptyReading===null));
});
test('真实空宫保留自身辅杂曜，对宫日月星系按原位提供有限参照',()=>{
 const before=JSON.stringify(c),r=readZiweiEmptyPalace(c.chart,7);assert.equal(r.status,'ready');assert.equal(r.target.name,'疾厄');assert.equal(r.reference.name,'父母');assert.equal(r.theme.title,'留意身心的需要');assert.deepEqual(r.ownSupportNotes.map(s=>s.name),['天钺','火星','陀罗']);assert.deepEqual(r.referenceStarNotes.map(s=>s.name),['太阳','太阴']);assert.equal(r.combinations[0].name,'日月同宫');assert.equal(r.combinations[0].origin.name,'父母');assert.match(r.combinationNote,/不改称疾厄原位同宫/);assert.equal(JSON.stringify(c),before);
});
test('主辅杂曜参照完整，基础说明不移用来源宫的主题',()=>{
 const r=readZiweiEmptyPalace(c.chart,7),p=c.chart.palaces.find(p=>p.branchIndex===1);assert.equal(r.borrowed.length,p.majorStars.length+p.supportStars.length+p.adjectiveStars.length);assert.ok(r.borrowed.every(s=>s.origin.branchIndex===1&&s.role==='空宫对宫参照'));assert.ok(r.own.every(s=>s.origin.branchIndex===7&&s.role==='本宫原有'));assert.equal(r.theme.intro.includes('长辈'),false);assert.equal(r.referenceTheme,undefined);assert.match(r.readingAngle,/本题仍以疾厄/);assert.deepEqual(r.source.pages,[116,117,118]);assert.ok(r.majorSource.url.endsWith('/learn/major-star'));assert.ok(r.supportSource.url.endsWith('/learn/minor-star'));
});
test('生年四化和庙旺随原星保留，未把查询年四化改进参照星系',()=>{
 const r=readZiweiEmptyPalace(c.chart,7),sun=r.referenceStarNotes.find(s=>s.name==='太阳'),moon=r.referenceStarNotes.find(s=>s.name==='太阴');assert.equal(sun.mutagen,'禄');assert.equal(moon.mutagen,'科');assert.equal(sun.origin.branchIndex,1);assert.equal(sun.nativeId,'wang:star:1:太阳');assert.ok(sun.brightness);professionalPeriods(c,'2028-06-15');assert.deepEqual(readZiweiEmptyPalace(c.chart,7),r);assert.equal(r.yearly,undefined);assert.equal(r.score,undefined);assert.equal(r.archive,undefined);
});
test('有主星的宫位不生成空宫阅读，多个空宫按各自原位独立解释',()=>{
 assert.equal(readZiweiEmptyPalace(c.chart,0).status,'not-applicable');const r=readZiweiEmptyPalace(c.chart,9);assert.equal(r.status,'ready');assert.equal(r.target.name,'子女');assert.equal(r.reference.name,'田宅');assert.deepEqual(r.referenceStarNotes.map(s=>s.name),['天机','巨门']);assert.equal(r.combinations[0].name,'机巨同宫');assert.ok(r.referenceStarNotes.every(s=>s.origin.branchIndex===3));assert.deepEqual(r.ownSupportNotes.map(s=>s.name),['铃星','擎羊']);
});
test('主星缺失、重复及双空只保留已知原位，不能补造空宫或递归参照',()=>{
 const missing=chart();missing.palaces.find(p=>p.majorStars.some(s=>s.name==='七杀')).majorStars=[];let r=readZiweiEmptyPalace(missing,7);assert.equal(r.status,'held');assert.match(r.reason,/十四主星清单/);assert.equal(r.referenceStarNotes,undefined);assert.equal(r.known.length,2);
 const duplicate=chart();duplicate.palaces[0].majorStars.push({...duplicate.palaces[0].majorStars[0]});assert.equal(readZiweiEmptyPalace(duplicate,7).status,'held');const double=chart();double.palaces.find(p=>p.branchIndex===1).majorStars=[];r=readZiweiEmptyPalace(double,7);assert.equal(r.status,'held');assert.equal(r.borrowed,undefined);
});
test('杂曜不足不冒充完整参照，部分辅星位置待核时保留已知基础说明',()=>{
 const a=chart();a.palaces[0].adjectiveStars=undefined;let r=readZiweiEmptyPalace(a,7);assert.equal(r.status,'held');assert.ok(r.known.length);const b=chart();for(const p of b.palaces)p.supportStars=p.supportStars.filter(s=>s.name!=='文曲');r=readZiweiEmptyPalace(b,7);assert.equal(r.status,'partial');assert.ok(r.referenceStarNotes.length===2);assert.deepEqual(r.combinations,[]);assert.match(r.reason,/辅星资料/);assert.match(r.combinationNote,/不相加成完整个人结论/);
});
test('坏宫位和宫干阻止拼接说明，物理事实身份在两边保持唯一',()=>{
 for(const mutate of [a=>a.palaces[0].branch='错',a=>a.palaces[0].ganzhi='甲丑',a=>a.palaces[0].name='不存在']){const a=chart();mutate(a);assert.equal(readZiweiEmptyPalace(a,7).status,'held');}assert.equal(readZiweiEmptyPalace(null,7).status,'held');const r=readZiweiEmptyPalace(c.chart,7),ids=[...r.own,...r.borrowed].map(s=>s.nativeId);assert.equal(new Set(ids).size,ids.length);assert.ok(r.referenceStarNotes.every(s=>r.borrowed.some(b=>b.nativeId===s.nativeId)));assert.ok(r.ownSupportNotes.every(s=>r.own.some(b=>b.nativeId===s.nativeId)));
});
