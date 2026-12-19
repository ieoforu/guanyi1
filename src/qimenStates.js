// The two five-phase schemes and the stem life cycle are distinct rules.
// These are descriptive states, never outcome scores or a timing algorithm.
const branches=[...'子丑寅卯辰巳午未申酉戌亥'];
const elements=['木','火','土','金','水'];
const branchElement={子:'水',丑:'土',寅:'木',卯:'木',辰:'土',巳:'火',午:'火',未:'土',申:'金',酉:'金',戌:'土',亥:'水'};
const generates={木:'火',火:'土',土:'金',金:'水',水:'木'},controls={木:'土',土:'水',水:'火',火:'金',金:'木'};
const lifeCycle=['长生','沐浴','冠带','临官','帝旺','衰','病','死','墓','绝','胎','养'];
const birth={甲:'亥',乙:'午',丙:'寅',丁:'酉',戊:'寅',己:'酉',庚:'巳',辛:'子',壬:'申',癸:'卯'};
const stemElement={甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
const starElement={天蓬:'水',天芮:'土',天冲:'木',天辅:'木',天禽:'土',天心:'金',天柱:'金',天任:'土',天英:'火'};
const doorElement={休:'水',生:'土',伤:'木',杜:'木',景:'火',死:'土',惊:'金',开:'金'};
const emphasis={开:'戌亥',休:'子',生:'丑寅',伤:'卯',杜:'辰巳',景:'午',死:'未申',惊:'酉'};
const ring=[1,8,3,4,9,2,7,6];
const wrap=n=>(n%12+12)%12;

export function nativeQimenElement(kind,name){
 const table=kind==='star'?starElement:kind==='door'?doorElement:null;
 if(!table||!Object.hasOwn(table,name))throw new Error('星门本身五行的身份无效，不能借宫位五行代替。');
 return table[name];
}
export function compareQimenElements(left,right){
 if(!elements.includes(left)||!elements.includes(right))throw new Error('五行比较须有两个明确对象。');
 return left===right?'same-element':generates[left]===right?'generates':generates[right]===left?'generated-by':controls[left]===right?'controls':'controlled-by';
}

export function phaseState(element,reference,scheme='ordinary'){
 if(!elements.includes(element)||!elements.includes(reference)||!['ordinary','star'].includes(scheme))throw new Error('旺衰比较对象或规则无效。');
 if(scheme==='star')return element===reference?'相':generates[element]===reference?'旺':generates[reference]===element?'废':controls[element]===reference?'休':'囚';
 return element===reference?'旺':generates[reference]===element?'相':generates[element]===reference?'休':controls[element]===reference?'囚':'死';
}

export function stemLifeState(stem,branch){
 if(!birth[stem]||!branches.includes(branch))throw new Error('十二状态须使用真实天干与明确地支。');
 const direction='甲丙戊庚壬'.includes(stem)?1:-1;
 return lifeCycle[wrap(direction*(branches.indexOf(branch)-branches.indexOf(birth[stem])))];
}

function doorPalace(door,palaceElement){
 const element=doorElement[door];
 if(element===palaceElement)return {kind:'same',text:'门宫五行比和'};
 if(controls[element]===palaceElement)return {kind:'press',text:'门克宫，门迫'};
 if(controls[palaceElement]===element)return {kind:'controlled',text:'宫克门，门受制'};
 return generates[element]===palaceElement?{kind:'generates',text:'门生宫'}:{kind:'generated-by',text:'宫生门'};
}

export function analyzeQimenStates(chart){
 const monthBranch=chart.monthGz?.[1],monthElement=branchElement[monthBranch];
 if(!monthElement)throw new Error('缺少节气月支，不能建立月令状态。');
 const star=(name,palaceElement)=>({name,element:starElement[name],monthState:phaseState(starElement[name],monthElement,'star'),palaceState:phaseState(starElement[name],palaceElement,'star'),elementMonthState:phaseState(starElement[name],monthElement),sourceId:'SQ-STAR'});
 const palaces=ring.map(n=>{
  const c=chart.cells[n],nativeMonths=emphasis[c.door],ordinary=phaseState(doorElement[c.door],monthElement);
  // The source's individual door descriptions also emphasize native months.
  // Preserve these alongside the element-based calculation without silently
  // deciding that one overrides the other, especially for the death door.
  const specificDeath=monthElement==='木'?'死':monthElement==='火'?'相':monthElement==='水'?'囚':monthElement==='金'?'旺':null;
  const door={name:c.door+'门',element:doorElement[c.door],elementMonthState:ordinary,nativeMonths:[...nativeMonths],nativeMonthMatched:nativeMonths.includes(monthBranch),
   publishedSeasonState:c.door==='死'?specificDeath:ordinary,adoption:c.door==='死'?'季节描述差异待核':'五行季态与本位月强调分列',relation:doorPalace(c.door,c.element),sourceId:'SQ-DOOR',
   note:c.door==='死'?'本节称秋旺，同属土的生门另列秋休；四季月也未列齐。保留两项，不选定综合旺衰。':'本节对本位月另有强调，未把该提示直接覆盖五行季态。'};
  const stems=[[c.heaven,false],[c.heavenExtra,true]].filter(([s])=>s).map(([stem,hosted])=>({stem,hosted,element:stemElement[stem],monthBranch,monthLife:stemLifeState(stem,monthBranch),
   branchStates:[...c.branches].map(branch=>({branch,state:stemLifeState(stem,branch)})),sourceIds:['SQ-STEM','KW-LIFE']}));
  return {number:n,name:c.name,element:c.element,branches:c.branches,elementMonthState:phaseState(c.element,monthElement),star:star(c.star,c.element),companion:c.companion?star(c.companion,c.element):null,door,stems};
 });
 return {version:'GY-QM-STATES-0.2',monthGz:chart.monthGz,monthBranch,monthElement,palaces,
  basis:'月令使用起局时的节气月支；宫与门的普通五行季态、九星月令与落宫、天干逐支十二状态分别列示。',
  boundary:'这些是传统符号状态，不是现实成败或概率。一个宫含两个地支时保留两个状态；不挑较有利的一支，也不把两个状态折成分数。天干状态按盘面可见干列示，不用遁仪的状态冒充真实甲干状态。'};
}

export function analyzeRoleIdentities(chart,roles){
 const monthBranch=chart.monthGz[1],monthElement=branchElement[monthBranch];
 return roles.filter(r=>r.realStem&&r.realStem!==r.positionStem).map(r=>{
  const c=chart.cells[r.palace];
  const describe=stem=>({stem,element:stemElement[stem],monthState:phaseState(stemElement[stem],monthElement),monthLife:stemLifeState(stem,monthBranch),branchStates:[...c.branches].map(branch=>({branch,state:stemLifeState(stem,branch)}))});
  return {roleId:r.id,roleLabel:r.label,palace:r.palace,palaceName:r.palaceName,monthBranch,real:describe(r.realStem),position:describe(r.positionStem),
   sourceIds:['SQ-STEM','KW-LIFE',...(r.id==='self'?['SQ-JIA-EXAMPLES']:r.id==='natal'?['SQ-NATAL']:[])],
   note:r.id==='self'?'日甲按本日甲干支所遁六仪定位；主本甲辰、甲戌两例可核。真实甲与定位仪的状态分别列示，原例借仪的状态不改名为真实甲状态，也不直接确定本类事项结果。':r.id==='natal'?`年命${r.natalGz}按自身所遁六仪${r.positionStem}定位，不借起局日时旬仪；真实甲与定位仪状态分别保存，主体格局及旺相合成仍须核定。`:'时甲按本时旬首仪定位；真实甲与仪干的状态分别列示，不能由仪干格名自动补齐甲主体的判断。'};
 });
}
