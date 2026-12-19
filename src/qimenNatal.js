const stems=[...'甲乙丙丁戊己庚辛壬癸'],branches=[...'子丑寅卯辰巳午未申酉戌亥'];
export const QIMEN_NATAL_GANZHI=Object.freeze(Array.from({length:60},(_,i)=>stems[i%10]+branches[i%12]));
const jiaInstruments={甲子:'戊',甲戌:'己',甲申:'庚',甲午:'辛',甲辰:'壬',甲寅:'癸'};

export function normalizeNatalGz(value){
 if(value===undefined||value===null||value==='')return '';
 if(typeof value!=='string'||!QIMEN_NATAL_GANZHI.includes(value.trim()))throw new Error('出生年干支须为有效六十甲子；不确定时请留空，不按生肖或年龄猜填。');
 return value.trim();
}

export function natalPositionStem(value){
 const gz=normalizeNatalGz(value);
 if(!gz)return null;
 return gz[0]==='甲'?jiaInstruments[gz]:gz[0];
}

export function validateNatalScope(caseInfo){
 const natal=normalizeNatalGz(caseInfo.natalGz);
 if(natal&&(caseInfo.category!=='求职'||caseInfo.methodCase!=='civil-job-self'))throw new Error('出生年干支目前只用于本人文职求职的年命路径，请清空或选择对应范围。');
 return natal;
}

// Omit absent data so historical masked bindings retain their original keys.
export function natalQuestionFields(caseInfo){return caseInfo.natalGz?{natalGz:caseInfo.natalGz}:{};}
