import test from 'node:test';import assert from 'node:assert/strict';import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {buildZiweiStarLookup,filterZiweiStarLookup,resolveZiweiStarLookupSelection} from '../src/ziweiStarLookup.js';
const make=()=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}).candidates[0];
test('查找索引完整保留本次星曜与十二神清单及次序，不引入日期、借星或额外星名',()=>{
 const c=make(),before=JSON.stringify(c),m=buildZiweiStarLookup(c),expected=c.chart.palaces.flatMap(p=>[...['majorStars','supportStars','adjectiveStars'].flatMap(k=>p[k].map(s=>[s.name,p.name])),...['changsheng12','boshi12','jiangqian12','suiqian12'].map(k=>[p[k],p.name])]);assert.deepEqual(m.rows.map(r=>[r.name,r.palace]),expected);assert.equal(m.issues.length,0);assert.ok(m.rows.every(r=>r.status==='ready'));assert.equal(new Set(m.rows.map(r=>r.id)).size,m.rows.length);assert.equal(JSON.stringify(c),before);assert.ok(!JSON.stringify(m).includes('1990-06-15'));
});
test('支持部分星名及类别筛选，结果保持原记录身份；空输入和无匹配不会选第一颗星',()=>{
 const m=buildZiweiStarLookup(make()),all=filterZiweiStarLookup(m,'天');assert.ok(all.length>1);assert.ok(all.every(r=>r.name.includes('天')&&m.rows.includes(r)));for(const kind of ['major','support','adjective'])assert.ok(filterZiweiStarLookup(m,'天',kind).every(r=>r.kind===kind));assert.deepEqual(filterZiweiStarLookup(m,'  '),[]);assert.deepEqual(filterZiweiStarLookup(m,'.*'),[]);assert.deepEqual(filterZiweiStarLookup(m,'天','unknown'),[]);assert.equal(filterZiweiStarLookup(m,' 紫微 ')[0].name,'紫微');
});
test('不同宫位的同名清单逐处保留；同宫同类重复记录全部暂缓而不任选一条',()=>{
 const c=make(),[a,b]=c.chart.palaces;a.adjectiveStars.push({name:'同名样例'},{name:'同名样例'});b.adjectiveStars.push({name:'同名样例'});const m=buildZiweiStarLookup(c),rows=filterZiweiStarLookup(m,'同名样例');assert.equal(rows.length,3);assert.ok(rows.every(r=>r.sameNameCount===3));assert.deepEqual(rows.map(r=>r.status),['held','held','ready']);assert.match(rows[0].reason,/重复/);assert.equal(resolveZiweiStarLookupSelection(c,m,rows[0]),null);assert.equal(resolveZiweiStarLookupSelection(c,m,rows[2]).branchIndex,b.branchIndex);
});
test('杂曜可按所属清单定位，矛盾的自身标记、坏宫位或缺清单仍明确待核',()=>{
 const c=make(),p=c.chart.palaces[0];p.adjectiveStars.push({name:'无额外标记样例'},{name:'矛盾标记样例',branchIndex:(p.branchIndex+1)%12});let m=buildZiweiStarLookup(c);assert.equal(filterZiweiStarLookup(m,'无额外标记样例')[0].status,'ready');assert.equal(filterZiweiStarLookup(m,'矛盾标记样例')[0].status,'held');
 p.ganzhi='bad';delete c.chart.palaces[1].supportStars;c.chart.palaces[2]=null;m=buildZiweiStarLookup(c);assert.ok(m.rows.filter(r=>r.id.startsWith('0:')).every(r=>r.status==='held'));assert.ok(m.issues.length>=2);assert.equal(buildZiweiStarLookup(null).rows.length,0);
});
test('跳转只接收当前显示记录且重新核对原位，复制或过期结果和运行中损坏原位均拒绝',()=>{
 const c=make(),m=buildZiweiStarLookup(c),r=filterZiweiStarLookup(m,'紫微')[0];assert.equal(resolveZiweiStarLookupSelection(c,m,r).branchIndex,r.branchIndex);assert.equal(resolveZiweiStarLookupSelection(c,m,{...r}),null);assert.equal(resolveZiweiStarLookupSelection(c,buildZiweiStarLookup(c),r),null);
 const s=c.chart.palaces.flatMap(p=>p.majorStars).find(s=>s.name===r.name);s.palace='unknown';assert.equal(resolveZiweiStarLookupSelection(c,m,r),null);
});
