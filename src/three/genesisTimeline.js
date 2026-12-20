// Wall time drives the whole scene. The geometry uses the same progress
// landmarks as the individual emergence and split functions in genesisMotion.
export const cycleSeconds = 40;
export const chapters = [
  {name:'灵光', at:0,  p:.115, seek:2, title:'一阳复始。', line:'寂然之中，一点初生。'},
  {name:'两仪', at:4,  p:.225, seek:7, title:'一阴，一阳。', line:'相逐而行，相生而动。'},
  {name:'太极', at:11, p:.432, seek:13, title:'合而为一。', line:'阴阳相抱，是为太极。'},
  {name:'四象', at:16, p:.520, seek:18, title:'两仪生四象。', line:'散而复聚，随心而游。'},
  {name:'八卦', at:21, p:.658, seek:24, title:'四象生八卦。', line:'天地雷风，水火山泽。'},
  {name:'六十四卦', at:26, p:.775, seek:30, title:'八卦相重。', line:'六十四种变化，由此展开。'},
  {name:'万象', at:33, p:.890, seek:35, title:'万象归一。', line:'由近及远，复归于初。'},
];

// Leave the assembled ring on screen long enough to choose a hexagram.
// The last three seconds gather the scattered strokes into the first spark.
const keys = [...chapters, {at:29,p:.855}, {at:37,p:.965}, {at:cycleSeconds,p:1}]
  .sort((a,b)=>a.at-b.at);

export function sampleJourney(seconds) {
  const t=seconds % cycleSeconds;
  const index=chapters.findLastIndex(c=>c.at<=t);
  const hi=keys.findIndex(c=>c.at>t);
  const a=keys[hi-1], b=keys[hi];
  return {index, progress:a.p+(b.p-a.p)*(t-a.at)/(b.at-a.at)};
}
