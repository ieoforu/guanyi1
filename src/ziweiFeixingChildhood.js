import {reviewZiweiPeriodBasis} from './ziweiPeriodBasis.js';
import {ziweiFiveElement} from './ziweiMajor.js';
import {buildFeixingGraph,FEIXING_SOURCES} from './ziweiFeixing.js';
import {validateFeixingReference} from './ziweiFeixingReference.js';
import {packFeixingPalace,validFeixingLayerFrame} from './ziweiFeixingYear.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
const mod=n=>(n%12+12)%12,kinds=['禄','权','科','忌'];
export const FEIXING_CHILDHOOD_SOURCES=Object.freeze([
 Object.freeze({title:'梁氏网文转录 · P64借夫妻宫立少小限',url:'https://www.transtar-csft-liang.url.tw/hot_189809.html',locator:'正文2005-10-26 P64问题一：第二大限前皆寄夫妻，观察起点为父母；第三限同到夫妻时起点不同',identity:'张世贤网站所载梁氏问答，转载2019-07-18；不是出版原页校勘，不采用例题的家境、健康或人员遭遇断语。'}),
 Object.freeze({...FEIXING_SOURCES[0],locator:'正文天地人三盘第2项：命宫所记首限论事改用夫妻宫'}),
 Object.freeze({title:'iztro · 当前软件运限前提',url:'https://docs.iztro.com/learn/horoscope',locator:'固定iztro 2.6.5的虚岁、童限及大限表；出生宫位与局数沿当前候选',identity:'本节采用并核对当前候选的年龄和起运表，不将软件起运日期或虚岁选择认作梁氏完整历法。'}),
]);
const boundary='少小限的夫妻原位与父母观察起点依指定网文；年龄、第二限起点及出生安星沿当前候选软件前提，未独立核为作者完整起运历法。父母观察起点不把出生盘改造成父母的完整命盘，不由本节断定家境、健康、亲属遭遇、事件或应期。成年限再次到夫妻宫时，不自动套用少小限。';
export function reviewFeixingLimitBasis(candidate,date,timeIndex,periods){
 const sources=FEIXING_CHILDHOOD_SOURCES,held=reason=>({status:'held',reason,sources,flights:[],boundary});
 const basis=reviewZiweiPeriodBasis(candidate,date,timeIndex,periods,{requireMonthly:false});
 if(basis.status!=='ready')return held(basis.reason||'当前查询虚岁与采用日的独立核算不符，先核年龄。');
 if(basis.age.expected<1)return held('当前口径的虚岁不足一岁；本节不把软件零岁套为原文少小限。');
 const graph=buildFeixingGraph(candidate),ref=validateFeixingReference(graph);
 if(ref.status!=='ready'||ref.natal?.status!=='ready')return held(ref.reason||ref.natal?.reason);
 const ps=candidate.chart.palaces,life=ps.find(p=>p.name==='命宫'),spouse=ps.find(p=>p.name==='夫妻'),parent=ps.find(p=>p.name==='父母');
 if(ps.some(p=>p.index!==mod(p.branchIndex-2)||p.ganzhi!==p.heavenlyStem+p.branch)||candidate.chart.life!==life.branch||candidate.chart.gender!==candidate.options.gender||!['男','女'].includes(candidate.chart.gender))return held('本命索引、命宫、性别或宫干资料不对应。');
 let bureau;try{bureau=ziweiFiveElement(life.heavenlyStem,life.branch);}catch(e){return held(e.message);}
 const firstAge=bureau.value,secondAge=firstAge+10,direction='甲丙戊庚壬'.includes(graph.yearStem)===(candidate.chart.gender==='男')?1:-1,decades=candidate.decades;
 if(candidate.chart.fiveElementsClass!==bureau.label||!Array.isArray(decades)||decades.length!==12||decades.slice(0,2).some((d,i)=>{const p=ps.find(p=>p.index===mod(life.index+direction*i));return !validFeixingLayerFrame(d,'大限')||d.index!==p.index||d.heavenlyStem!==p.heavenlyStem||d.earthlyBranch!==p.branch||!Array.isArray(d.ageRange)||d.ageRange.length!==2||d.ageRange[0]!==firstAge+10*i||d.ageRange[1]!==firstAge+10*i+9;}))return held('当前候选的局数、首两限宫序或年龄区间不自洽，不能确定少小限门槛。');
 const age=basis.age.expected,applicable=age<secondAge,scope={date,effectiveDate:basis.effectiveDate,timeIndex,age,ageRule:basis.age.rule,ageFormula:basis.age.formula,dayNote:basis.dayNote,firstAge,secondAge,firstRange:[...decades[0].ageRange],secondRange:[...decades[1].ageRange],direction,directionText:direction===1?'阳男／阴女顺行':'阴男／阳女逆行',bureau:bureau.label,applicable};
 const common={sources,boundary,basis,scope,flights:[],life:packFeixingPalace(life),spouse:packFeixingPalace(spouse),parent:packFeixingPalace(parent)};
 return {...common,status:'ready',graph,reference:ref,palaces:ps};
}
export function reviewFeixingChildhood(candidate,date,timeIndex,periods){
 const checked=reviewFeixingLimitBasis(candidate,date,timeIndex,periods);if(checked.status!=='ready')return checked;
 const {reference:ref,palaces:ps,scope}=checked,{age,firstAge,secondAge,applicable}=scope,life=ps.find(p=>p.name==='命宫'),spouse=ps.find(p=>p.name==='夫妻'),parent=ps.find(p=>p.name==='父母');
 const common={sources:checked.sources,boundary,basis:checked.basis,scope,flights:[],life:checked.life,spouse:checked.spouse,parent:checked.parent};
 if(!applicable)return {...common,status:'not-applicable',reason:`当前采用虚岁${age}，已到第二限${secondAge}岁起点；本节不再将夫妻宫作为少小限，不由当前成年宫位倒套少小限的父母观察起点。`};
 const d=periods.decadal,expectedName=age<firstAge?'童限':'大限',childNames=['命宫','财帛','疾厄','夫妻','福德','官禄'],expectedIndex=age<firstAge?ps.find(p=>p.name===childNames[age-1])?.index:life.index,softwarePalace=ps.find(p=>p.index===d?.index);
 const frameReady=validFeixingLayerFrame(d,expectedName)&&d.index===expectedIndex&&softwarePalace?.heavenlyStem===d.heavenlyStem&&softwarePalace?.branch===d.earthlyBranch;
 const active=frameReady?candidate.options.config.mutagens?.[d.heavenlyStem]:null,softwareStarsReady=Array.isArray(active)&&active.length===4&&new Set(active).size===4&&Array.isArray(d?.mutagen)&&d.mutagen.length===4&&d.mutagen.every((s,i)=>s===active[i]);
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({star:s.name,p}))),swRows=softwareStarsReady?d.mutagen.map((star,i)=>{const hits=all.filter(x=>x.star===star);return hits.length===1?{kind:kinds[i],star,natal:packFeixingPalace(hits[0].p)}:null;}):[],softwareReady=swRows.length===4&&swRows.every(Boolean);
 const flights=ref.edges.filter(e=>e.from==='夫妻');
 return {...common,status:'ready',flights,reason:`当前采用虚岁${age}，在第二限${secondAge}岁之前；本节按P64观察夫妻原位（${spouse.ganzhi}），以父母原位（${parent.ganzhi}）为观察起点。`,software:{status:softwareReady?'ready':'held',name:frameReady?d.name:null,palace:frameReady?packFeixingPalace(softwarePalace):null,rows:softwareReady?swRows:[],samePalace:softwareReady?softwarePalace.branchIndex===spouse.branchIndex:null,reason:softwareReady?'':'软件当前阶段宫名、索引、干支或承化星不足，对照待核；已核少小限原位保留。'}};
}

export function buildFeixingChildhoodSynthesis(candidate,periods,query){
 if(!query)return {findings:[],evidence:[]};
 let r;try{r=reviewFeixingChildhood(candidate,query.date,query.timeIndex,periods);}catch(e){r={status:'held',reason:e.message};}
 const base={id:'source:feixing:timing:childhood',title:'少小限的夫妻原位与父母观察起点',coverageKind:'method-common',source:FEIXING_CHILDHOOD_SOURCES[0],qualification:boundary},roles=createZiweiRoleScope(),evidence=[],refs=[];
 if(r.status==='held')return {findings:[roles.finish({...base,status:'held',text:r.reason,refs:[]})],evidence};
 const add=(id,text,fact,source,role)=>{roles.record(id,role);evidence.push({id,text,fact,source,roles:[role]});refs.push(id);};
 add('feixing:timing:childhood-scope',`采用虚岁${r.scope.age}；当前候选首限${r.scope.firstRange.join('—')}岁，第二限${r.scope.secondAge}岁起。`,{scope:'feixing-childhood-adopted-scope',...r.scope},FEIXING_CHILDHOOD_SOURCES[2],'当前采用的年龄与起运表（软件前提）');
 if(r.status==='ready'){
  add('feixing:timing:childhood-origin',`本次在第二限前，借本命夫妻（${r.spouse.ganzhi}）为少小限原位，以本命父母（${r.parent.ganzhi}）为观察起点。`,{scope:'feixing-childhood-observer',rule:'before-second-limit-spouse-parent',ageScopeId:'feixing:timing:childhood-scope',spouse:r.spouse,observer:r.parent},base.source,'少小限选宫与观察起点条件');
  add('feixing:timing:childhood-software',r.software.status==='ready'?('软件'+r.software.name+'命宫在本命'+r.software.palace.name+'；'+r.software.rows.map(e=>e.star+'化'+e.kind+'入本命'+e.natal.name).join('、')):r.software.reason,{scope:'feixing-childhood-software-comparison',...r.software},FEIXING_CHILDHOOD_SOURCES[2],'软件当前童限或首限的独立对照');
  for(const e of r.flights)add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:'natal-palace-reference',...e},FEIXING_SOURCES[0],'少小限夫妻原位宫干四化');
 }
 const condition={scope:r.scope,reference:r.status==='ready'?{spouse:r.spouse,parent:r.parent,flightIds:r.flights.map(e=>e.id)}:null,software:r.software||null};
 const text=r.reason+(r.status==='ready'?` ${r.flights.map(e=>e.star+'化'+e.kind+'入本命'+e.to).join('、')}。${r.software.status==='ready'?`软件当前另为${r.software.name}，命宫在本命${r.software.palace.name}（${r.software.palace.ganzhi}）；两份宫位及四化分开。`:r.software.reason}`:'');
 return {findings:[roles.finish({...base,status:r.status==='not-applicable'||r.software.status==='ready'?'ready':'held',text,refs,condition,checks:[{id:'age',text:r.basis.age.formula+'；'+r.basis.age.rule},{id:'limit',text:`本次年龄门槛沿当前候选的${r.scope.bureau}及首两限表；${r.scope.directionText}。`},...(r.status==='ready'?[{id:'origin',text:`少小限借本命夫妻（${r.spouse.ganzhi}），观察起点另为本命父母（${r.parent.ganzhi}）。`},...r.flights.map(e=>({id:e.id,text:`夫妻${e.stem}干：${e.star}化${e.kind} → 本命${e.to}（${e.toBranch}）。`}))]:[])]})],evidence};
}



