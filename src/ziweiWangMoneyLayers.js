import {calculateZiweiHoroscope} from './ziweiCalculationScope.js';
import {reviewWangMoneyTianLiang} from './ziweiWangMoney.js';
import {reviewWangReading} from './ziweiWangReading.js';
import {WANG_TIMING_SOURCE,WANG_FLOW_QU} from './ziweiWangTiming.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';

export const WANG_MONEY_LAYERS_SOURCE=Object.freeze({...WANG_TIMING_SOURCE,pages:[81,82,145,146],locator:'第145—146页某男士财帛例题的大限忌、流年忌及流曲位置；流曲查表另据第81—82页',identity:'指定网络重排本的例题提供分别追查位置的线索；以下观察分组由观易整理，沿当前所选软件宫位、四化和层干，不移用原例的出生资料、年份、财务经历或结局。出版版次对应及完整取舍仍待核。'});
const tableSource={...WANG_TIMING_SOURCE,pages:[81,82],locator:'文曲流曜按已采用本层天干查指定表；本层起干借用当前软件配置'},softwareSource={title:'iztro 2.6.5 · 当前配置的宫位、四化与流曲',url:'https://docs.iztro.com/posts/horoscope'};
const stems='甲乙丙丁戊己庚辛壬癸',pack=p=>({name:p.name,branch:p.branch,branchIndex:p.branchIndex,index:p.index,ganzhi:p.ganzhi});
const relation=(a,b)=>a===b?'同宫':(a+6)%12===b?'对宫':[4,8].some(n=>(a+n)%12===b)?'三合':'原位四正之外';
const at=p=>`本命${p.name}（${p.ganzhi}）`;
const boundary='本组只在天梁本有原位坐财帛的例题入口下，分别核对当前大限、流年忌的承化原位及文献流曲参考位置。层干、宫名与四化沿当前软件设置，不称为已完整复现原书安星。流曲参考位置与软件流曲对照分开，不能把原位文曲化忌直接贴到流曲，也不把两项位置当成多份事件证据。这里未核定全部流曜、空宫参照后的完整互涉、夹宫及组合取舍；不以同宫、三合、对宫或两个忌判断得失、破财、回款、经营结果或发生年月。第145页本命动荡星范围及四／六煞采用仍有自己的待核处，不因这组位置可读而解除。';

export function reviewWangMoneyLayers(candidate,periods,query){
 const held=reason=>({status:'held',reason,source:WANG_MONEY_LAYERS_SOURCE,boundary,rows:[],sourceRuleComplete:false});
 if(!query?.date)return held('没有明确的当前查询日期与时辰，不沿用旧运限核对财务星组。');
 let native,reading;
 try{native=reviewWangMoneyTianLiang(candidate);reading=reviewWangReading(candidate,{name:'财务例题位置复查',palaces:['财帛']},periods,query);}catch{return held('当前本命宫位或星曜资料不足，暂缓财务分层复查。');}
 if(native.status==='held'||reading.status!=='ready')return held(native.reason||reading.reason);
 const ps=candidate.chart.palaces,rows=[{key:'natal-entry',title:'例题入口只看天梁本有原位',status:'ready',data:{applies:native.applies,anchor:native.anchor,origin:native.origin},text:native.applies?'天梁本有原位在财帛。本组只继续核对所列位置，不移用原例经历，也不解除本命财帛条文的其他待核前提。':'天梁本有原位不在财帛，不套入本例的分层观察入口；对宫参照不改称原位坐守，也不据此否定财务主题。'}];
 if(!native.applies)return {status:'ready',complete:true,applies:false,source:WANG_MONEY_LAYERS_SOURCE,boundary,rows,sourceRuleComplete:false};
 const all=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({s,p}))),locate=name=>{const hits=all.filter(t=>t.s.name===name);return hits.length===1?pack(hits[0].p):null;};
 let current;
 if(reading.queryBasis?.status==='ready')try{current=calculateZiweiHoroscope(candidate.options,query.date,query.timeIndex);}catch{}
 const flowCurve=(layer,key)=>{
  if(!Array.isArray(layer?.stars)||layer.stars.length!==12||layer.stars.some(ss=>!Array.isArray(ss)||ss.some(s=>!s||typeof s.name!=='string')))return null;
  const name=key==='decadal'?'运曲':'流曲',hits=layer.stars.flatMap((ss,index)=>ss.filter(s=>s.name===name).map(s=>({s,p:ps.find(p=>p.index===index)})));
  return hits.length===1&&hits[0].s.scope===key?{name,scope:key,origin:pack(hits[0].p)}:null;
 };
 for(const l of reading.layers){
  if(l.status!=='ready'){rows.push({key:l.key,title:(l.key==='decadal'?'大限':'流年')+'财帛、忌与流曲分别定位',status:l.notStarted&&reading.queryBasis?.status==='ready'?'not-started':'held',data:{scope:l.key},text:l.reason});continue;}
  const p=periods[l.key],target=l.targets[0],stem=p.heavenlyStem,branch=WANG_FLOW_QU[stems.indexOf(stem)],curvePalace=ps.find(p=>p.branch===branch);
  const referenceCurve=curvePalace?{name:l.key==='decadal'?'运曲':'流曲',scope:l.key,stem,ganzhi:l.ganzhi,origin:pack(curvePalace)}:null;
  const jiName=l.transformsComplete?p.mutagen[3]:null,jiOrigin=jiName?locate(jiName):null,ji=jiOrigin?{star:jiName,kind:'忌',scope:l.key,ganzhi:l.ganzhi,origin:jiOrigin}:null;
  const actual=flowCurve(p,l.key),expected=flowCurve(current?.[l.key],l.key),softwareReady=actual&&expected&&actual.origin.index===expected.origin.index,softwareCurve=softwareReady?actual:null;
  const softwareStatus=softwareReady?'ready':'held',agrees=referenceCurve&&softwareCurve?referenceCurve.origin.branchIndex===softwareCurve.origin.branchIndex:null;
  const complete=!!ji&&!!referenceCurve&&softwareReady;
  rows.push({key:l.key,title:l.name+'财帛、忌与流曲分别定位',status:complete?'ready':'held',data:{scope:l.key,ganzhi:l.ganzhi,landing:pack(target.landing),quartet:target.surrounding.map(pack),ji,referenceCurve,softwareCurve,softwareStatus,agrees},
   text:`${l.ganzhi}${l.name}财帛叠${at(target.landing)}，所列原位四正为${target.surrounding.map(p=>p.name+'（'+p.ganzhi+'）').join('、')}。${ji?`${l.name}${ji.star}化忌的承化原位在${at(ji.origin)}，${target.surrounding.some(p=>p.branchIndex===ji.origin.branchIndex)?'位于':'未位于'}本层所列财帛四正。`:l.transformsReason||'本层完整四化或唯一承化原位待核。'}${referenceCurve?`按已采用${stem}干查指定文献表，${referenceCurve.name}参考位置在${at(referenceCurve.origin)}。`:'文献流曲参考位置仍待核。'}${softwareCurve?`软件${softwareCurve.name}在${at(softwareCurve.origin)}，${agrees?'本次位置相合':'与文献查表存在差异，分别保留'}。`:'软件本层流曲缺失、重复、错层或与当前候选查询不对应；文献已知查表位置单独保留。'}原位承化星和流曲是不同身份，不自动附加同一种四化。`});
 }
 const d=rows.find(r=>r.key==='decadal'),y=rows.find(r=>r.key==='yearly'),dj=d.data.ji,yj=y.data.ji,curve=y.data.referenceCurve;
 const contactReady=!!dj&&!!yj&&!!curve,notStarted=d.status==='not-started';
 const contacts=contactReady?{directJiRelation:relation(dj.origin.branchIndex,yj.origin.branchIndex),referenceCurveToDecadalJi:relation(curve.origin.branchIndex,dj.origin.branchIndex),referenceCurveToYearlyJi:relation(curve.origin.branchIndex,yj.origin.branchIndex),decadalJi:dj,yearlyJi:yj,yearlyReferenceCurve:curve}:null;
 rows.push({key:'contacts',title:'两层忌与流曲参考落点，只列位置关系',status:contactReady?'ready':notStarted?'not-started':'held',data:{contacts},text:contacts?`大限${dj.star}化忌与流年${yj.star}化忌的承化原位为${contacts.directJiRelation}；流年流曲参考位置在${at(curve.origin)}，与大限忌的原位为${contacts.referenceCurveToDecadalJi}，与流年忌的原位为${contacts.referenceCurveToYearlyJi}。这三项是观易整理的位置对照，不能自动命名为双忌、完整互涉或财务结果，也不扩大为本例夹宫等其余分支。`:notStarted?'当前尚未进入大限，不以童限代替大限忌补出两层关系；已知流年与本命原位继续保留。':'两层忌的承化原位或文献流曲参考位置仍待核，不能由缺资料补出双忌或完整互涉。'});
 return {status:'ready',complete:rows.every(r=>r.status==='ready'),applies:true,query:{date:query.date,timeIndex:query.timeIndex,effectiveDate:reading.queryBasis?.effectiveDate||null},source:WANG_MONEY_LAYERS_SOURCE,boundary,rows,sourceRuleComplete:false};
}

export function buildWangMoneyLayersSynthesis(candidate,periods,query){
 const r=reviewWangMoneyLayers(candidate,periods,query),roles=createZiweiRoleScope(),evidence=new Map(),refs=[];
 const base={id:'source:wang:money:layer-interaction',title:'财务例题：大限忌、流年忌与流曲分开复查',source:WANG_MONEY_LAYERS_SOURCE,coverageKind:'topic-specific',qualification:boundary};
 if(r.status==='held')return {findings:[roles.finish({...base,status:'held',text:r.reason,refs:[]})],evidence:[]};
 const add=(id,text,fact,role,source)=>{if(!evidence.has(id))evidence.set(id,{id,text,fact,source,roles:[]});const e=evidence.get(id);if(!e.roles.includes(role))e.roles.push(role);roles.record(id,role,source);refs.push(id);};
 for(const row of r.rows){
  const data=row.data,role='财务分层复查的'+row.title;
  if(data.ji){const j=data.ji;add(`wang:layer:${j.scope}:${j.star}`,`${j.ganzhi}${j.scope==='decadal'?'大限':'流年'}${j.star}化忌在${at(j.origin)}`,{scope:j.scope,queryDate:query.date,timeIndex:query.timeIndex,ganzhi:j.ganzhi,star:j.star,kind:'忌',branchIndex:j.origin.branchIndex,palace:j.origin.name},role+'：所选软件四化',softwareSource);}
  if(data.referenceCurve){const c=data.referenceCurve;add('wang:money-layer:reference-curve:'+c.scope,`${c.ganzhi}已采用层干查表，${c.name}参考位置在${at(c.origin)}`,{...c,scope:'wang-money-flow-curve-reference',periodScope:c.scope,status:'ready',query:r.query,sourceRuleComplete:false},role+'：文献表与借用层干',tableSource);}
  if(data.softwareCurve){const c=data.softwareCurve;add('wang:money-layer:software-curve:'+c.scope,`软件${c.name}在${at(c.origin)}`,{scope:'selected-software-period-star',status:'ready',periodScope:c.scope,queryDate:query.date,timeIndex:query.timeIndex,star:c.name,origin:c.origin},role+'：当前软件流曜',softwareSource);}
  if(row.status==='ready')add('wang:money-layer:group:'+row.key,row.text,{scope:'wang-money-layer-position-group',status:'ready',key:row.key,query:r.query||null,actual:row.data,sourceRuleComplete:false},role+'：有限位置分组',WANG_MONEY_LAYERS_SOURCE);
 }
 return {findings:[roles.finish({...base,status:r.complete?'ready':'held',text:r.applies?'在天梁本有原位坐财帛的入口下，分别复查当前大限、流年忌的承化原位、两层财帛宫及流曲位置。文献查表和软件流曲单列；原例结局不迁移，完整财务取舍继续未决。'+(r.complete?'':' 部分层次或对照尚未齐备，已知位置分别保留。'):r.rows[0].text,refs:[...new Set(refs)],condition:{applies:r.applies,query:r.query||null,sourceRuleComplete:false,rows:r.rows.map(row=>({key:row.key,status:row.status,data:row.data}))},checks:r.rows.map(row=>({id:row.key,text:row.title+'：'+row.text}))})],evidence:[...evidence.values()]};
}
