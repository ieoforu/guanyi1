// SQ-2011 pp.146–148: register the branch relations and the stated method
// order. This does not select a relevant instrument or a calendar unit.
const identities=[['戊','甲子','子'],['己','甲戌','戌'],['庚','甲申','申'],['辛','甲午','午'],['壬','甲辰','辰'],['癸','甲寅','寅']];
const clash={子:'午',丑:'未',寅:'申',卯:'酉',辰:'戌',巳:'亥',午:'子',未:'丑',申:'寅',酉:'卯',戌:'辰',亥:'巳'};
const combine={子:'丑',丑:'子',寅:'亥',卯:'戌',辰:'酉',巳:'申',午:'未',未:'午',申:'巳',酉:'辰',戌:'卯',亥:'寅'};
export function analyzeInstrumentTiming(chart,chiefChecks){
 for(const id of ['CHIEF-CLASH','CHIEF-PUNISH','CHIEF-VOID'])if(!chiefChecks.some(c=>c.id===id&&typeof c.met==='boolean'))throw new Error('缺少值符冲、刑或旬空核对，不能认定六仪后续方法的前提。');
 const partial=chiefChecks.some(c=>c.id==='CHIEF-VOID'&&c.met&&c.voidCoverage==='partial');
 const definite=chiefChecks.filter(c=>c.met&&!(c.id==='CHIEF-VOID'&&c.voidCoverage==='partial'));
 const prerequisiteMet=definite.length?false:partial?null:true;
 const prerequisite={met:prerequisiteMet,triggeredChiefIds:chiefChecks.filter(c=>c.met).map(c=>c.id),
  status:definite.length?'chief-route-present':partial?'partial-void-pending':'chief-checks-clear',
  reason:definite.length?'值符冲、刑或整宫旬空已有触发，不满足本段转看天盘六仪的前提；不能另挑六仪中较有利的候选替换。':partial?'值符宫仅部分支落空，尚不能认定“无空”或整宫同空，后续方法前提保持待核。':'已核值符冲、刑、旬空三项均未触发，具备本段继续核对六仪冲合的先后前提；尚未选择本题对象或单位。'};
 const objects=identities.map(([instrument,xun,branch])=>{
  const found=Object.values(chart.cells).filter(c=>c.number!==5).flatMap(c=>[['heaven',false],['heavenExtra',true]].filter(([key])=>c[key]===instrument).map(([key,hosted])=>({c,key,hosted})));
  if(found.length!==1)throw new Error('六仪天盘主寄位置不能唯一确定，停止后续应期核对。');
  const {c,hosted}=found[0],branches=[...c.branches];
  const checks=[
   {id:'INSTRUMENT-'+instrument+'-CLASH',kind:'clash',met:branches.includes(clash[branch]),relatedBranches:branches.filter(b=>b===clash[branch]),candidates:[combine[branch]],label:'逢冲以合取支'},
   {id:'INSTRUMENT-'+instrument+'-COMBINE',kind:'combine',met:branches.includes(combine[branch]),relatedBranches:branches.filter(b=>b===combine[branch]),candidates:[clash[branch]],label:'逢合以冲取支'}
  ];
  const noRelation=checks.every(c=>!c.met);
  return {instrument,xun,branch,palace:c.number,palaceName:c.name,branches,hosted,key:'heaven:'+(hosted?'hosted:':'main:')+instrument,
   fact:`天盘${hosted?'随禽寄干':''}${instrument}对应${xun}所带${branch}，在${c.name}宫，宫含${branches.join('、')}`,
   checks,prerequisiteMet:prerequisiteMet===false?false:hosted?null:prerequisiteMet,
   identityNote:hosted?'随禽寄干位置事实保留；本段未明确寄干在具体事项中的采用条件，不能当主干直接采用。':'本仪为可见天盘主干；位置明确不等于已选为本题应期对象。',
   starDoor:{localPrerequisiteMet:noRelation,adopted:false,reason:noRelation?'本仪位置未见所列冲合；只有选定本题对象并通过前序条件后，才可继续核星门生克，当前没有据此另选日期。':'本仪已有冲合条件，不以本仪“既无冲又无合”为由跳到星门生克法。'},
   adopted:false};
 });
 return {version:'GY-QM-INSTRUMENT-TIMING-0.1',prerequisite,objects,selectedInstrument:null,selectedObject:null,computedDate:null,unit:null,
  source:{id:'SQ-INSTRUMENT-TIMING',sourceId:'SQ-2011',printedPages:[146,147,148],pdfPages:[164,165,166]},
  adoption:'六甲所带支与落宫含支的纵向比较依主本146页登记，冲取合、合取冲及先后前提依147—148页。逐仪条件登记不是完整事项取用法，也未追认已读《奇门法窍》原本。',
  boundary:'各仪身份和主寄位置分别核对；候选仅属于该仪、该条条件，不合并成应期、不计票、不任选最早日期。星门后续前提按被选对象分别检查，不能以其他仪触发冲合替代本仪的条件。'};
}
