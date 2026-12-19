import test from 'node:test';
import assert from 'node:assert/strict';
import {buildZiweiFlightRoutes} from '../src/ziweiFlightRoutes.js';
import {ZIWEI_BRANCH_POSITIONS} from '../src/ziweiBase.js';
import {buildProfessionalChart,palaceFlights} from '../src/ziweiProfessional.js';
const candidate=(extra={})=>buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',...extra}).candidates[0];
function layout(widths=[100,100,100,100],heights=[150,150,150,150]){const sum=(a,n)=>a.slice(0,n).reduce((a,b)=>a+b,0);return {board:{width:sum(widths,4),height:sum(heights,4)},rects:ZIWEI_BRANCH_POSITIONS.map(([row,col],branchIndex)=>({branchIndex,x:sum(widths,col-1),y:sum(heights,row-1),width:widths[col-1],height:heights[row-1]}))};}
test('十二个起宫的连线逐项保留当前四化表和实际承化落宫，不交换宫序索引',()=>{
 const c=candidate(),{board,rects}=layout();for(const p of c.chart.palaces){const f=palaceFlights(c,p.branchIndex),before=JSON.stringify(f),r=buildZiweiFlightRoutes(f,p.branchIndex,rects,board);assert.equal(r.status,'ready');assert.equal(r.routes.length,4);for(const [i,x] of r.routes.entries()){assert.equal(x.fromBranchIndex,p.branchIndex);assert.equal(x.toBranchIndex,f[i].toBranchIndex);assert.equal(x.kind,f[i].kind);assert.equal(x.star,f[i].star);assert.ok(!/NaN|undefined/.test(x.path));assert.match(x.label,/本命/);}assert.equal(JSON.stringify(f),before);}
});
test('非等高宫格按实际布局定位，窄屏与全星曜宽盘各自缩放',()=>{
 const c=candidate(),from=c.chart.palaces.find(p=>p.name==='官禄').branchIndex,flights=palaceFlights(c,from);for(const dims of [[[76,76,76,76],[150,205,163,190]],[[160,160,160,160],[210,300,250,240]]]){const {board,rects}=layout(...dims),r=buildZiweiFlightRoutes(flights,from,rects,board);assert.equal(r.status,'ready');for(const x of r.routes){for(const [point,index] of [[x.start,from],[x.end,x.toBranchIndex]]){const cell=rects.find(p=>p.branchIndex===index);assert.ok(point.x>=cell.x&&point.x<=cell.x+cell.width);assert.ok(point.y>=cell.y&&point.y<=cell.y+cell.height);}}}
});
test('自化画本宫回环并保留自化文字，两种所选四化表分别采用自身星曜',()=>{
 for(const table of ['software','transcription']){const c=candidate({transformationTable:table}),{board,rects}=layout();let self=0;for(const p of c.chart.palaces){const f=palaceFlights(c,p.branchIndex),r=buildZiweiFlightRoutes(f,p.branchIndex,rects,board);for(const x of r.routes.filter(x=>x.self)){self++;assert.equal(x.fromBranchIndex,x.toBranchIndex);assert.match(x.path,/ C /);assert.match(x.label,/本宫自化/);}assert.deepEqual(r.routes.map(x=>x.star),f.map(x=>x.star));}assert.ok(self);}
});
test('缺宫格、重复地支、越界尺寸或不完整四化时暂停，不补造去向',()=>{
 const c=candidate(),from=c.chart.palaces[0].branchIndex,f=palaceFlights(c,from),{board,rects}=layout();for(const rows of [rects.slice(1),rects.map((r,i)=>i===1?{...r,branchIndex:rects[0].branchIndex}:r),rects.map((r,i)=>i===0?{...r,width:999}:r)])assert.equal(buildZiweiFlightRoutes(f,from,rows,board).status,'held');for(const flights of [f.slice(1),f.map((r,i)=>i===0?{...r,toBranchIndex:99}:r),f.map((r,i)=>i===0?{...r,self:!r.self}:r)])assert.equal(buildZiweiFlightRoutes(flights,from,rects,board).status,'held');assert.equal(buildZiweiFlightRoutes(f,from,rects,{width:0,height:0}).status,'held');
});
