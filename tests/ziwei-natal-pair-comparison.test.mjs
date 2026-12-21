import test from 'node:test';import assert from 'node:assert/strict';import {astro} from 'iztro';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {buildZiweiNatalPairComparison as compare,ziweiNatalCandidateOption} from '../src/ziweiNatalPairComparison.js';
const input={date:'2023-04-05',time:'23:30',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'compare'};
const packet=extra=>buildProfessionalChart({...input,...extra});
const pair=p=>compare(p,p.candidates[0].id,p.candidates[1].id),copy=p=>JSON.parse(JSON.stringify(p));
const facet=(r,branch,key)=>r.rows.find(r=>r.branch===branch).facets.find(f=>f.key===key);
test('晚子两候选按同一地支逐宫复查，原记录、换日及采用农历日分别保留',()=>{
 const p=packet(),before=JSON.stringify(p),r=pair(p);assert.equal(r.status,'ready');assert.equal(r.rows.length,12);assert.deepEqual(r.rows.map(r=>r.branch),['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']);assert.ok(r.rows.every(r=>r.facets.length===8&&r.facets.every(f=>f.values.every(v=>v.available))));assert.ok(r.rows.some(r=>r.hasDifferences));
 assert.deepEqual(r.sides.map(s=>s.context.policy),['0点换日','23点换日']);assert.equal(r.sides[0].context.calculationTime,r.sides[1].context.calculationTime);assert.match(r.sides[0].lunarDate,/十五/);assert.match(r.sides[1].lunarDate,/十六/);assert.equal(r.sides[0].table.length,10);assert.equal(r.score,undefined);assert.match(r.boundary,/不能据此确定出生时刻/);assert.equal(JSON.stringify(p),before);
});
test('可选非首位的任意两候选，交换左右保留相同事实和状态，数组顺序不制造差异',()=>{
 const p=packet({date:'2000-01-01',time:'10:59',rangeEnd:'2000-01-01T13:01'});assert.equal(p.candidates.length,3);const [a,b]=p.candidates.slice(1),r=compare(p,a.id,b.id),reverse=compare(p,b.id,a.id);
 assert.deepEqual(r.sides.map(s=>s.context.label),['候选2','候选3']);for(let i=0;i<12;i++){assert.equal(r.rows[i].status,reverse.rows[i].status);assert.deepEqual(r.rows[i].facets.map(f=>f.values.map(v=>v.text)),reverse.rows[i].facets.map(f=>f.values.map(v=>v.text).reverse()));}
 const reordered=copy(p);for(const c of reordered.candidates){c.chart.palaces.reverse();for(const p of c.chart.palaces)for(const key of ['majorStars','supportStars','adjectiveStars'])p[key].reverse();c.chart.rawDates.lunarDate=Object.fromEntries(Object.entries(c.chart.rawDates.lunarDate).reverse());}
 assert.deepEqual(compare(reordered,a.id,b.id),r);
});
test('回拨两记录可有相同本命项目，绝对时刻及UTC偏移不被合并成一份出生记录',()=>{
 const p=packet({date:'1991-09-15',time:'01:30',recordBasis:'legal-clock',calculationBasis:'local-clock'}),r=pair(p);assert.equal(p.candidates.length,2);assert.equal(r.status,'ready');assert.ok(r.rows.every(r=>r.status==='same'));assert.ok(r.summary.every(r=>r.status==='same'));assert.notEqual(r.sides[0].context.offset,r.sides[1].context.offset);assert.notEqual(p.candidates[0].time.instant,p.candidates[1].time.instant);
 const labels=p.candidates.map((c,i)=>ziweiNatalCandidateOption(c,i,p.splitMinute));assert.notEqual(labels[0],labels[1]);for(let i=0;i<2;i++){assert.ok(labels[i].startsWith('候选'+(i+1)+' · 当地钟表时'));assert.ok(labels[i].includes('原记录'+r.sides[i].context.offset));}
});
test('缺一类星或双方同缺仍待核，同宫其他已核差异及其他地支不被抹除',()=>{
 const p=packet(),base=pair(p),row=base.rows.find(r=>r.facets.find(f=>f.key==='majorStars').hasDifferences);assert.ok(row);
 delete p.candidates[0].chart.palaces.find(p=>p.branch===row.branch).adjectiveStars;let r=pair(p);assert.equal(r.status,'partial');assert.equal(facet(r,row.branch,'adjectiveStars').status,'held');assert.equal(facet(r,row.branch,'majorStars').hasDifferences,true);assert.equal(r.rows.find(r=>r.branch===row.branch).hasDifferences,true);assert.ok(r.rows.filter(r=>r.branch!==row.branch).every(r=>r.status!=='held'));
 delete p.candidates[1].chart.palaces.find(p=>p.branch===row.branch).adjectiveStars;r=pair(p);assert.equal(facet(r,row.branch,'adjectiveStars').status,'held');assert.equal(facet(r,row.branch,'adjectiveStars').hasDifferences,false);assert.ok(facet(r,row.branch,'adjectiveStars').values.every(v=>!v.available));
});
test('空清单、重复宫位及错误星曜原位不从重算结果补齐，只暂停对应项目或地支',()=>{
 for(const edit of [p=>p.majorStars=[],p=>p.majorStars[0].palace='未知',p=>p.majorStars.push({...p.majorStars[0]})]){
  const p=packet(),palace=p.candidates[0].chart.palaces.find(p=>p.majorStars.length);edit(palace);const before=JSON.stringify(p),r=pair(p),f=facet(r,palace.branch,'majorStars');assert.equal(f.status,'held');assert.equal(f.values[0].available,false);assert.equal(f.values[1].available,true);assert.equal(facet(r,palace.branch,'supportStars').values[0].available,true);assert.equal(JSON.stringify(p),before);
 }
 const p=packet(),palace=p.candidates[0].chart.palaces[0];p.candidates[0].chart.palaces.push({...palace});const r=pair(p);assert.ok(r.rows.find(r=>r.branch===palace.branch).facets.every(f=>f.status==='held'));assert.ok(r.rows.filter(r=>r.branch!==palace.branch).every(r=>r.status!=='held'));
});
test('陈旧日期时辰与不完整配置不借默认值，身份缺失、重复或同份对照明确拒绝',()=>{
 for(const edit of [c=>c.options.timeIndex=0,c=>delete c.options.fixLeap,c=>delete c.options.config.ageDivide,c=>c.chart.rawDates.lunarDate.lunarDay=1,c=>c.options.config.mutagens.甲=['廉贞']]){const p=packet();edit(p.candidates[0]);const before=JSON.stringify(p),r=pair(p);assert.equal(r.status,'partial');assert.ok(r.sides[0].reason);assert.ok(r.rows.every(r=>r.facets.every(f=>!f.values[0].available&&f.values[1].available)));assert.equal(JSON.stringify(p),before);}
 const p=packet();assert.equal(compare(p,p.candidates[0].id,p.candidates[0].id).status,'held');assert.equal(compare(p,'old',p.candidates[0].id).status,'held');p.candidates[1].id=p.candidates[0].id;assert.equal(pair(p).status,'held');assert.equal(compare(null,'a','b').status,'held');
});
test('候选设置独立于后续全局配置，对照不改全局语言或表，也不返回候选对象',()=>{
 const p=packet(),base=pair(p),old=astro.getConfig(),before=JSON.stringify(p);
 try{astro.config({language:'zh-TW',dayDivide:'forward',algorithm:'default'});const globalBefore=JSON.stringify(astro.getConfig());assert.deepEqual(pair(p),base);assert.equal(JSON.stringify(astro.getConfig()),globalBefore);assert.equal(JSON.stringify(p),before);assert.ok(base.sides.every(s=>s.candidate===undefined&&s.expected===undefined));}finally{astro.config(old);}
});
test('两侧四化表各按本候选采用设置，不借包级输入或另一侧的表名与标记',()=>{
 const a=packet({date:'1988-06-15',time:'12:00',dayBoundary:'midnight',transformationTable:'software'}).candidates[0],b=packet({date:'1988-06-15',time:'12:00',dayBoundary:'midnight',transformationTable:'transcription'}).candidates[0];b.id='annotation:'+b.id;
 const r=pair({candidates:[a,b]});assert.equal(r.status,'ready');assert.match(r.sides[0].settings.find(s=>s.name==='四化表').value,/iztro 通行/);assert.match(r.sides[1].settings.find(s=>s.name==='四化表').value,/王氏补注/);assert.notEqual(r.sides[0].table.find(r=>r.stem==='戊').text,r.sides[1].table.find(r=>r.stem==='戊').text);assert.ok(r.rows.some(r=>r.hasDifferences));assert.ok(r.summary.every(r=>r.status==='same'));
});
