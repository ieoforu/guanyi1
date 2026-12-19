// SQ-2011 p.146 explicitly distinguishes these vertical comparisons.
// pp.147–148 state the later timing route, but do not specify one unique
// comparison or map it to a branch/day. Keep facts and adoption separate.
import {nativeQimenElement,compareQimenElements} from './qimenStates.js';
const instruments=[...'戊己庚辛壬癸'];
const tri=x=>x===true||x===false||x===null;
const conjunction=values=>values.some(v=>v===false)?false:values.every(v=>v===true)?true:null;
const verbs={'same-element':'五行同类',generates:'生','generated-by':'受生于',controls:'克','controlled-by':'受克于'};
function compare(id,label,left,right){
 const kind=compareQimenElements(left.element,right.element);
 return {id,label,left:{...left},right:{...right},kind,text:`${left.name}（${left.element}）${verbs[kind]}${right.name}（${right.element}）`,adopted:false};
}
export function analyzeStarDoorTiming(chart,instrumentTiming){
 if(!tri(instrumentTiming?.prerequisite?.met)||!Array.isArray(instrumentTiming?.objects)||instrumentTiming.objects.length!==6||new Set(instrumentTiming.objects.map(o=>o.instrument)).size!==6||instrumentTiming.objects.some(o=>!instruments.includes(o.instrument)))throw new Error('缺少完整六仪和前序条件，不能继续核星门。');
 const chief=instrumentTiming.prerequisite.met;
 const objects=instrumentTiming.objects.map(o=>{
  const c=chart.cells[o.palace],identity=o.hosted?null:true;
  if(typeof o.hosted!=='boolean'||!c||c.number===5||c[o.hosted?'heavenExtra':'heaven']!==o.instrument||o.key!=='heaven:'+(o.hosted?'hosted:':'main:')+o.instrument||o.hosted&&c.companion!=='天禽'||o.prerequisiteMet!==conjunction([chief,identity]))throw new Error('六仪主寄身份或前序记录不对应，不能另借星门继续推时。');
  if(!Array.isArray(o.checks)||o.checks.length!==2||!o.checks.some(x=>x.kind==='clash')||!o.checks.some(x=>x.kind==='combine')||o.checks.some(x=>typeof x.met!=='boolean')||typeof o.starDoor?.localPrerequisiteMet!=='boolean'||o.starDoor.localPrerequisiteMet!==o.checks.every(x=>!x.met))throw new Error('本仪无冲合的前提不完整或不一致，停止星门后续核对。');
  const noRelation=o.starDoor.localPrerequisiteMet,met=conjunction([chief,identity,noRelation]);
  const star={kind:'star',name:o.hosted?c.companion:c.star,element:nativeQimenElement('star',o.hosted?c.companion:c.star)},door={kind:'door',name:c.door+'门',element:nativeQimenElement('door',c.door)},palace={kind:'palace',name:c.name+'宫',element:c.element};
  const reasons=[];
  if(chief===false)reasons.push('值符前序已有触发，不能跳到本段。');
  else if(chief===null)reasons.push('值符前序含部分旬空，尚不能认定无空。');
  if(!noRelation)reasons.push('本仪已有冲合条件，不能以本仪无冲合进入本段。');
  if(o.hosted)reasons.push('本仪为随禽寄干，具体事项中的采用条件仍待核。');
  if(met===true)reasons.push('本仪具备继续核对本段的前序条件，但还没有选定本题对象、比较方法或时间单位。');
  return {key:o.key,instrument:o.instrument,xun:o.xun,branch:o.branch,palace:c.number,palaceName:c.name,hosted:o.hosted,
   star,door,palaceElement:c.element,prerequisite:{met,chief,identity,noRelation,reasons},
   comparisons:[compare('star-palace','星与宫',star,palace),compare('door-palace','门与宫',door,palace),compare('star-door','星与门',star,door)],
   selectedComparison:null,adopted:false,candidates:[],computedDate:null,unit:null};
 });
 return {version:'GY-QM-STAR-DOOR-TIMING-0.1',objects,selectedInstrument:null,selectedComparison:null,computedDate:null,unit:null,
  source:{id:'SQ-STAR-DOOR-TIMING',sourceId:'SQ-2011',printedPages:[146,147,148],pdfPages:[164,165,166]},
  summary:'逐仪核对前序，并分列星本身、门本身与宫位五行的关系；这些比较事实没有选作应期。',
  unresolved:['主本146页列明星与宫、门与宫及星门之间可作比较；147—148页的后续应期段没有在本版已核范围内明确唯一比较对象。','尚未确定本题采用哪一仪、哪组比较，以及如何从“生逢生日、克逢克日”对应到地支和年、月、日、时单位。','本段为主本转述的规则，尚未以《奇门法窍》可靠原刊影像完成回校，不从底本未明的网络转录补定唯一取法。'],
  boundary:'比较使用星和门本身的五行，不借用角色落宫五行代替；同宫也不等于这些不同层的五行比和。随禽寄干按天禽单列，不改名为天芮；八神不纳入本段五行比较。不同方向不计票、不抵消、不任挑一项配日期，前序通过也不等于已能判断事件发生时间。'};
}
