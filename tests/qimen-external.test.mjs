import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {castQimen} from '../src/qimen.js';
const data=JSON.parse(fs.readFileSync(new URL('./fixtures/qimen/external-0.2.1.json',import.meta.url),'utf8'));
function normalize(c){return {ju:c.ju,dun:c.dun,yearGz:c.yearGz,monthGz:c.monthGz,dayGz:c.dayGz,hourGz:c.hourGz,term:c.term,yuan:c.yuan,head:c.head,xun:c.xun,hidden:c.hidden,voids:c.voids,chief:c.chief,cells:Object.fromEntries(Object.values(c.cells).map(p=>[p.number,{earth:p.earth,earthExtra:p.earthExtra,heaven:p.heaven,heavenExtra:p.heavenExtra,star:p.star,companion:p.companion||null,door:p.door,spirit:p.spirit,voidBranches:p.voidBranches||[]}]))};}
test('固定外部实现样本：十八局×六十时的1080种组合，逐项核对四柱与九宫数据',()=>{
 assert.equal(data.provenance.external.version,'0.2.1');assert.equal(data.fixtures.length,1080);const covered=new Set();
 for(const fixture of data.fixtures){const c=castQimen(fixture.input);assert.deepEqual(normalize(c),fixture.expected,fixture.input);covered.add(`${c.dun}${c.ju}-${c.hourGz}`);}
 assert.equal(covered.size,1080);
});
test('固定外部扩展样本：1080局的天盘刑支、古典三奇入墓及门迫，含寄干身份',()=>{
 const d=JSON.parse(fs.readFileSync(new URL('./fixtures/qimen/external-annotations-0.2.1.json',import.meta.url),'utf8'));
 const sort=a=>a.sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y),'en'));
 assert.equal(d.provenance.annotations.tombs,'traditional_three_wonders');assert.equal(d.fixtures.length,1080);
 for(const f of d.fixtures){const c=castQimen(f.input);const actual=sort(c.signals.filter(s=>['PUNISH-01','TOMB-01','PRESS-01'].includes(s.ruleId)).map(x=>x.ruleId==='PRESS-01'?{kind:x.ruleId,palace:x.palace}:{kind:x.ruleId,palace:x.palace,stem:x.stem,hosted:x.hosted,branch:x.branch}));assert.deepEqual(actual,f.expected,f.input);}
});
