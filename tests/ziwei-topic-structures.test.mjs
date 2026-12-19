import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,buildTopicReading,PROFESSIONAL_TOPICS} from '../src/ziweiProfessional.js';
import {reviewZiweiTopicStructures} from '../src/ziweiStructures.js';
const candidate=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing'}).candidates[0];

test('主题同宫说明绑定实际组合，其他宫位不借用已匹配组合的解释',()=>{
 const c=candidate(),r=buildTopicReading(c,'career');
 assert.equal(r.combinations.status,'ready');assert.equal(r.structures.find(p=>p.name==='官禄').combination.id,'zi-xiang');
 assert.equal(r.structures.find(p=>p.name==='命宫').combination.id,'wu-fu');assert.equal(r.structures.find(p=>p.name==='财帛').combination,null);
 for(const p of r.structures)if(p.combination)assert.ok(p.combination.references.some(ref=>ref.palace===p.name));
 for(const topic of PROFESSIONAL_TOPICS)for(const g of buildTopicReading(c,topic.id).combinations.groups)assert.ok(g.references.every(ref=>topic.palaces.includes(ref.palace)));
});

test('同一原位昌曲在多个主题入口会照只留一组，两条位置条件均保留',()=>{
 const c=candidate(),before=JSON.stringify(c.chart.palaces),r=reviewZiweiTopicStructures(c.chart,['官禄','夫妻']);
 const groups=r.groups.filter(g=>g.id==='wenchang-wenqu');assert.equal(groups.length,1);
 const g=groups[0];assert.deepEqual(g.references.map(ref=>ref.palace),['官禄','夫妻']);assert.equal(g.evidence.length,2);assert.ok(g.references.every(ref=>ref.conditions.length===2));
 assert.equal(new Set(r.groups.map(g=>g.key)).size,r.groups.length);assert.equal(JSON.stringify(c.chart.palaces),before);
});

test('同组合不同阅读范围的制约只在原范围说明，不扩散到所有入口',()=>{
 const c=candidate(),ps=c.chart.palaces;let star;
 for(const p of ps){star=star||p.supportStars.find(s=>s.name==='擎羊');p.supportStars=p.supportStars.filter(s=>s.name!=='擎羊');}
 const target=ps.find(p=>p.branchIndex===8);target.supportStars.push({...star,branchIndex:8,branch:target.branch,palace:target.name});
 const r=reviewZiweiTopicStructures(c.chart,['官禄','夫妻']),g=r.groups.find(g=>g.id==='wenchang-wenqu');
 assert.equal(g.references.length,2);const sheep=g.constraints.find(s=>s.name==='擎羊');assert.ok(sheep);assert.deepEqual(sheep.seenFrom.map(ref=>ref.palace),['官禄']);
 assert.equal(g.constraints.filter(s=>s.name==='擎羊').length,1);assert.ok(g.references.every(ref=>ref.conditions.every(c=>c.status==='met')));
});

test('缺星、缺宫和重复选择独立暂缓，不能被写成没有成立组合',()=>{
 const c=candidate(),p=c.chart.palaces.find(p=>p.supportStars.some(s=>s.name==='文曲'));p.supportStars=p.supportStars.filter(s=>s.name!=='文曲');
 const r=reviewZiweiTopicStructures(c.chart,['官禄','夫妻']);assert.equal(r.status,'held');assert.equal(r.groups.length,0);assert.ok(r.palaces.every(p=>p.status==='held'));assert.match(r.reason,/资料不足/);
 assert.equal(reviewZiweiTopicStructures(null,['官禄']).status,'held');assert.equal(reviewZiweiTopicStructures(candidate().chart,['不存在']).status,'held');assert.equal(reviewZiweiTopicStructures(candidate().chart,['官禄','官禄']).status,'held');
});
