import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';
import {buildFeixingGraph,traceFeixingJi,FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {ZIWEI_BRANCHES} from '../src/ziweiBase.js';
const c=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',dayBoundary:'midnight',calculationBasis:'standard-beijing',transformationTable:'transcription'}).candidates[0];

test('网页十干表独立计算48条边，记录当前转录表差异，不修改候选或继承其四化覆盖',()=>{
 const before=JSON.stringify(c),g=buildFeixingGraph(c);assert.equal(g.status,'ready');assert.equal(g.edges.length,48);assert.equal(g.natal.length,4);
 assert.ok(g.differences.some(d=>d.stem==='庚'&&d.kind==='科'&&d.reference==='太阴'&&d.current==='天府'));
 for(const e of g.edges){assert.equal(FEIXING_REFERENCE_TABLE[e.stem][['禄','权','科','忌'].indexOf(e.kind)],e.star);const p=c.chart.palaces.find(p=>p.branchIndex===e.toBranchIndex);assert.ok([...p.majorStars,...p.supportStars].some(s=>s.name===e.star));}
 assert.equal(JSON.stringify(c),before);
});

test('张世贤壬年图例的直接转忌步骤：福德文曲入夫妻，夫妻太阴入财帛，且命忌会入夫妻',()=>{
 // Diagram specifies the 14 main stars plus Chang/Qu. Auxiliary positions
 // below are synthetic completeness fillers; this example checks Ji only.
 const names=['交友','迁移','疾厄','财帛','子女','夫妻','兄弟','命宫','父母','福德','田宅','官禄'];
 const main=[['破军'],['天机'],['紫微','天府'],['太阴'],['贪狼'],['巨门'],['廉贞','天相'],['天梁'],['七杀'],['天同'],['武曲'],['太阳']];
 const stems=['壬','癸','壬','癸','甲','乙','丙','丁','戊','己','庚','辛'];
 const palaces=names.map((name,i)=>({name,branchIndex:i,branch:ZIWEI_BRANCHES[i],heavenlyStem:stems[i],majorStars:main[i].map(name=>({name})),supportStars:(i===5?['文曲']:i===9?['文昌']:i===0?['左辅']:i===1?['右弼']:[]).map(name=>({name}))}));
 const g=buildFeixingGraph({chart:{palaces,rawDates:{chineseDate:{yearly:['壬','子']}}},options:{config:{mutagens:FEIXING_REFERENCE_TABLE}}});
 const r=traceFeixingJi(g,9);assert.equal(r.steps[0].edge.star,'文曲');assert.equal(r.steps[0].edge.to,'夫妻');
 assert.equal(r.steps[1].edge.star,'太阴');assert.equal(r.steps[1].edge.to,'财帛');
 assert.ok(r.steps[0].life.some(e=>e.star==='巨门'));assert.equal(g.natal.find(e=>e.kind==='忌').to,'田宅');
 assert.ok(r.steps.length<=12);assert.equal(r.score,undefined);assert.equal(r.jiCount,undefined);
});

test('自化在本步停止，循环不重复生成边；缺少或重复星曜暂停而不猜测',()=>{
 const edge=(id,from,to)=>({id,kind:'忌',star:'示意',from:'宫'+from,fromBranchIndex:from,to:'宫'+to,toBranchIndex:to,self:from===to});
 const graph=edges=>({status:'ready',edges,natal:[]});
 const self=traceFeixingJi(graph([edge('s',0,0)]),0);assert.equal(self.stop,'self');assert.equal(self.steps.length,1);
 const loop=traceFeixingJi(graph([edge('a',0,1),edge('b',1,0)]),0);assert.equal(loop.stop,'repeated');assert.equal(loop.steps.length,2);
 const broken={...c,chart:{...c.chart,palaces:c.chart.palaces.map(p=>({...p,majorStars:p.majorStars.map(s=>({...s})),supportStars:p.supportStars.map(s=>({...s}))}))}};
 const p=broken.chart.palaces.find(p=>p.majorStars.some(s=>s.name==='天机'));p.majorStars=p.majorStars.filter(s=>s.name!=='天机');
 assert.equal(buildFeixingGraph(broken).status,'held');assert.equal(traceFeixingJi(buildFeixingGraph(broken),0).status,'held');
 assert.equal(traceFeixingJi(buildFeixingGraph(c),12).status,'held');
});
