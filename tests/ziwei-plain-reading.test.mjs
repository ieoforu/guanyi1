import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,professionalFormInput,periodTransformations} from '../src/ziweiProfessionalChart.js';
import {major,support,examples,brightness} from '../src/data/ziweiPlainStars.js';
import {palaceReading,natalReading,periodReading,decadeChoices} from '../src/ziweiPlainReading.js';
import {birthDefaults,birthRecord,addHistory,readHistory,storeHistory} from '../src/ziweiHistory.js';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';

const form={...birthDefaults(),date:'1990-06-15',time:'12:00',gender:'男',longitude:116.4074,province:110000,city:110101};
const c=buildProfessionalChart(form).candidates[0];
test('十四主星逐宫有不同生活实例，七种亮度单独解释',()=>{
  assert.equal(Object.keys(major).length,14);
  assert.equal(Object.keys(support).length,14);
  assert.equal(Object.keys(brightness).length,7);
  const all=ZIWEI_PALACE_NAMES.flatMap(p=>Object.keys(major).map(star=>examples[p][star]));
  assert.ok(all.every(x=>x&&x.length>8));
  assert.equal(new Set(all).size,168);
});
test('实际本命盘的星、亮度、四化与三方四正都来自对应宫位，空宫不冒认主星',()=>{
  let empty=0;
  for(const p of c.chart.palaces){
    const r=palaceReading(c.chart,p);
    assert.deepEqual(r.stars.map(s=>s.name),[...p.majorStars,...p.supportStars].map(s=>s.name));
    assert.deepEqual(r.related.map(s=>s.branch),[4,8,6].map(i=>(p.branchIndex+i)%12));
    for(const s of r.stars){
      assert.equal(!!s.light,!!s.level);
      assert.equal(!!s.change,!!s.mutagen);
    }
    if(!p.majorStars.length){
      empty++;assert.ok(r.borrowed);
      const opp=c.chart.palaces.find(a=>a.branchIndex===r.related[2].branch);
      assert.ok(opp.majorStars.every(s=>r.lead.includes(s.name)));
    }
    assert.doesNotMatch(JSON.stringify(r),/undefined/);
  }
  assert.ok(empty);
  const life=natalReading(c.chart);
  assert.deepEqual(life.links.map(l=>l.name),['命宫','官禄','财帛','迁移']);
  assert.ok(life.links[0].source.includes('太阳'));
  assert.ok(life.links[2].source.includes('参考对宫'));
});
test('本命不同会更换解读，期间年龄、年份和变化与排盘结果一致',()=>{
  const other=buildProfessionalChart({...form,date:'1992-08-10'}).candidates[0];
  assert.notDeepEqual(natalReading(c.chart),natalReading(other.chart));
  assert.equal(decadeChoices(c).length,c.decades.length);
  const seen=new Set();
  for(const date of ['2005-07-01','2026-01-01','2026-07-01','2038-07-01']){
    const q=professionalPeriods(c,date);
    for(const scope of ['decadal','yearly']){
      const read=periodReading(c,q,scope);
      assert.equal(read.decade.index,q.decadal.index);
      assert.equal(read.age,q.age.nominalAge);
      assert.deepEqual(read.events.map(({kind,star,palace})=>[kind,star,palace]),periodTransformations(c,q[scope]).map(({kind,star,palace})=>[kind,star,palace]));
      assert.equal(read.events.length,4);
      if(scope==='yearly')seen.add(read.name);
      if(read.age===16)assert.doesNotMatch(JSON.stringify(read),/报价|带新人|回款|签约|伴侣/);
    }
  }
  assert.equal(seen.size,4);
  assert.equal(periodReading(c,null,'yearly'),null);
  assert.equal(periodReading(c,professionalPeriods(c,'1991-02-01'),'decadal'),null);
});
test('本机历史仅保存输入，重建同一候选，重复更新、超限、删除和不合法记录',()=>{
  const db=new Map(),store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
  const row=birthRecord({...form,chart:c.chart,lunarYear:1980},c.id,'小明');
  assert.ok(!('chart' in row.form));assert.equal(row.form.lunarYear,'');
  addHistory(store,row);addHistory(store,{...row,label:'修改'});
  const list=readHistory(store);assert.equal(list.length,1);assert.equal(list[0].label,'修改');
  assert.equal(buildProfessionalChart(professionalFormInput(list[0].form)).candidates[0].id,list[0].slot);
  for(let n=0;n<31;n++)addHistory(store,birthRecord(form,String(n)));
  assert.equal(readHistory(store).length,30);assert.equal(readHistory(store)[0].slot,'30');
  storeHistory(store,[]);assert.equal(db.size,0);
  assert.equal(birthRecord({...form,time:{}},c.id),null);
});

test('十二个流年依次带出不同主题，事件和建议一起更新',()=>{
  const yearThemes=new Set();
  for(let year=2024;year<2036;year++){
    const q=professionalPeriods(c,year+'-07-01');
    const reading=periodReading(c,q,'yearly');
    yearThemes.add(reading.headline);
    for(const change of reading.events)assert.ok(change.line&&change.tip);
  }
  assert.equal(yearThemes.size,12);
});
