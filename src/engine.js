import lunar from 'lunar-javascript';
import classics from './data/classics.json' with {type:'json'};
import {guides,positions} from './data/guides.js';
export const trigrams=[
 {n:1,name:'乾',image:'天',nature:'健',element:'金',bits:[1,1,1],symbol:'☰',direction:'西北',objects:'天、首、圆、刚健、领导',inside:['甲','子寅辰'],outside:['壬','午申戌']},
 {n:2,name:'兑',image:'泽',nature:'悦',element:'金',bits:[1,1,0],symbol:'☱',direction:'西',objects:'泽、口、言语、喜悦、交流',inside:['丁','巳卯丑'],outside:['丁','亥酉未']},
 {n:3,name:'离',image:'火',nature:'丽',element:'火',bits:[1,0,1],symbol:'☲',direction:'南',objects:'火、目、光明、文书、依附',inside:['己','卯丑亥'],outside:['己','酉未巳']},
 {n:4,name:'震',image:'雷',nature:'动',element:'木',bits:[1,0,0],symbol:'☳',direction:'东',objects:'雷、足、发动、惊醒、开始',inside:['庚','子寅辰'],outside:['庚','午申戌']},
 {n:5,name:'巽',image:'风',nature:'入',element:'木',bits:[0,1,1],symbol:'☴',direction:'东南',objects:'风、木、进入、传播、柔顺',inside:['辛','丑亥酉'],outside:['辛','未巳卯']},
 {n:6,name:'坎',image:'水',nature:'陷',element:'水',bits:[0,1,0],symbol:'☵',direction:'北',objects:'水、耳、险难、流动、隐伏',inside:['戊','寅辰午'],outside:['戊','申戌子']},
 {n:7,name:'艮',image:'山',nature:'止',element:'土',bits:[0,0,1],symbol:'☶',direction:'东北',objects:'山、手、门限、静止、边界',inside:['丙','辰午申'],outside:['丙','戌子寅']},
 {n:8,name:'坤',image:'地',nature:'顺',element:'土',bits:[0,0,0],symbol:'☷',direction:'西南',objects:'地、腹、承载、包容、众人',inside:['乙','未巳卯'],outside:['癸','丑亥酉']}
];
const simplify=s=>s.replace(/風/g,'风').replace(/澤/g,'泽').replace(/兌/g,'兑').replace(/離/g,'离').replace(/為/g,'为').replace(/訟/g,'讼').replace(/師/g,'师').replace(/謙/g,'谦').replace(/隨/g,'随').replace(/蠱/g,'蛊').replace(/臨/g,'临').replace(/觀/g,'观').replace(/賁/g,'贲').replace(/剝/g,'剥').replace(/復/g,'复').replace(/無/g,'无').replace(/頤/g,'颐').replace(/過/g,'过').replace(/恆/g,'恒').replace(/遯/g,'遁').replace(/壯/g,'壮').replace(/晉/g,'晋').replace(/損/g,'损').replace(/漸/g,'渐').replace(/歸/g,'归').replace(/豐/g,'丰').replace(/渙/g,'涣').replace(/節/g,'节').replace(/濟/g,'济');
export const hexagrams=classics.map((h,i)=>{const upper=trigrams.find(t=>t.name===simplify(h.trigrams.upper)),lower=trigrams.find(t=>t.name===simplify(h.trigrams.lower));return {...h,name:simplify(h.name),fullName:simplify(h.name_full),upper,lower,bits:[...lower.bits,...upper.bits],guide:guides[i],symbol:String.fromCodePoint(0x4dc0+i)}});
export const getHex=bits=>hexagrams.find(h=>h.bits.join('')===bits.join(''));
export const mod=(n,d)=>((n%d)+d)%d||d;
export const branches='子丑寅卯辰巳午未申酉戌亥';
const stems='甲乙丙丁戊己庚辛壬癸';
const elements='木火土金水';
export const generates=(a,b)=>elements[(elements.indexOf(a)+1)%5]===b;
export const controls=(a,b)=>elements[(elements.indexOf(a)+2)%5]===b;
export function relation(a,b){return a===b?'比和':generates(b,a)?'用生体':generates(a,b)?'体生用':controls(a,b)?'体克用':'用克体'}
export const relationText={比和:'体用同类，传统取互助、协调之意。仍需查看双方是否真的具备共同目标。',用生体:'外部条件生助主体，传统视为有支持之象。可检视有哪些实际可用的帮助。',体生用:'主体向外付出，传统取耗泄之意。注意时间、精力和资源是否付出过量。',体克用:'主体能够约束所问之事，传统取可掌握之象。仍需付诸行动，并尊重现实边界。',用克体:'外部条件对主体形成压力，传统取阻力之象。宜先减负、求助，避免强行推进。'};
export function context(date){
 const parts=date.split(/[-T:]/).map(Number);if(parts.length<5||parts.some(x=>!Number.isFinite(x))||parts[0]<1901||parts[0]>2099)throw new Error('请选择 1901—2099 年的有效日期时间。');
 const d=lunar.Solar.fromYmdHms(parts[0],parts[1],parts[2],parts[3],parts[4],0).getLunar();
 return {year:d.getYear(),month:Math.abs(d.getMonth()),leap:d.getMonth()<0,day:d.getDay(),yearBranch:d.getYearZhi(),yearNumber:branches.indexOf(d.getYearZhi())+1,hourBranch:d.getTimeZhi(),hourNumber:branches.indexOf(d.getTimeZhi())+1,dayGz:d.getDayInGanZhi(),dayGan:d.getDayGan(),dayBranch:d.getDayZhi(),monthBranch:d.getMonthZhiExact(),monthGz:d.getMonthInGanZhiExact(),voids:d.getDayXunKong(),label:`农历${d.getYearInGanZhi()}年 ${d.getMonth()<0?'闰':''}${d.getMonthInChinese()}月${d.getDayInChinese()} · ${d.getTimeZhi()}时`};
}
export function randomInt(max){if(!Number.isInteger(max)||max<1)throw new Error('随机范围无效');const range=4294967296,limit=range-range%max,arr=new Uint32Array(1);do{globalThis.crypto.getRandomValues(arr)}while(arr[0]>=limit);return arr[0]%max;}
export function coins(){const toss=Array.from({length:3},()=>randomInt(2)?3:2);return {coins:toss,value:toss.reduce((s,x)=>s+x,0)}}
export function castRandom(){const h=hexagrams[randomInt(64)],moving=randomInt(6);return {values:h.bits.map((v,i)=>i===moving?(v?9:6):(v?7:8)),steps:[`等概率抽取六十四卦，得第 ${h.number} 卦「${h.fullName}」。`,`另以等概率抽取一条动爻，得第 ${moving+1} 爻。此为本站单动爻随机法。`]};}
export function castMeihua(mode,a,b,date){
 let top,bottom,total,steps=[];const c=context(date);
 if(mode==='time'){top=c.yearNumber+c.month+c.day;total=top+c.hourNumber;bottom=total;steps=[`年支${c.yearBranch}=${c.yearNumber}，农历月=${c.month}，日=${c.day}，时支${c.hourBranch}=${c.hourNumber}。`,`上卦：(${c.yearNumber}+${c.month}+${c.day}) ÷ 8，余 ${mod(top,8)}。`,`下卦：(${top}+${c.hourNumber}) ÷ 8，余 ${mod(bottom,8)}。`,`动爻：${total} ÷ 6，余 ${mod(total,6)}。`]}
 else {if(![a,b].every(n=>Number.isSafeInteger(n)&&n>0&&n<=999999))throw new Error('请填写两个 1—999999 之间的正整数。');top=a;bottom=b;total=a+b;steps=[`上卦取第一数 ${a}，除以 8 余 ${mod(a,8)}。`,`下卦取第二数 ${b}，除以 8 余 ${mod(b,8)}。`,`两数之和 ${total} 除以 6，余 ${mod(total,6)} 为动爻。双数报数法为通行衍生法，此处不另加时数。`]}
 const bits=[...trigrams[mod(bottom,8)-1].bits,...trigrams[mod(top,8)-1].bits],moving=mod(total,6)-1;
 return {values:bits.map((v,i)=>i===moving?(v?9:6):(v?7:8)),steps};
}
export const branchElement=b=>({子:'水',丑:'土',寅:'木',卯:'木',辰:'土',巳:'火',午:'火',未:'土',申:'金',酉:'金',戌:'土',亥:'水'}[b]);
export function kin(p,e){return p===e?'兄弟':generates(p,e)?'子孙':generates(e,p)?'父母':controls(p,e)?'妻财':'官鬼'}
export function palace(h){const masks=[0,1,3,7,15,31,23,16],shi=[5,0,1,2,3,4,3,2],titles=['本宫','一世','二世','三世','四世','五世','游魂','归魂'];for(const t of trigrams){const base=[...t.bits,...t.bits];for(let i=0;i<8;i++){if(base.map((v,j)=>v^((masks[i]>>j)&1)).join('')===h.bits.join(''))return {trigram:t,shi:shi[i],ying:(shi[i]+3)%6,type:titles[i]}}}throw new Error('未知卦宫')}
export function najia(h,baseElement){return h.bits.map((v,i)=>{const t=i<3?h.lower:h.upper,arr=i<3?t.inside:t.outside,b=arr[1][i%3],e=branchElement(b);return {gan:arr[0],branch:b,element:e,kin:kin(baseElement,e)}})}
const opposite=(a,b)=>(branches.indexOf(a)+6)%12===branches.indexOf(b);
const combine=(a,b)=>['子丑','寅亥','卯戌','辰酉','巳申','午未'].some(x=>x.includes(a)&&x.includes(b)&&a!==b);
export function influence(b,ref,prefix){const e=branchElement(b),r=branchElement(ref);if(b===ref)return prefix+'建';if(opposite(b,ref))return prefix==='月'?'月破':'日冲';if(combine(b,ref))return prefix+'合';if(generates(r,e))return prefix+'生';if(controls(r,e))return prefix+'克';if(e===r)return prefix+'同气';return prefix+'平';}
export function chart(values,date){
 if(values.length!==6||!values.every(v=>[6,7,8,9].includes(v)))throw new Error('卦画必须自下而上包含六条，数值为 6、7、8、9。');
 const bits=values.map(v=>v%2),changed=values.map(v=>v===6?1:v===9?0:v%2),main=getHex(bits),future=getHex(changed),mutual=getHex([bits[1],bits[2],bits[3],bits[2],bits[3],bits[4]]),moving=values.flatMap((v,i)=>[6,9].includes(v)?[i]:[]),p=palace(main),c=context(date),na=najia(main,p.trigram.element),nb=najia(future,p.trigram.element),base=najia(getHex([...p.trigram.bits,...p.trigram.bits]),p.trigram.element);
 const spiritStart=[0,0,1,1,2,3,4,4,5,5][stems.indexOf(c.dayGan)],spirits=['青龙','朱雀','勾陈','腾蛇','白虎','玄武'];
 const present=new Set(na.map(x=>x.kin));
 const lines=na.map((n,i)=>({...n,index:i,value:values[i],yang:bits[i]===1,moving:moving.includes(i),changed:nb[i],spirit:spirits[(spiritStart+i)%6],shi:p.shi===i,ying:p.ying===i,void:c.voids.includes(n.branch),month:influence(n.branch,c.monthBranch,'月'),day:influence(n.branch,c.dayBranch,'日'),hidden:present.has(base[i].kin)?null:base[i],back:generates(nb[i].element,n.element)?'回头生':controls(nb[i].element,n.element)?'回头克':nb[i].element===n.element?'化同气':'化泄耗'}));
 const body=moving.length===1?(moving[0]<3?main.upper:main.lower):null,use=body?(moving[0]<3?main.lower:main.upper):null,changedUse=body?(moving[0]<3?future.lower:future.upper):null;
 return {main,future,mutual,moving,values,palace:p,context:c,lines,body,use,changedUse,relation:body?relation(body.element,use.element):null,futureRelation:body?relation(body.element,changedUse.element):null};
}
export function lineStudy(h,i){const v=h.bits[i],correct=v===(i%2===0?1:0),respond=h.bits[(i+3)%6]!==v;return {gloss:h.guide.lines[i],position:positions[i],structure:`${v?'阳':'阴'}爻居${i%2===0?'阳':'阴'}位，${correct?'当位':'不当位'}；${[1,4].includes(i)?'居中，':'非中位，'}与第 ${(i+3)%6+1} 爻${respond?'阴阳相应':'同性不应'}。这些是结构线索，不能单凭当位或相应判吉凶。`}}
export function reading(r,category){const target=({事业:'官鬼',财务:'妻财',学业:'父母'}[category]),ls=target?r.lines.filter(l=>l.kin===target):r.lines.filter(l=>category==='关系'?l.ying:l.shi);return {target:target|| (category==='关系'?'应爻':'世爻'),lines:ls,explanation:({事业:'官鬼在传统取用中常代表职务、职责与约束，同时参考父母爻的文书支持。',财务:'妻财为传统资源与财物之象，兄弟爻可提示分配与支出，不能直接视为收益结论。',学业:'父母爻在传统取用中常联系书籍、文书与资格，同时检视现实的准备程度。',关系:'以世爻观察自身，以应爻观察对方及回应。不以性别机械套用妻财或官鬼。',综合:'以世爻作为自身状态的观察点，应爻代表外部回应，结合全卦和动爻理解。',出行:'以世爻观察行动主体，结合父母爻的交通文书之象及动爻变化。'}[category]),advice:ls.length?ls.map(l=>`${['初','二','三','四','五','上'][l.index]}爻 ${l.gan}${l.branch}${l.element}：${l.month}、${l.day}${l.void?'，临旬空（不等于必然无效）':''}${l.moving?'，发动'+l.back:'，静爻'}。`):`本卦${target}未明现，可查看排盘中的伏神及现实线索，不强行选定用神。`};}

