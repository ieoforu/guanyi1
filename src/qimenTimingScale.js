// SQ-2011 pp.146,148: spatial/structural tendencies are inputs to scale
// selection, not a conversion from palace number to calendar duration.
export function analyzeTimingScale(chart,positions){
 const source={id:'SQ-TIMING-SCALE',printedPages:[146,148],pdfPages:[164,166]};
 const structures=[];
 for(const [kind,direction,label] of [['Fuyin','far-slow','伏吟主迟'],['Fanyin','near-fast','反吟主速']]){
  const layers=[chart['star'+kind]?'九星':null,chart['door'+kind]?'八门':null].filter(Boolean);
  if(layers.length)structures.push({id:kind.toLowerCase(),direction,label,layers,fact:layers.join('、')+kind.replace('Fuyin','伏吟').replace('Fanyin','反吟')});
 }
 const directions={
  'near-fast':{label:'近、快方向',possibleUnits:['日','时']},
  'far-slow':{label:'远、慢方向',possibleUnits:['年','月']}
 };
 const objects=positions.map(p=>{
  const direction=p.region==='内盘'?'near-fast':'far-slow';
  const same=structures.filter(s=>s.direction===direction),opposite=structures.filter(s=>s.direction!==direction);
  return {roleId:p.roleId,role:p.role,palace:p.palace,palaceName:p.palaceName,region:p.region,direction,...structuredClone(directions[direction]),
   fact:`${p.role}在${p.palaceName}宫，${chart.dun}遁${p.region}，对应${directions[direction].label}`,
   agreement:same.map(s=>s.id),opposition:opposite.map(s=>s.id),
   status:opposite.length?'方向并存':same.length?'方向同向':'仅宫位方向'};
 });
 const grouped=new Map();
 for(const o of objects){
  if(!grouped.has(o.palace))grouped.set(o.palace,{palace:o.palace,palaceName:o.palaceName,direction:o.direction,roles:[]});
  grouped.get(o.palace).roles.push(o.role);
 }
 const present=[...new Set([...objects.map(x=>x.direction),...structures.map(x=>x.direction)])];
 return {version:'GY-QM-TIMING-SCALE-0.1',source,objects,structures,palaceGroups:[...grouped.values()],directions:present,
  status:present.length>1?'方向并存':present.length?'仅有方向信息':'方向依据不足',selectedRole:null,selectedUnit:null,
  summary:present.length>1?'本局远近、快慢方向并存；先核本题采用哪个应期对象，再检查旺衰、成败及相反信息，不能按条数决定单位。':present.length?'当前已列方向同向，仍不能单凭方向确定年、月、日或时；尚须本题对象、旺衰与成败条件。':'当前没有足够的方向依据，不能确定应期单位。',
  missing:['本题应期对象及采用条件尚未核定；多个角色的远近不能相互代答。','用神旺衰及事项成败与时间单位的采用条件尚未合成。','即使方向同向，年与月、日与时之间仍须另核，不能由宫数或截止日期换算。'],
  boundary:'日、时或年、月仅为原书的方向性单位分组，不是本题已选应期。相同宫位的多个角色和星门同类结构不重复计票；不据快慢确认事件必然发生。'};
}
