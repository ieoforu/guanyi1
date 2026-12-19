import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfessionalChart,professionalPeriods,palaceFlights} from '../src/ziweiProfessional.js';
import {reviewZiweiPeriodFlightSource} from '../src/ziweiPeriodFlightSource.js';
import {buildZiweiPeriodFlightRoutes} from '../src/ziweiFlightRoutes.js';
import {ZIWEI_BRANCH_POSITIONS} from '../src/ziweiBase.js';
const input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},candidate=extra=>buildProfessionalChart({...input,...extra}).candidates[0],date='2026-11-30',scopes=['decadal','age','yearly','monthly','daily','hourly'];
const rects=ZIWEI_BRANCH_POSITIONS.map(([row,col],branchIndex)=>({branchIndex,x:(col-1)*100,y:(row-1)*160,width:100,height:160})),board={width:400,height:640},center={x:100,y:160,width:200,height:320};
test('大限到流时逐层采用自己的干支四化，保留本命与本层宫名',()=>{
 const c=candidate(),p=professionalPeriods(c,date,0),before=JSON.stringify({c,p});for(const scope of scopes){const r=reviewZiweiPeriodFlightSource(c,date,0,p,scope);assert.equal(r.status,'ready');assert.deepEqual(r.flights.map(f=>f.star),p[scope].mutagen);for(const f of r.flights){const target=c.chart.palaces.find(p=>p.branchIndex===f.toBranchIndex);assert.ok([...target.majorStars,...target.supportStars].some(s=>s.name===f.star));assert.equal(f.to,target.name);assert.equal(f.layerPalace,p[scope].palaceNames[target.index].replace('仆役','交友'));assert.equal(f.self,false);assert.equal(f.from,r.label);}}assert.equal(JSON.stringify({c,p}),before);
});
test('年度、月份、钟表时辰变化须重新对应，陈旧或篡改的四化不沿用',()=>{
 const c=candidate(),p=professionalPeriods(c,date,0);for(const [d,h,scope] of [['2027-11-30',0,'yearly'],['2026-12-30',0,'monthly'],[date,6,'hourly']])assert.equal(reviewZiweiPeriodFlightSource(c,d,h,p,scope).status,'held');for(const change of [p=>p.yearly.mutagen[0]='伪造星',p=>p.yearly.palaceNames[0]=p.yearly.palaceNames[1],p=>p.yearly.heavenlyStem='甲']){const q=structuredClone(p);change(q);assert.equal(reviewZiweiPeriodFlightSource(c,date,0,q,'yearly').status,'held');}
});
test('运限四化不借选中本命宫干，表和晚子时口径按候选分别核对',()=>{
 for(const transformationTable of ['software','transcription']){const c=candidate({transformationTable}),p=professionalPeriods(c,date,0),r=reviewZiweiPeriodFlightSource(c,date,0,p,'yearly');assert.equal(r.status,'ready');assert.deepEqual(r.flights.map(f=>f.star),p.yearly.mutagen);assert.notDeepEqual(r.flights.map(f=>f.star),palaceFlights(c,c.chart.palaces.find(p=>p.name==='命宫').branchIndex).map(f=>f.star));}
 const packet=buildProfessionalChart({...input,date:'2024-02-09',time:'23:30',dayBoundary:'compare'});for(const c of packet.candidates){const p=professionalPeriods(c,'2026-02-16',12),r=reviewZiweiPeriodFlightSource(c,'2026-02-16',12,p,'hourly');assert.equal(r.status,'ready');assert.equal(r.effectiveDate,c.options.config.dayDivide==='forward'?'2026-02-17':'2026-02-16');}
});
test('缺层、出生以前、坏星位及本命层不补画运限四化',()=>{
 const c=candidate(),p=professionalPeriods(c,date,0);assert.equal(reviewZiweiPeriodFlightSource(c,date,0,p,'origin').status,'held');assert.equal(reviewZiweiPeriodFlightSource(c,'1980-01-01',0,p,'yearly').status,'held');assert.equal(reviewZiweiPeriodFlightSource(c,date,0,{...p,yearly:null},'yearly').status,'held');const a=JSON.parse(JSON.stringify(c)),star=p.yearly.mutagen[0];a.chart.palaces.forEach(p=>{p.majorStars=p.majorStars.filter(s=>s.name!==star);p.supportStars=p.supportStars.filter(s=>s.name!==star);});assert.equal(reviewZiweiPeriodFlightSource(a,date,0,p,'yearly').status,'held');
 for(const change of [c=>c.chart.palaces[0].index=12,c=>c.chart.palaces[0].index=c.chart.palaces[1].index,c=>c.chart.palaces[0].majorStars.push(null),c=>{const target=c.chart.palaces.find(p=>[...p.majorStars,...p.supportStars].some(s=>s.name===star));target.supportStars.push({name:star});}]){const bad=JSON.parse(JSON.stringify(c));change(bad);assert.equal(reviewZiweiPeriodFlightSource(bad,date,0,p,'yearly').status,'held');}
});
test('层次连线从中宫图示边缘指向实际原位，不伪造宫干来源或自化',()=>{
 const c=candidate(),p=professionalPeriods(c,date,0),model=reviewZiweiPeriodFlightSource(c,date,0,p,'yearly'),r=buildZiweiPeriodFlightRoutes(model,rects,board,center);assert.equal(r.status,'ready');for(const [i,x] of r.routes.entries()){assert.equal(x.fromBranchIndex,null);assert.equal(x.toBranchIndex,model.flights[i].toBranchIndex);assert.equal(x.self,false);assert.equal(x.period,true);assert.match(x.badge,/流年/);assert.match(x.label,/流年丙午/);assert.ok(!/NaN|undefined/.test(x.path));assert.ok(x.start.x>=100&&x.start.x<=300&&x.start.y>=160&&x.start.y<=480);}assert.equal(buildZiweiPeriodFlightRoutes(model,rects,board,{...center,width:0}).status,'held');assert.equal(buildZiweiPeriodFlightRoutes({...model,status:'held'},rects,board,center).status,'held');
});
