const ring=[1,8,3,4,9,2,7,6];
const punish={戊:{palace:3,branch:'卯',head:'甲子'},己:{palace:2,branch:'未',head:'甲戌'},庚:{palace:8,branch:'寅',head:'甲申'},辛:{palace:9,branch:'午',head:'甲午'},壬:{palace:4,branch:'辰',head:'甲辰'},癸:{palace:4,branch:'巳',head:'甲寅'}};
const tombs={乙:{palace:2,branch:'未'},丙:{palace:6,branch:'戌'},丁:{palace:8,branch:'丑'}};
const opposite={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
const nativeStars={1:'天蓬',2:'天芮',3:'天冲',4:'天辅',6:'天心',7:'天柱',8:'天任',9:'天英'};
const nativeDoors={1:'休',2:'死',3:'伤',4:'杜',6:'开',7:'惊',8:'生',9:'景'};

export function annotateQimenPlate(chart){
 const signals=[];
 for(const n of ring){
  const c=chart.cells[n];c.signals=[];
  const add=(id,label,explanation,extra={})=>{const signal={ruleId:id,label,palace:n,explanation,scope:'盘面位置，不是现实结果',...extra};c.signals.push(signal);signals.push(signal);if(!c.flags.includes(label))c.flags.push(label);};
  if(c.voidBranches?.length)add('VOID-01',`时旬空 ${c.voidBranches.join('')}`,`${chart.xun}旬不配${chart.voids}；${c.name}宫所含支中，${c.voidBranches.join('')}为空支，不直接把整宫作无效。`);
  if(c.flags.includes('门迫'))add('PRESS-01','门迫',`${c.door}门五行克${c.name}宫五行；宫克门不按此规则标记。`);
  for(const [stem,hosted] of [[c.heaven,false],[c.heavenExtra,true]]){
   if(!stem)continue;
   const p=punish[stem],t=tombs[stem],identity=hosted?'随禽寄干':'天盘主干';
   if(p?.palace===n)add('PUNISH-01',`${hosted?'寄':''}${stem}刑${p.branch}`,`${identity}${stem}所遁${p.head}，临${c.name}的${p.branch}支。${stem===chart.hidden?'该仪为本旬值符仪。':'该仪不是本旬值符仪；只标位置，不直接套用原文值符断语。'}`,{stem,hosted,isDutyInstrument:stem===chart.hidden,branch:p.branch});
   if(t?.palace===n)add('TOMB-01',`${hosted?'寄':''}${stem}入墓`,`${identity}${stem}临${c.name}${t.branch}，符合本版古典三奇入墓。仅检查天盘，不把地盘同干重复计为证据。`,{stem,hosted,branch:t.branch});
  }
 }
 const starFanyin=ring.every(n=>chart.cells[n].star===nativeStars[opposite[n]]),doorFanyin=ring.every(n=>chart.cells[n].door===nativeDoors[opposite[n]]);
 const globalSignals=[];
 if(chart.starFuyin)globalSignals.push({ruleId:'OPPOSE-01',label:'九星伏吟',explanation:'外八宫九星全部回到本位；天禽随芮另保留寄宫身份。'});
 if(chart.doorFuyin)globalSignals.push({ruleId:'OPPOSE-01',label:'八门伏吟',explanation:'八门全部回到各自本位。'});
 if(starFanyin)globalSignals.push({ruleId:'OPPOSE-01',label:'九星反吟',explanation:'外八宫九星全部临本位对宫。'});
 if(doorFanyin)globalSignals.push({ruleId:'OPPOSE-01',label:'八门反吟',explanation:'八门全部临本位对宫。'});
 return {signals,globalSignals,starFanyin,doorFanyin};
}

export function annotateQimenDay(dayGz,hourGz){
 const incompatible={甲:'庚',乙:'辛',丙:'壬',丁:'癸',戊:'甲',己:'乙',庚:'丙',辛:'丁',壬:'戊',癸:'己'};
 return incompatible[dayGz[0]]===hourGz[0]?[{ruleId:'HOUR-01',label:'五不遇时',explanation:`真实时干${hourGz[0]}克真实日干${dayGz[0]}，且同属阴干或同属阳干；未用甲遁仪替换真实甲干。只列规则条件，不独立判断成败。`}]:[];
}
