import {ZIWEI_BRANCH_POSITIONS} from './ziweiBase.js';
export const ZIWEI_FLIGHT_COLORS=Object.freeze({禄:'#9bd3ad',权:'#ebbd76',科:'#96c8f0',忌:'#ef9caa'});
const kinds=Object.keys(ZIWEI_FLIGHT_COLORS),round=n=>Math.round(n*100)/100;
export function buildZiweiFlightRoutes(flights,fromBranchIndex,rects,board){
 const held=reason=>({status:'held',reason,routes:[]});
 if(!board||![board.width,board.height].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(fromBranchIndex)||!ZIWEI_BRANCH_POSITIONS[fromBranchIndex])return held('所选宫位或盘面尺寸尚未齐备。');
 if(!Array.isArray(rects)||rects.length!==12||new Set(rects.map(r=>r.branchIndex)).size!==12||rects.some(r=>!ZIWEI_BRANCH_POSITIONS[r.branchIndex]||![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0||r.x<0||r.y<0||r.x+r.width>board.width+2||r.y+r.height>board.height+2))return held('十二宫实际位置不完整，暂不补画连线。');
 if(!Array.isArray(flights)||flights.length!==4||new Set(flights.map(f=>f.kind)).size!==4||flights.some(f=>!kinds.includes(f.kind)||!Number.isInteger(f.toBranchIndex)||!ZIWEI_BRANCH_POSITIONS[f.toBranchIndex]||!f.star||f.self!==(f.toBranchIndex===fromBranchIndex)))return held('四化去向不完整，保留文字核对。');
 const anchor=(index,offset)=>{
  const r=rects.find(r=>r.branchIndex===index),[row,col]=ZIWEI_BRANCH_POSITIONS[index],p=Math.min(12,r.width/5,r.height/5);
  return {x:round(col===1?r.x+r.width-p:col===4?r.x+p:r.x+r.width/2+offset),y:round(row===1?r.y+r.height-p:row===4?r.y+p:r.y+r.height/2+offset)};
 };
 const routes=flights.map(f=>{
  const i=kinds.indexOf(f.kind),offset=(i-1.5)*5,start=anchor(fromBranchIndex,offset),end=anchor(f.toBranchIndex,-offset);let path;
  if(f.self){const r=rects.find(r=>r.branchIndex===fromBranchIndex),radius=Math.min(22,r.width/3,r.height/4),[row,col]=ZIWEI_BRANCH_POSITIONS[fromBranchIndex],dx=col===1?-radius:col===4?radius:radius,dy=row===1?-radius:row===4?radius:radius;path=`M ${start.x} ${start.y} C ${round(start.x+dx)} ${round(start.y+dy)} ${round(start.x-dx)} ${round(start.y+dy)} ${end.x} ${end.y}`;}
  else{const cx=round((start.x+end.x)/2+(i-1.5)*9),cy=round((start.y+end.y)/2+(1.5-i)*9);path=`M ${start.x} ${start.y} Q ${cx} ${cy} ${end.x} ${end.y}`;}
  return {kind:f.kind,color:ZIWEI_FLIGHT_COLORS[f.kind],star:f.star,from:f.from,to:f.to,fromBranchIndex,toBranchIndex:f.toBranchIndex,self:f.self,start,end,path,label:`本命${f.from}：${f.star}化${f.kind} → 本命${f.to}${f.self?'（本宫自化）':''}`};
 });
 return {status:'ready',routes,width:board.width,height:board.height};
}
export function buildZiweiPeriodFlightRoutes(model,rects,board,center){
 const held=reason=>({status:'held',reason,routes:[]});
 if(model?.status!=='ready'||!Array.isArray(model.flights))return held(model?.reason||'本层四化尚未齐备。');
 if(!center||![center.x,center.y,center.width,center.height].every(Number.isFinite)||center.width<=24||center.height<=24)return held('中宫实际位置尚未齐备。');
 // Reuse complete geometry and target validation with an explicit synthetic
 // source; those palace-source paths are discarded, never presented as facts.
 const validation=buildZiweiFlightRoutes(model.flights.map(f=>({...f,self:f.toBranchIndex===0})),0,rects,board);
 if(validation.status!=='ready')return validation;
 if(center.x<0||center.y<0||center.x+center.width>board.width+2||center.y+center.height>board.height+2)return held('中宫不在当前盘面尺寸内。');
 const cx=center.x+center.width/2,cy=center.y+center.height/2;
 const routes=validation.routes.map((r,i)=>{
  const end=r.end,dx=end.x-cx,dy=end.y-cy,t=Math.min((center.width/2-9)/Math.max(Math.abs(dx),.01),(center.height/2-9)/Math.max(Math.abs(dy),.01)),start={x:round(cx+dx*t),y:round(cy+dy*t)},flight=model.flights[i];
  return {...r,fromBranchIndex:null,self:false,start,path:`M ${start.x} ${start.y} L ${end.x} ${end.y}`,period:true,label:`${model.label}：${flight.star}化${flight.kind} → 本命${flight.to}／${model.label}${flight.layerPalace}`,badge:model.label.slice(0,2)+flight.kind};
 });
 return {status:'ready',routes,width:board.width,height:board.height};
}
