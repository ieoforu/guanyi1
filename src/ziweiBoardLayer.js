import {ZIWEI_BRANCHES,ZIWEI_PALACE_NAMES} from './ziweiBase.js';

const labels=Object.freeze({decadal:'大限',age:'小限',yearly:'流年',monthly:'流月',daily:'流日',hourly:'流时'});
const nameOf=name=>name==='仆役'?'交友':name;
const mod=n=>(n%12+12)%12;

// Presentation of the current software layer, not an author's period method.
// An index of -1 in the library's decade/age result is a placeholder: its
// palace names, stars and mutagens must not become an active board overlay.
export function reviewZiweiBoardLayer(scope,periods){
 if(scope==='origin')return {status:'origin',label:'本命',palaceNames:null};
 const label=labels[scope],held=reason=>({status:'held',label:label||'所选层次',palaceNames:null,reason});
 if(!label)return held('所选盘面层次无效，盘面保留本命宫名与星曜原位。');
 const p=periods?.[scope];
 if(!p)return held(`尚无当前${label}结果，盘面保留本命宫名与星曜原位。`);
 if(![label,...(scope==='decadal'?['童限']:[])].includes(p.name))return held(`${label}结果的层次名称不对应，盘面保留本命宫名与星曜原位。`);
 if(['decadal','age'].includes(scope)&&p.index===-1)return {status:'not-started',label,palaceNames:null,reason:`当前查询尚未进入${label}，盘面保留本命宫名与星曜原位。`};
 const names=Array.isArray(p.palaceNames)?Array.from(p.palaceNames,nameOf):[];
 if(!Number.isInteger(p.index)||p.index<0||p.index>11||names.length!==12||names.some((n,i)=>n!==ZIWEI_PALACE_NAMES[mod(p.index-i)])||!/^[甲乙丙丁戊己庚辛壬癸]$/.test(p.heavenlyStem)||!ZIWEI_BRANCHES.includes(p.earthlyBranch))return held(`${label}宫序或干支不完整，盘面保留本命宫名与星曜原位。`);
 return {status:'ready',label:p.name,palaceNames:names,index:p.index};
}

export function describeZiweiBoardPalace(palace,layer){
 const natal=nameOf(palace?.name);
 if(!ZIWEI_PALACE_NAMES.includes(natal)||!Number.isInteger(palace.index)||palace.index<0||palace.index>11)return {displayName:'宫位待核',context:'宫位资料待核',accessibleName:'宫位资料待核'};
 const period=layer?.status==='ready'?layer.palaceNames?.[palace.index]:null;
 const context=period?`${layer.label}${period}／本命${natal}`:`本命${natal}`;
 const stars=Array.isArray(palace.majorStars)?palace.majorStars.length?'本命主星'+palace.majorStars.map(s=>s.name).join('、'):'本命无十四主星':'本命主星资料待核';
 return {displayName:period||natal,context,accessibleName:`${context}，${palace.ganzhi||'宫干支待核'}，${stars}`};
}
