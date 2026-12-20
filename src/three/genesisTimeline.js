export const cycleSeconds=68;
export const chapters=[
  {at:0, seek:2.9, name:'一阳', title:'一阳复始', line:'寂然之中，一点初生。'},
  {at:4, seek:7.2, name:'两仪', title:'太极生两仪', line:'一阴一阳，相逐而行。'},
  {at:10, seek:13.5, name:'四象', title:'两仪生四象', line:'阴阳各分，四象始立。'},
  {at:15, seek:16.9, name:'八卦', title:'四象生八卦', line:'天地定位，山泽通气。'},
  {at:47, seek:54.8, name:'六十四卦', title:'八卦相重', line:'六十四卦，次第而生。'},
  {at:55, seek:57.1, name:'消散', title:'散而为气', line:'内象渐隐，余光成环。'},
  {at:59, seek:61.5, name:'巡盘', title:'周行不殆', line:'一线流光，遍照诸卦。'},
  {at:64, seek:66.1, name:'归一', title:'万象归一', line:'往复循环，生生不息。'},
];

// Early Heaven arrangement. Start at the zenith and count clockwise.
// The order of manifestation is the order in the Book of Changes data.
export const stations=[0,7,6,5,1,2,3,4];
export const verses=[
  '天行健，君子以自强不息。','丽泽，兑。君子以朋友讲习。',
  '明两作，离。','洊雷，震。','随风，巽。','水洊至，习坎。',
  '兼山，艮。','地势坤，君子以厚德载物。',
];
export const ease=(a,b,x)=>{
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return u*u*(3-2*u);
};
export function sampleJourney(seconds){
  const t=seconds%cycleSeconds;
  const index=chapters.findLastIndex(c=>c.at<=t);
  const sign=index===3?Math.floor((t-15)/4):-1;
  const phase=sign<0?0:t-15-sign*4;
  return {
    t,index,sign,phase,
    arrived:t<15?0:t>=47?8:sign+(phase>=3.65?1:0),
    // Finish the last glyph before the inner wheel starts to dissolve.
    count:Math.min(64,Math.max(0,Math.floor((t-47)*8.5)+1)),
    disperse:ease(55,58.9,t),
    sweep:Math.max(0,Math.min(1,(t-59)/5)),
    fold:ease(64,66.25,t),
  };
}

// Screen-space y increases downward, so a clockwise turn advances the clock.
// Take the short arc across the atan2 discontinuity at the leftmost point.
export function turnSeconds(from,to){
  const delta=to-from;
  return Math.atan2(Math.sin(delta),Math.cos(delta))*cycleSeconds/(2*Math.PI);
}
