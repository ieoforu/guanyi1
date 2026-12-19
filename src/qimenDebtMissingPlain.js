// Explain saved assessment gates; do not infer additional chart facts or outcomes.
export function debtMissingPlain(assessment){
 if(!assessment||assessment.issued)return [];
 const messages={
  'DEBT-PATH-INCOMPLETE':'目前没有对应到能回答本题的完整追款判式。一般回收、全额回收分别核对；缺少某条条件，不表示钱一定收不回来。',
  'CONSTRAINTS-PRESENT':'主要追款关系之外，还记录了相关角色或全盘的限制条件。它们与主判式怎样共同影响结果尚未核定，所以暂不作最终倾向；这不表示主判式本身互相矛盾。',
  'RELEVANT-LOCATION-PENDING':'债权方、欠债方或追讨环节所处的位置，还有传统方法要求核对的条件或缺项。当前没有完成这些条件与追款判式的综合判断，不能把它解释成现实中有人无力还款或故意拖欠。',
  'OPPOSING-CONDITIONS':'本题保存的判断依据中同时出现支持和相反限制，需核查各自前提及适用范围；不能用条目数量决定成败。'
 };
 const lines=[...new Set((assessment.gates||[]).map(g=>messages[g.id]).filter(Boolean))];
 if(assessment.gates?.some(g=>g.id==='RELEVANT-LOCATION-PENDING')){
  for(const g of assessment.locationScope?.groups||[]){
   const roles=g.roles.map(r=>r.label).join('、');
   const descriptions={ 'door-pressure':'该处的门与所在位置存在相克关系','stem-position':'该处天干的位置带有限制标记','void-overlap':'该处地支与本时的空缺标记重叠' };
   if(g.facts.length)lines.push(`${roles}在${g.palaceName}的位置记录了：${[...new Set(g.facts.map(f=>descriptions[f.kind]||'另有位置条件待核'))].join('；')}。这些是传统位置标记，其对本题回收结果的影响仍待综合核定，不代表对应的人已经发生现实问题。`);
   if(g.missing.length)lines.push(`${roles}的位置核对尚缺：${g.missing.join('、')}，不能按没有限制处理。`);
  }
 }
 return lines;
}
