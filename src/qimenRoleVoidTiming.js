// SQ-2011 p.148 lists fill and clash as distinct void-timing methods.
// This binds conditional branch facts to roles; it never picks an object,
// a method, a unit or a date for the question.
const opposite={子:'午',午:'子',丑:'未',未:'丑',寅:'申',申:'寅',卯:'酉',酉:'卯',辰:'戌',戌:'辰',巳:'亥',亥:'巳'};
export function analyzeRoleVoidTiming(chart,roles){
 const source={id:'SQ-ROLE-VOID-TIMING',sourceId:'SQ-2011',printedPages:[147,148,192],pdfPages:[165,166,210]};
 const groups=new Map();
 for(const r of roles){
  const palace=chart.cells[r.palace];if(!palace||palace.number===5||![...palace.branches].length)throw new Error('分类角色缺少明确外宫位置，不能核对旬空应期对象。');
  if(!groups.has(r.palace)){
   const branches=[...palace.branches];if(branches.some(b=>!opposite[b]))throw new Error('宫含地支无效，停止本项应期核对。');
   const voidBranches=branches.filter(b=>chart.voids.includes(b)),coverage=!voidBranches.length?'none':voidBranches.length===branches.length?'full':'partial';
   groups.set(r.palace,{id:'role-void-'+r.palace,palace:r.palace,palaceName:palace.name,roleIds:[],roleLabels:[],branches,voidBranches,coverage,
    fact:`${palace.name}宫含${branches.join('、')}；本时旬空${chart.voids}；${voidBranches.length?'仅本宫'+voidBranches.join('、')+'与旬空重叠':'本宫各支均未与本时旬空重叠'}`,
    routes:voidBranches.length?[
     {id:'ROLE-VOID-FILL',label:'若采用填实法',candidates:[...voidBranches],adopted:false},
     {id:'ROLE-VOID-CLASH',label:'若采用冲实法',candidates:voidBranches.map(b=>opposite[b]),adopted:false}
    ]:[],
    note:coverage==='partial'?'同宫只有部分支落空，未据此认定整宫同空。下列候选仅记录支级条件，是否适用于本题仍待核。':coverage==='full'?'本宫所含各支均与本时旬空重叠；这只是位置事实，尚未采用为本题应期。':'没有这项重叠，不等于事件没有应期，也不自动转用另一种方法。'});
  }
  const group=groups.get(r.palace);group.roleIds.push(r.id);group.roleLabels.push(r.label);
 }
 return {version:'GY-QM-ROLE-VOID-TIMING-0.1',xun:chart.xun,voids:chart.voids,groups:[...groups.values()],source,selectedRole:null,selectedMethod:null,unit:null,computedDate:null,
  summary:'各分类角色分别核对本时旬空；同宫只登记一组位置事实。填实、冲实分列，尚未选择本题对象、取法或单位。',
  boundary:'这里使用角色现落宫与本时旬空，不借日旬或出生年的旬空。一个对象的候选不转给另一个对象；不同候选不合并成统一应期，不任选较近日期。条件候选支不是事件必然发生的时间，也不构成预测命中。'};
}
