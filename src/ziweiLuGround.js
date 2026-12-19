import {ziweiPalaceStems,ziweiFiveElement,locateZiweiMajor,arrangeZiweiMajorStars} from './ziweiMajor.js';
import {ZIWEI_MAJOR_SOURCE,ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';
import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewZiweiNatalMetadata,ziweiNatalMetadataValue} from './ziweiNatalMetadata.js';
const majorNames=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0])));
export const LU_WANG_GROUND_SOURCE=Object.freeze({id:'ZW-LU-WANG-SCAN-585D1210',title:'《紫微斗数讲义·安星法》陆著王注扫描件',url:'https://vr-d.com/pdf-file/紫微斗数/紫微斗数讲义_安星法_王亭之.pdf',sha256:'585d1210c17ad5036e2a49ba5677fe5e0c8fffcbc057bc107bc7edf015938809',
 pages:99,reviewedPages:[1,4,82,83],printedPages:[147,148,149],
 identity:'封面题陆斌兆编著、王亭之补注；序署八六年夏，属于序文署时，不能据此确定出版日期。封面丛书标记与出版机构对应、完整版权页待核，具体印次未核。',
 locator:'PDF第82—83页，印刷第147—149页：陆氏地盘起例、例图及王氏补注',
 distinction:'本节取陆氏正文的身宫纳音安星法；王氏补注另谈天地盘命的使用条件，未在此自动选择。'});

export function calculateLuGround({yearStem,lunarDay,bodyBranch}={}){
 const bodyIndex=ZIWEI_BRANCHES.indexOf(bodyBranch);
 if(bodyIndex<0)throw new Error('请提供已确认的身宫地支。');
 const stems=ziweiPalaceStems(yearStem),element=ziweiFiveElement(stems[bodyIndex].stem,bodyBranch),position=locateZiweiMajor(lunarDay,element.value);
 return {bodyBranch,yearStem,lunarDay,bureau:{...element,sourceId:LU_WANG_GROUND_SOURCE.id},position,
  stars:arrangeZiweiMajorStars(position.branchIndex),source:LU_WANG_GROUND_SOURCE,formulaSource:ZIWEI_MAJOR_SOURCE};
}

export function reviewLuGround(candidate){
 const source=LU_WANG_GROUND_SOURCE,held=reason=>({status:'held',reason,source,rows:[]});
 const chart=candidate?.chart,ps=chart?.palaces,birth=chart?.rawDates?.lunarDate;
 if(!Array.isArray(ps)||ps.length!==12||new Set(ps.map(p=>p?.branchIndex)).size!==12||new Set(ps.map(p=>p?.name)).size!==12||ps.some(p=>!p||!Number.isInteger(p.branchIndex)||p.branchIndex<0||p.branchIndex>11||p.branch!==ZIWEI_BRANCHES[p.branchIndex]||!ZIWEI_PALACE_NAMES.includes(p.name)||!Array.isArray(p.majorStars)))return held('当前本命宫位或主星资料不足，暂缓地盘对照。');
 const all=ps.flatMap(p=>p.majorStars);
 if(all.length!==14||new Set(all.map(s=>s?.name)).size!==14||ps.some(p=>p.majorStars.some(s=>!s||!majorNames.has(s.name)||s.branchIndex!==p.branchIndex||s.branch!==p.branch)))return held('当前十四主星缺失、重复或原位不对应，暂缓对照。');
 if(!birth||typeof birth.isLeap!=='boolean'||birth.isLeap)return held(birth?.isLeap?'本例尚未独立核定出生闰月在陆氏地盘中的采用方式，暂不套用。':'出生农历日期或闰月资料不足，暂缓对照。');
 const metadata=reviewZiweiNatalMetadata(candidate);
 if(['body','bodyFlags'].some(key=>metadata.fields[key].status!=='ready'))return held('当前身宫文字或标记与采用设置不对应，暂缓地盘对照。');
 const yearStem=chart.rawDates.chineseDate?.yearly?.[0];
 let ground;
 try{
  ground=calculateLuGround({yearStem,lunarDay:birth.lunarDay,bodyBranch:chart.body});
  const stems=ziweiPalaceStems(yearStem);
  if(ps.some(p=>p.heavenlyStem!==stems[p.branchIndex].stem||p.ganzhi!==p.heavenlyStem+p.branch))return held('当前宫干与已采用年干不对应，暂不另取身宫纳音。');
  const bodies=ps.filter(p=>p.isBody);
  if(bodies.length!==1||bodies[0].branch!==chart.body)return held('当前身宫原位不对应，暂缓地盘对照。');
 }catch(e){return held(e.message);}
 const rows=ps.slice().sort((a,b)=>a.branchIndex-b.branchIndex).map(p=>{
  const current=p.majorStars.map(s=>s.name),reference=ground.stars.filter(s=>s.branchIndex===p.branchIndex).map(s=>s.name);
  return {name:p.name,branch:p.branch,ganzhi:p.ganzhi,current,reference,different:current.slice().sort().join('|')!==reference.slice().sort().join('|')};
 });
 return {status:'ready',source,ground,rows,natalBureau:ziweiNatalMetadataValue(metadata,'fiveElementsClass'),differences:rows.filter(r=>r.different),selectionImplemented:false,
  basis:'沿用当前候选已采用的年干、命身位置及农历出生日；本节只按身宫纳音另排十四主星，宫名保留当前本命位置。',
  formulaNote:'安紫微及十四主星公式复用已核的《安星法及推断实例》重排表，另以本扫描件印刷第148页例图逐星核对；不把两个书目合成同一版本。',
  boundary:'本对照不是当前软件的大限盘，也不是梁氏网页所称的大限地盘。未重排辅杂曜、四化、庙旺及运限，未依王氏补注自动选定天地盘命，不推断先天根源、祖德或人生结果。'};
}
