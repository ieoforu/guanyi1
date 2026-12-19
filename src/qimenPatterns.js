import {STEM_COMBINATIONS} from './data/qimenStemCombinations.js';
import {stemLifeState} from './qimenStates.js';

const ring=[1,8,3,4,9,2,7,6],goodDoors=['开','休','生'],qi=['乙','丙','丁'];
const doorElement={休:'水',生:'土',伤:'木',杜:'木',景:'火',死:'土',惊:'金',开:'金'};
const generates={木:'火',火:'土',土:'金',金:'水',水:'木'},controls={木:'土',土:'水',水:'火',火:'金',金:'木'};
const punishmentPalace={戊:3,己:2,庚:8,辛:9,壬:4,癸:4},qiTombPalaces={乙:[2,6],丙:[6],丁:[8]};
const refs=(sectionId,pages)=>({sectionId,sourceId:'SQ-2011',printedPages:pages,pdfPages:pages.map(p=>p+18)});

function entries(c,layer){
 return [[c[layer],false],[c[layer+'Extra'],true]].filter(([stem])=>stem).map(([stem,hosted])=>({stem,hosted,key:`${layer}:${hosted?'hosted':'main'}:${stem}`,text:`${layer==='heaven'?'天盘':'地盘'}${hosted?'寄干':''}${stem}`}));
}

export function analyzeQimenPatterns(chart){
 const palaces=ring.map(number=>{
  const c=chart.cells[number],heaven=entries(c,'heaven'),earth=entries(c,'earth');
  const pressure=controls[doorElement[c.door]]===c.element;
  const stemConditions=heaven.map(h=>({...h,branches:[...c.branches].map(branch=>({branch,state:stemLifeState(h.stem,branch)})),
   instrumentPunishment:punishmentPalace[h.stem]===number,isChiefInstrument:h.stem===chart.hidden,
   modernQiTomb:!!qiTombPalaces[h.stem]?.includes(number),qiPalaceControl:qi.includes(h.stem)&&controls[c.element]===({乙:'木',丙:'火',丁:'火'}[h.stem]),
   qiEarthControls:qi.includes(h.stem)?earth.filter(e=>(h.stem==='乙'?['庚','辛']:['壬','癸']).includes(e.stem)):[]}));
  const restrictionText=h=>{
   const s=stemConditions.find(x=>x.key===h.key),out=[];
   if(pressure)out.push(`${c.door}门克${c.element}宫，为门迫`);
   if(s?.instrumentPunishment)out.push(`${h.text}临本仪刑支宫${s.isChiefInstrument?'（本旬旬首仪）':''}`);
   if(s?.modernQiTomb)out.push(`${h.text}临主本三奇墓宫`);
   else if(s?.branches.some(x=>x.state==='墓'))out.push(`${h.text}临${s.branches.filter(x=>x.state==='墓').map(x=>x.branch).join('、')}墓`);
   return out;
  };
  const pairs=heaven.flatMap(h=>earth.map(e=>{
   const source=STEM_COMBINATIONS[h.stem+e.stem];if(!source)throw new Error('干叠索引缺项。');
   const exceptions=['戊丙','戊丁'].includes(source.key)?restrictionText(h).filter(t=>source.key!=='戊丁'||!t.includes('刑支')):[];
   return {...structuredClone(source),id:`${number}/${h.key}/${e.key}`,heaven:structuredClone(h),earth:structuredClone(e),
    sourceRefs:[refs('SQ-STEM-PAIR',[source.printedPage]),...(['戊丙','丙戊'].includes(source.key)?[refs('SQ-AUSPICIOUS',source.key==='戊丙'?[122,123]:[123])]:[])],
    facts:[h.key,e.key],exceptions,assessment:exceptions.length?'干叠存在，原书例外已触发':'干叠位置对应；尚须综合'};
  }));
  const grouped=new Map(),assessments=[];
  const fact=(key,text,met,actual=text)=>({key,text,met,actual});
  const H=stem=>heaven.find(h=>h.stem===stem)?fact(heaven.find(h=>h.stem===stem).key,heaven.find(h=>h.stem===stem).text,true):fact(`heaven:missing:${stem}`,`天盘${stem}`,false);
  const E=stem=>earth.find(e=>e.stem===stem)?fact(earth.find(e=>e.stem===stem).key,earth.find(e=>e.stem===stem).text,true):fact(`earth:missing:${stem}`,`地盘${stem}`,false);
  const D=doors=>fact(`door:${c.door}`,`${doors.join('、')}门`,doors.includes(c.door),`${c.door}门`);
  const S=spirits=>fact(`spirit:${c.spirit}`,spirits.join('、'),spirits.includes(c.spirit),c.spirit);
  const P=n=>fact(`palace:${number}`,`${n}宫`,number===n,`${c.name}宫`);
  function add(id,name,variants,pages,{note='',pending=false,avoidPressureTomb=false}={}){
   const matched=variants.filter(v=>v.every(x=>x.met));
   assessments.push({id,name,met:matched.length>0,source:refs('SQ-AUSPICIOUS',pages),pending,
    variants:variants.map(v=>({required:v.map(x=>x.text),missing:v.filter(x=>!x.met).map(x=>x.text)}))});
   // Several alternative definitions may hold for the same named occurrence.
   // Keep all checks above, but do not display the occurrence twice.
   for(const v of matched.slice(0,1)){
    const keys=[...new Set(v.map(x=>x.key))].sort(),key=keys.join('|');
    if(!grouped.has(key))grouped.set(key,{id:`${number}/${key}`,names:[],ruleIds:[],facts:keys,factText:v.map(x=>x.actual),sourceRefs:[],notes:[],exceptions:[],pending:false,pairIds:pairs.filter(p=>p.facts.every(k=>keys.includes(k))).map(p=>p.id)});
    const g=grouped.get(key);g.names.push(name);g.ruleIds.push(id);g.sourceRefs.push(refs('SQ-AUSPICIOUS',pages));if(note)g.notes.push(note);g.pending||=pending;
    if(matched.length>1)g.notes.push(`${name}的${matched.length}种替代条件同时满足，只登记一次；各条件保留在逐项核对中。`);
    if(avoidPressureTomb)for(const h of heaven.filter(h=>keys.includes(h.key)))g.exceptions.push(...restrictionText(h).filter(t=>!t.includes('刑支')));
   }
  }
  add('DUN-TIAN','天遁',[[H('丙'),D(['生']),E('丁')]],[123],{note:'采用九遁专节的生门条件；开、休门不据十干节的宽泛描述补成此格。'});
  add('DUN-DI','地遁',[[H('乙'),D(['开']),E('己')]],[123],{note:'采用九遁专节的开门条件；乙加己与生门的章节差异保留。'});
  add('DUN-REN','人遁',[[H('丁'),D(['休']),S(['太阴'])]],[123]);
  add('DUN-FENG','风遁',[[H('乙'),D(goodDoors),P(4)]],[123],{note:'这里只核盘面组成，现实风向及古代用兵条件不转作当前事项结论。'});
  add('DUN-YUN','云遁',[[H('乙'),D(goodDoors),E('辛')]],[123]);
  add('DUN-LONG','龙遁',[[H('乙'),D(goodDoors),P(1)],[H('乙'),D(goodDoors),E('癸')]],[123]);
  add('DUN-HU','虎遁',[[H('乙'),D(['休','生']),E('辛'),P(8)],[H('庚'),D(['开']),P(7)]],[123]);
  add('DUN-SHEN','神遁',[[H('丙'),D(['生']),S(['九天'])]],[123]);
  add('DUN-GUI','鬼遁',[[H('丁'),D(['杜','开']),S(['九地'])]],[123,124]);
  for(const h of heaven.filter(h=>qi.includes(h.stem))){
   const hFact=H(h.stem);
   add(`QI-PALACE-${h.key}`,'三奇贵人升殿',[[hFact,P({乙:3,丙:9,丁:7}[h.stem])]],[125]);
   add(`QI-LU-${h.key}`,'奇游禄位',[[hFact,P({乙:3,丙:4,丁:9}[h.stem]),D(goodDoors)]],[126]);
   for(const [spirit,name] of [['太阴','真诈'],['六合','休诈'],['九地','重诈']])add(`SANZHA-${spirit}-${h.key}`,name,[[hFact,D(goodDoors),S([spirit])]],[125]);
   // Expand to the actual god, so identical evidence can merge with 三诈/人遁.
   if(['太阴','六合','九地','九天'].includes(c.spirit))add(`QI-LING-${h.key}`,'三奇之灵',[[hFact,D(goodDoors),S([c.spirit])]],[126]);
   add(`HUANYI-${h.key}`,'欢怡',[[hFact,P(chart.chief.starTarget)]],[126]);
   add(`JIA-TIAN-${h.key}`,'天假',[[hFact,D(['景']),S(['九天'])]],[125],{avoidPressureTomb:true});
  }
  for(const h of heaven.filter(h=>['丁','己','癸'].includes(h.stem))){
   add(`JIA-DI-${h.key}`,'地假',[[H(h.stem),D(['杜']),S(['九地','太阴','六合'])]],[125],{avoidPressureTomb:true});
   add(`JIA-SHEN-${h.key}`,'神假（物假）',[[H(h.stem),D(['伤']),S(['九地'])]],[126],{avoidPressureTomb:true});
   add(`JIA-WU-${h.key}`,'物假（神假另说）',[[H(h.stem),D(['伤']),S(['六合'])]],[126],{note:'原书将六合版本另列，不与九地条件混作同一条。',avoidPressureTomb:true});
   add(`JIA-GUI-${h.key}`,'鬼假',[[H(h.stem),D(['死']),S(['九地'])]],[126],{avoidPressureTomb:true});
  }
  add('JIA-REN','人假',[[H('壬'),D(['惊']),S(['九天'])]],[126],{avoidPressureTomb:true});
  for(const p of pairs){
   if(['乙庚','庚乙','丙辛','辛丙','丁壬','壬丁','戊癸','癸戊'].includes(p.key))add(`QI-HE-${p.id}`,'奇仪相合',[[H(p.heaven.stem),E(p.earth.stem),D(goodDoors)]],[126],{note:'这里只登记可见干的相合与吉门；和合象意不能独立确认签约、付款或录用。'});
   if(['乙己','乙辛','丙戊','丙庚','丁壬','丁癸'].includes(p.key))add(`QI-DESHI-${p.id}`,'三奇得使 · 作者待验解释',[[H(p.heaven.stem),E(p.earth.stem),fact(`chief-door:${c.door}`,`本旬值使${chart.chief.door}门同宫`,c.door===chart.chief.door)]],[124],{pending:true,note:'原书明确称此解释为初步意见、仍需实践验证。本版只登记其位置条件，不采用其把原不利干叠一概改吉的推论。'});
  }
  const relation=generates[doorElement[c.door]]===c.element?'和':generates[c.element]===doorElement[c.door]?'义':null;
  if(relation)add(`MEN-${relation}`,`门宫${relation}`,[[D(goodDoors),P(number)]],[126],{note:relation==='和'?'本宫门生宫。':'本宫宫生门。'});
  if(number===chart.chief.doorTarget&&earth.some(e=>e.stem==='丁')){
   const numericMatch=chart.earth[chart.chief.doorNumeric]==='丁';
   add('YUNU','玉女守门',[[E('丁'),fact(`chief-door:${c.door}`,`值使${c.door}门临丁`,true),fact(`door-numeric:${chart.chief.doorNumeric}`,'值使数宫与地盘丁本位相同',numericMatch)]],[124],{note:'先按值使数宫核地盘丁本位，再显示寄宫；不把中五寄坤造成的第二次重叠自动补成此格。',pending:!numericMatch});
  }
  const groups=[...grouped.values()].map(g=>({...g,notes:[...new Set(g.notes)],exceptions:[...new Set(g.exceptions)],assessment:g.pending?'位置条件对应；作者解释待验证':g.exceptions.length?'条件对应，另有原书忌项':'位置条件齐备；尚须综合'}));
  return {number,name:c.name,door:c.door,spirit:c.spirit,pressure,stemConditions,pairs,groups,nineDun:assessments.filter(x=>x.id.startsWith('DUN-')),
   limitations:assessments.filter(x=>x.id==='YUNU'&&!x.met).map(()=>'值使寄宫与地盘寄丁重叠，但数宫未到丁本位；玉女守门的寄宫扩展未核，不计成立。')};
 });
 const dayStem=chart.dayGz?.[0],validHours={甲:['甲子','甲戌'],己:['甲子','甲戌'],乙:['甲申'],庚:['甲申'],丙:['甲午'],辛:['甲午'],丁:['甲辰'],壬:['甲辰'],戊:['甲寅'],癸:['甲寅']};
 const global=validHours[dayStem]?.includes(chart.hourGz)?[{id:'TIANXIAN',name:'天显时格（天辅大吉时）',facts:[`${dayStem}日`,`${chart.hourGz}时`],source:refs('SQ-AUSPICIOUS',[125]),note:'本格是原书对一概以伏吟论不利的例外。星、门伏吟事实仍保留；不由此断全部事项必成。'}]:[];
 return {version:'GY-QM-PATTERNS-0.1',sourceIds:['SQ-STEM-PAIR','SQ-AUSPICIOUS','SQ-PATTERN-LIMITS'],palaces,global,
  basis:'干叠按天盘加地盘登记，主干与寄干分别定位；完整格局须逐项满足门、神、宫等条件。采用主本九遁专节。',
  coverage:'已核81种干叠位置名称、九遁及三奇升殿、三诈五假等常用组成。甲己仪合在寄遁盘的对应、完整凶格与综合优先级仍待核定。',
  boundary:'完全相同的位置依据合并展示多个格名；有部分共用依据也不能作为独立票数相加。格局名称、位置条件及原书吉凶象意均不等于本事件的预测结果。'};
}
