import {ZIWEI_TRANSFORMATION_VERSION,ZIWEI_TRANSFORMATION_KINDS,ZIWEI_TRANSFORMATION_SOURCES,ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_SOFTWARE_TRANSFORMATIONS} from './data/ziweiTransformations.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
export function reviewZiweiTransformations(chart,yearStem){
  const envelope={kind:'guanyi.ziwei.birth-transformation-review',version:ZIWEI_TRANSFORMATION_VERSION,yearStem,
    sources:ZIWEI_TRANSFORMATION_SOURCES,rows:[],status:'held',formalEligible:false,appliedToChart:false,
    scope:'仅按当前候选的生年天干，对照两份指定资料，并定位到已经排出的星曜。未选择正式四化口径，不是宫干飞化、自化、大限或流年四化，不产生吉凶或事件判断。'};
  if(!Object.hasOwn(ZIWEI_REPRODUCTION_TRANSFORMATIONS,yearStem))return {...envelope,reason:'生年天干缺失或无效，不能从公历年份猜填。'};
  if(!Array.isArray(chart?.majorStars)||chart.majorStars.length!==14||!Array.isArray(chart?.supportStars)||chart.supportStars.length!==14||!Array.isArray(chart?.palaces)||chart.palaces.length!==12)return {...envelope,reason:'当前资料缺少主辅星或宫位，暂不补算历史盘面。'};
  const stars=[...chart.majorStars,...chart.supportStars];
  function locate(name){
    const matches=stars.filter(s=>s.name===name);
    if(matches.length!==1)throw new Error(`${name}的位置缺失或重复，不能任选一处。`);
    const star=matches[0],palaces=chart.palaces.filter(p=>p.branchIndex===star.branchIndex);
    if(!Number.isInteger(star.branchIndex)||star.branchIndex<0||star.branchIndex>11||star.branch!==ZIWEI_BRANCHES[star.branchIndex]||palaces.length!==1||palaces[0].name!==star.palace||!ZIWEI_PALACE_NAMES.includes(star.palace))throw new Error(`${name}与宫位的对应不一致，须先复查原盘。`);
    const local=[...(palaces[0].majorStars||[]),...(palaces[0].supportStars||[])].filter(s=>s.name===name);
    if(local.length!==1||local[0].branchIndex!==star.branchIndex)throw new Error(`${name}在宫内与全盘的位置不一致。`);
    return {name,branch:star.branch,branchIndex:star.branchIndex,palace:star.palace};
  }
  try{
    if(new Set(stars.map(s=>s.name)).size!==28||new Set(chart.palaces.map(p=>p.name)).size!==12||new Set(chart.palaces.map(p=>p.branchIndex)).size!==12)throw new Error('主辅星或宫位存在重复，须先复查原盘。');
    for(const star of stars)locate(star.name);
    const rows=ZIWEI_TRANSFORMATION_KINDS.map((item,i)=>{
      const reproduction=locate(ZIWEI_REPRODUCTION_TRANSFORMATIONS[yearStem][i]),software=locate(ZIWEI_SOFTWARE_TRANSFORMATIONS[yearStem][i]);
      return {...item,reproduction,software,agrees:reproduction.name===software.name};
    });
    return {...envelope,status:'research-comparison',rows,differenceCount:rows.filter(r=>!r.agrees).length};
  }catch(error){return {...envelope,reason:error.message};}
}
