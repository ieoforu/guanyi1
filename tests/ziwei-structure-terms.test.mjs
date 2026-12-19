import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {inspectZiweiStructures,reviewZiweiTopicStructures,ZIWEI_STRUCTURE_RULES,ZIWEI_STRUCTURE_TERMS_SOURCE} from '../src/ziweiStructures.js';
const chart=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0].chart;
const move=(c,name,branch)=>{let star;for(const p of c.palaces)p.supportStars=p.supportStars.filter(s=>{if(s.name!==name)return true;star=s;return false;});c.palaces.find(p=>p.branchIndex===branch).supportStars.push(star);};
const pair=(c,branch=0)=>inspectZiweiStructures(c,branch).rules.find(r=>r.id==='wenchang-wenqu');
test('机月同梁的源文命宫范围与观易其他主题入口分别说明',()=>{
 const c=chart(),a=c.palaces.find(p=>p.name==='官禄'),r=inspectZiweiStructures(c,a.branchIndex).rules.find(r=>r.id==='ji-yue-tong-liang');assert.match(r.definitionNote,/公开资料以命宫四正/);assert.match(r.definitionNote,/其他宫位入口不改称原文的命宫格局/);assert.match(r.interpretation,/属于观易的阅读组织/);assert.equal(r.relation,'surround');assert.ok(r.source.url.endsWith('/learn/pattern'));
});
test('昌曲同在本宫只列原位同度，不把四正范围总称当三合会照',()=>{
 const c=chart();move(c,'文昌',0);move(c,'文曲',0);const before=JSON.stringify(c),r=pair(c);assert.equal(r.status,'matched');assert.equal(r.name,'昌曲四正联系');assert.ok(r.memberRelations.every(m=>m.offset===0&&m.label==='本宫原位'));assert.equal(r.coLocated.length,1);assert.deepEqual(r.coLocated[0].stars,['文昌','文曲']);assert.equal(r.coLocated[0].branchIndex,0);assert.equal(JSON.stringify(c),before);assert.match(r.definitionNote,/不把不同原位合成同度/);
});
test('对宫两星同度保留在对宫，相对本宫的路线为拱照',()=>{
 const c=chart();move(c,'文昌',6);move(c,'文曲',6);const r=pair(c);assert.ok(r.memberRelations.every(m=>m.label==='对宫拱照'));assert.equal(r.coLocated[0].branchIndex,6);assert.ok(r.evidence.every(s=>s.branchIndex===6));assert.ok(r.conditions.every(c=>c.fact.includes('对宫拱照')));
});
test('两座三合宫的会照与本宫加对宫分别保留真实路径',()=>{
 const c=chart();move(c,'文昌',4);move(c,'文曲',8);let r=pair(c);assert.ok(r.memberRelations.every(m=>m.label==='三合会照'));assert.equal(r.coLocated.length,0);move(c,'文昌',0);move(c,'文曲',6);r=pair(c);assert.deepEqual(r.memberRelations.map(m=>m.label),['本宫原位','对宫拱照']);assert.equal(r.coLocated.length,0);assert.equal(r.status,'matched');
});
test('辅弼分居邻宫只列相夹路线，不称三合或同宫',()=>{
 const c=chart();move(c,'左辅',11);move(c,'右弼',1);const r=inspectZiweiStructures(c,0).rules.find(r=>r.id==='zuoyou-flank');assert.equal(r.status,'matched');assert.deepEqual(r.memberRelations.map(m=>m.label),['地支前一邻宫','地支后一邻宫']);assert.equal(r.coLocated.length,0);assert.ok(r.definitionNote.includes('同侧两星、三合和对宫不改算相夹'));
});
test('同一原位组合经不同主题入口读取时，术语只归当前路径而非整组',()=>{
 const c=chart(),a=c.palaces.find(p=>p.name==='官禄'),b=c.palaces.find(p=>p.name==='夫妻');assert.equal((a.branchIndex-b.branchIndex+12)%12,6);move(c,'文昌',a.branchIndex);move(c,'文曲',a.branchIndex);const r=reviewZiweiTopicStructures(c,['官禄','夫妻']),g=r.groups.find(g=>g.id==='wenchang-wenqu');assert.equal(r.groups.filter(row=>row.id===g.id).length,1);assert.equal(g.references.length,2);assert.equal(g.memberRelations,undefined);assert.ok(g.references.find(r=>r.palace==='官禄').memberRelations.every(m=>m.label==='本宫原位'));assert.ok(g.references.find(r=>r.palace==='夫妻').memberRelations.every(m=>m.label==='对宫拱照'));assert.ok(g.references.every(r=>r.coLocated[0].branchIndex===a.branchIndex));assert.equal(g.evidence.length,2);
});
test('辅星基础象意引用辅星页，位置术语与宽范围定义独立标明',()=>{
 for(const id of ['wenchang-wenqu','zuoyou-flank']){const rule=ZIWEI_STRUCTURE_RULES.find(r=>r.id===id);assert.ok(rule.source.url.endsWith('/learn/minor-star'));assert.match(rule.source.locator,/基础象意参考/);}assert.deepEqual(ZIWEI_STRUCTURE_TERMS_SOURCE.pages,[107,108]);assert.match(ZIWEI_STRUCTURE_RULES.find(r=>r.id==='ji-yue-tong-liang').name,/四正联系（宽范围识别）/);assert.ok(ZIWEI_STRUCTURE_RULES.find(r=>r.id==='wu-fu').source.url.endsWith('/learn/major-star'));
});
