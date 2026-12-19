// SQ-2011 pp.127–133. Names identify traditional conditions, not real harms.
const named={乙辛:['青龙逃走',127],辛乙:['白虎猖狂',127],丁癸:['朱雀投江',127],癸丁:['腾蛇夭矫',127],丙庚:['荧入太白',127],庚丙:['太白入荧 / 奇格·贼格',127,128],庚癸:['大格',127],庚壬:['上格 / 小格 / 移荡格',128],庚己:['刑格',128],庚乙:['奇格·合格',128],庚丁:['奇格·破格',128],庚戊:['伏宫格',128],戊庚:['飞宫格',128],癸癸:['天网四张',132]};
const element={甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'},controls={木:'土',火:'金',土:'水',金:'木',水:'火'};
const ref=pages=>({sourceId:'SQ-ADVERSE',printedPages:pages,pdfPages:pages.map(p=>p+18)});

export function analyzeAdversePatterns(chart,patterns){
 const identities=[['yearGz','年'],['monthGz','月'],['dayGz','日'],['hourGz','时']].map(([key,label])=>({label,stem:chart[key]?.[0]})).filter(x=>x.stem);
 const unresolved=identities.filter(x=>x.stem==='甲').map(x=>`${x.label}干为真实甲；其庚格、悖格的遁仪对应尚未核定，不用盘面旬仪直接冒充甲干。`);
 const palaces=patterns.palaces.map(p=>{
  const groups=[];
  for(const pair of p.pairs){
   const h=pair.heaven.stem,e=pair.earth.stem,names=[],sources=[],facts=[],exceptions=[];
   const add=(name,pages,fact)=>{names.push(name);sources.push(ref(pages));if(fact)facts.push(fact);};
   if(named[pair.key]){const [name,...pages]=named[pair.key];add(name,pages,`${pair.heaven.text}加${pair.earth.text}`);}
   if(h==='庚')for(const x of identities.filter(x=>x.stem!=='甲'&&x.stem===e))add(x.label==='日'?'日格（伏干格）':x.label+'格',[x.label==='年'||x.label==='月'?128:129],`天盘庚加地盘真实${x.label}干${x.stem}`);
   if(e==='庚'&&chart.dayGz?.[0]!=='甲'&&h===chart.dayGz?.[0])add('飞干格',[129],`天盘真实日干${h}加地盘庚`);
   const bei=(h==='丙'&&e===chart.hidden)||(e==='丙'&&h===chart.hidden);
   const beiPillars=h==='丙'?identities.filter(x=>x.stem!=='甲'&&x.stem===e):[];
   if(bei||beiPillars.length){
    add('悖格',[132],bei?'丙与本旬旬首仪相加':`丙加真实${beiPillars.map(x=>x.label).join('、')}干${e}`);
    if(['开','休','生'].includes(p.door))exceptions.push(`本宫${p.door}门属于三吉门，原书明确此时悖格不可一概论凶。`);
   }
   if(pair.key==='癸癸'&&chart.hourGz!=='癸亥')exceptions.push(`本局${chart.hourGz}时已出现癸加癸，与书中“仅癸亥时出现”的时间限定不同；保留位置，不强改时辰。`);
   if(['庚戊','戊庚'].includes(pair.key))exceptions.push('此处按本节明确列出的庚戊／戊庚组合登记；不把其他旬首仪都自动替换成戊。');
   if(names.length)groups.push({pairId:pair.id,heaven:pair.heaven,earth:pair.earth,names:[...new Set(names)],facts:[...new Set(facts)],sourceRefs:sources,exceptions,
    note:'与干叠索引共用同一组基础位置，只登记为一项；名称不直接确认现实破财、争讼、人物动机或事件失败。'});
  }
  return {number:p.number,name:p.name,groups};
 });
 const global=[];
 const day=chart.dayGz?.[0],hour=chart.hourGz?.[0];
 if(day&&hour&&controls[element[hour]]===element[day]&&'甲丙戊庚壬'.includes(day)==='甲丙戊庚壬'.includes(hour))global.push({name:'五不遇时',facts:[`真实时干${hour}克真实日干${day}，阴阳相同`],source:ref([133]),note:'原书明确不一定都凶，仍须看格局、星门；不单凭此条给事件失败结论。'});
 for(const [key,name] of [['starFuyin','九星伏吟'],['doorFuyin','八门伏吟'],['starFanyin','九星反吟'],['doorFanyin','八门反吟']])if(chart[key])global.push({name,facts:['引用基础盘独立核对的全盘状态'],source:ref([131]),note:patterns.global.some(g=>g.id==='TIANXIAN')&&key.endsWith('Fuyin')?'本局另有天显时格，保留原书伏吟例外；不删除伏吟位置事实。':'主客、事项与吉门吉格条件须分别综合，不将快慢或反复直接当成事件结论。'});
 return {version:'GY-QM-ADVERSE-0.1',palaces,global,unresolved,
  coverage:'补充常用凶格章节的干叠别名、非甲四干庚格、悖格和例外；刑支、墓、门迫仍引用原有分栏。真实甲的对应及完整综合优先级尚待核齐。',
  boundary:'传统格名与现实后果分开；同一干叠的别名、四干条件和悖格共用依据，不按名称数量计票。'};
}
