import {ZIWEI_PALACE_NAMES} from './ziweiBase.js';
import {reviewFeixingLimitBasis,FEIXING_CHILDHOOD_SOURCES} from './ziweiFeixingChildhood.js';
import {packFeixingPalace,validFeixingLayerFrame,FEIXING_YEAR_SOURCES} from './ziweiFeixingYear.js';
import {FEIXING_SOURCES} from './ziweiFeixing.js';
import {createZiweiRoleScope} from './ziweiEvidenceRoles.js';
const mod=n=>(n%12+12)%12,kinds=['禄','权','科','忌'];
export const FEIXING_DECADE_SOURCES=Object.freeze([
 Object.freeze({...FEIXING_CHILDHOOD_SOURCES[1],title:'张世贤 · 天地人三盘的大限顺逆',locator:'正文天地人三盘第2项：命宫起限、每宫十年、阳男阴女顺／阳女阴男逆；首限论事另借夫妻宫'}),
 FEIXING_YEAR_SOURCES[2],FEIXING_CHILDHOOD_SOURCES[0],FEIXING_CHILDHOOD_SOURCES[2],
]);
const boundary='大限宫序按网页顺逆另排，虚岁、局数起运年龄、日期和年界沿当前候选的软件前提；这些前提经过自洽核对，未独立核为作者完整起运历法。第二限前另查少小限，不把软件童限或首限命宫直接充作本节第二限起的大限。动盘论事宫按所踏本命宫干及网页十干表飞化，本命和大限宫名分别保留。位置与来源相同不增加事件证据，不推十年成败、年份或月份，不评分。';
export const feixingDecadeFrameFact=r=>({scope:'feixing-decade-frame',index:r.frame.index,step:r.frame.step,direction:r.frame.direction,ageRange:r.ageRange,palaceNames:r.frame.palaceNames,palaces:r.rows.map(p=>({decadeName:p.decadeName,natal:p.natal}))});
export function calculateFeixingDecadeFrame(lifeIndex,direction,step){
 if(!Number.isInteger(lifeIndex)||lifeIndex<0||lifeIndex>11||![1,-1].includes(direction)||!Number.isInteger(step)||step<1||step>11)throw new Error('大限命宫、顺逆或限序无效；第二限前须另核少小限。');
 const index=mod(lifeIndex+direction*step);
 return {name:'大限',index,step,direction,palaceNames:Array.from({length:12},(_,i)=>ZIWEI_PALACE_NAMES[mod(index-i)])};
}
export function reviewFeixingDecade(candidate,date,timeIndex,periods){
 const sources=FEIXING_DECADE_SOURCES,held=reason=>({status:'held',reason,sources,rows:[],boundary});
 const checked=reviewFeixingLimitBasis(candidate,date,timeIndex,periods);if(checked.status!=='ready')return held(checked.reason);
 const {scope,palaces:ps,reference:ref}=checked,common={sources,boundary,basis:checked.basis,scope,rows:[]};
 if(scope.applicable)return {...common,status:'not-applicable',reason:`当前采用虚岁${scope.age}，在第二限${scope.secondAge}岁之前；本节尚未进入第二限起的大限核对范围，不输出本层十二宫，另按P64核少小限夫妻原位。`};
 const life=ps.find(p=>p.name==='命宫'),step=Math.floor((scope.age-scope.firstAge)/10);
 if(step>11)return held('查询已超过本节十二宫的大限范围，不循环重用第一限。');
 const frame=calculateFeixingDecadeFrame(life.index,scope.direction,step),ageRange=[scope.firstAge+step*10,scope.firstAge+step*10+9];
 // The adopted table supplies age premises, while this frame is derived from
 // the natal life position and direction. Validate the full adopted table.
 if(candidate.decades.some((d,i)=>{const p=ps.find(p=>p.index===mod(life.index+scope.direction*i));return !validFeixingLayerFrame(d,'大限')||d.index!==p.index||d.heavenlyStem!==p.heavenlyStem||d.earthlyBranch!==p.branch||!Array.isArray(d.ageRange)||d.ageRange.length!==2||d.ageRange[0]!==scope.firstAge+10*i||d.ageRange[1]!==scope.firstAge+10*i+9;}))return held('当前采用的大限表在十二宫宫序、宫干或年龄区间中有不对应，先核起运前提。');
 const rows=ps.slice().sort((a,b)=>a.index-b.index).map(p=>({decadeName:frame.palaceNames[p.index],natal:packFeixingPalace(p),flights:ref.edges.filter(e=>e.fromBranchIndex===p.branchIndex).map(e=>({...e,decadeFrom:frame.palaceNames[p.index],decadeTo:frame.palaceNames[mod(e.toBranchIndex-2)]}))}));
 const origin=rows.find(p=>p.decadeName==='命宫'),d=periods?.decadal;
 const softwareFrameReady=validFeixingLayerFrame(d,'大限')&&d.index===frame.index&&d.heavenlyStem+d.earthlyBranch===origin.natal.ganzhi;
 const active=candidate.options.config.mutagens?.[origin.natal.stem],softwareStarsReady=softwareFrameReady&&Array.isArray(active)&&active.length===4&&new Set(active).size===4&&Array.isArray(d.mutagen)&&d.mutagen.length===4&&kinds.every((_,i)=>typeof active[i]==="string"&&d.mutagen[i]===active[i]);
 const stars=ps.flatMap(p=>[...p.majorStars,...p.supportStars].map(s=>({star:s.name,p}))),softwareRows=softwareStarsReady?d.mutagen.map((star,i)=>{const hits=stars.filter(s=>s.star===star);return hits.length===1?{kind:kinds[i],star,natal:packFeixingPalace(hits[0].p),decadePalace:frame.palaceNames[hits[0].p.index]}:null;}):[],ready=softwareRows.length===4&&softwareRows.every(Boolean);
 return {...common,status:'ready',reason:`采用虚岁${scope.age}，在${ageRange.join('—')}岁区间；第${step+1}限命宫踏本命${origin.natal.name}（${origin.natal.ganzhi}），本节另按顺逆排大限十二宫。`,frame,ageRange,rows,origin,software:{status:ready?'ready':'held',frameStatus:softwareFrameReady?'ready':'held',reason:ready?'':'软件当前大限宫序、干支或四化承星不足，对照待核；本节已核宫序与原位宫干飞化保留。',rows:ready?softwareRows:[],sameStars:ready?origin.flights.every((e,i)=>e.star===softwareRows[i].star):null}};
}
export function buildFeixingDecadeSynthesis(candidate,topic,periods,query){
 if(!query)return {findings:[],evidence:[]};
 let r;try{r=reviewFeixingDecade(candidate,query.date,query.timeIndex,periods);}catch(e){r={status:'held',reason:e.message};}
 const sources=FEIXING_DECADE_SOURCES,evidence=[],findings=[],roles=createZiweiRoleScope(),base={source:sources[0],coverageKind:'method-common',qualification:boundary};
 const add=(id,text,fact,source,role)=>{const row=evidence.find(e=>e.id===id);if(row){if(!row.roles.includes(role))row.roles.push(role);}else evidence.push({id,text,fact,source,roles:[role]});roles.record(id,role);return id;},push=f=>findings.push(roles.finish(f));
 if(r.status==='held'){for(const [key,title] of [['decadal-frame','按顺逆另核大限十二宫'],['decadal-flights','大限论事宫原位宫干与软件四化']])push({...base,id:'source:feixing:timing:'+key,title,status:'held',text:r.reason,refs:[]});return {findings,evidence};}
 const scopeId='feixing:timing:decade-adopted-scope',scopeFact={scope:'feixing-decade-adopted-scope',...r.scope};
 const scopeRef=role=>add(scopeId,`采用虚岁${r.scope.age}，首限${r.scope.firstAge}岁、第二限${r.scope.secondAge}岁起；${r.scope.directionText}。`,scopeFact,sources[3],role);
 if(r.status==='not-applicable'){for(const [key,title] of [['decadal-frame','按顺逆另核大限十二宫'],['decadal-flights','大限论事宫原位宫干与软件四化']])push({...base,id:'source:feixing:timing:'+key,title,status:'not-started',text:r.reason,source:sources[2],refs:[scopeRef('第二限前的大限适用范围')],condition:{state:'before-second-limit',scope:r.scope}});return {findings,evidence};}
 const frameId='feixing:timing:decade-frame',frameFact=feixingDecadeFrameFact(r);
 const frameRef=role=>add(frameId,r.reason,frameFact,sources[0],role);
 push({...base,id:'source:feixing:timing:decadal-frame',title:'按顺逆另核大限十二宫',status:'ready',text:r.reason,refs:[scopeRef('当前大限年龄门槛与日期前提'),frameRef('大限宫序、本命原位与年龄范围')],condition:frameFact,checks:r.rows.map(p=>({id:p.decadeName,text:`大限${p.decadeName} → 本命${p.natal.name}（${p.natal.ganzhi}）。`}))});
 const topicEntry=topic?.palaces||[],selected=[...new Set(['命宫',...topicEntry])],focus=r.rows.filter(p=>selected.includes(p.decadeName)),refs=[scopeRef('大限论事宫所用年龄前提'),frameRef('大限论事宫所用十二宫序')],flights=focus.flatMap(p=>p.flights);
 for(const e of flights)refs.push(add('feixing:'+e.id,`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`,{scope:'natal-palace-reference',...Object.fromEntries(Object.entries(e).filter(([k])=>!['decadeFrom','decadeTo'].includes(k)))},FEIXING_SOURCES[0],'本命原位宫干飞化；本条另附大限宫名'));
 refs.push(add('feixing:timing:decade-projection','动盘论事宫仍按所踏本命宫干飞化，本命与大限宫名分别看。',{scope:'feixing-decade-projection',frameId,topicEntry,rows:focus.map(p=>({decadeName:p.decadeName,natal:p.natal,flights:p.flights.map(e=>({id:e.id,decadeFrom:e.decadeFrom,decadeTo:e.decadeTo}))}))},sources[1],'动盘论事宫与本命宫干的对应原则（主题入口由观易组织）'));
 refs.push(add('feixing:timing:decade-software',r.software.status==='ready'?'软件大限命宫采用当前所选表，四化与网页表另列。':r.software.reason,{scope:'feixing-decade-software-comparison',...r.software},sources[3],'软件大限命宫四化对照（不等于本层其他论事宫）'));
 push({...base,id:'source:feixing:timing:decadal-flights',title:'大限论事宫原位宫干与软件四化',source:sources[1],status:r.software.status==='ready'?'ready':'held',text:`本题保留命宫对照，并按观易所列主题入口分别核大限${focus.map(p=>p.decadeName).join('、')}。各宫取所踏本命宫干；软件对照固定为大限命宫。${r.software.status==='ready'?(r.software.sameStars?'命宫两份承化星相同，仍分别保留。':'命宫网页表与软件表承化星存在差异，分别保留。'):r.software.reason}`,refs:[...new Set(refs)],condition:{frameId,topicEntry,projections:focus.map(p=>({decadeName:p.decadeName,natal:p.natal,flights:p.flights.map(e=>({id:e.id,decadeFrom:e.decadeFrom,decadeTo:e.decadeTo}))})),software:r.software},checks:flights.map(e=>({id:e.id,text:`大限${e.decadeFrom}／本命${e.from}${e.stem}干：${e.star}化${e.kind} → 本命${e.to}（${e.toBranch}）／大限${e.decadeTo}。`}))});
 return {findings,evidence};
}
