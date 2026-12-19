import {registeredSubjectAuspicious} from './qimenCompound.js';
import {phaseState} from './qimenStates.js';
import {assessStemVigor} from './qimenStemVigor.js';

const refs=(id,pages)=>({sectionId:id,sourceId:'SQ-2011',printedPages:pages,pdfPages:pages.map(p=>p+18)});
const goodDoors=['开','休','生'],fourGoodSpirits=['太阴','六合','九地','九天'];

export function assessJobCompound(chart,study,roleId='self'){
 const isNatal=roleId==='natal',tag=isNatal?'年命':'日干';
 const r=study.roles.find(r=>r.id===roleId),relation=study.relations.find(r=>r.from==='work'&&r.to===roleId);
 const p=study.patterns.palaces.find(p=>p.number===r.palace),state=study.states.palaces.find(p=>p.number===r.palace);
 const {identityReady,h,matches,blocked,subjectProof}=registeredSubjectAuspicious(study,r);
 const visible=state.stems.find(s=>s.stem===r.positionStem),identity=study.states.identities?.find(i=>i.roleId===roleId);
 const real=identity?structuredClone(identity.real):{stem:r.realStem,element:visible.element,monthState:phaseState(visible.element,study.states.monthElement),monthLife:visible.monthLife,branchStates:structuredClone(visible.branchStates)};
 const vigor=assessStemVigor({real,position:identity?.position||null,hosted:h?.hosted||false});
 const sourceRefs=[refs('SQ-JOB',[190]),refs('SQ-STATE-PRIORITY',[146]),refs('SQ-SPIRITS',[76,108,109,208]),...(isNatal?[refs('SQ-NATAL',[190,193,197])]:[])];
 const stateBasis={real,position:identity?structuredClone(identity.position):null,monthBranch:study.states.monthBranch,adoptedIdentity:identity?null:'real',
  priority:'主本通则主要参考天干落宫十二状态，兼看月令',
  vigor,missing:vigor.met===null?vigor.reason:''};
 const stateFacts=[stateBasis.priority,`真实干${real.stem}落宫${real.branchStates.map(x=>x.branch+'：'+x.state).join('、')}；${study.states.monthBranch}月五行季态${real.monthState}，月支十二状态${real.monthLife}`,
  ...(stateBasis.position?[`定位仪${stateBasis.position.stem}落宫${stateBasis.position.branchStates.map(x=>x.branch+'：'+x.state).join('、')}；不改名为真实甲状态`]:[]),
  ...vigor.branchGroups.map(b=>`${b.branch}支${b.state}属${b.label}`),vigor.reason,vigor.synthesis.boundary,vigor.adoption,vigor.boundary];
 const spiritReady=fourGoodSpirits.includes(p.spirit)||p.spirit==='值符';
 const parts=[
  {id:'identity',label:tag+'主体与已登记格局身份对应',met:identityReady?true:null,facts:[`${r.symbol}在${r.palaceName}宫`,...(subjectProof?subjectProof.facts:[r.realStem==='甲'?'真实甲与代仪格局的主体对应仍待逐条核定':h?.hosted?tag+'为随禽寄干，主体适用仍待原例核定':tag+'为可见天盘主干'])],sourceRefs:[refs('SQ-JOB',[190]),...(isNatal?[refs('SQ-NATAL',[193,197])]:[]),...(subjectProof?.sourceRefs||[])]},
  {id:'vigor',label:tag+'落宫旺相条件',met:vigor.met,facts:stateFacts,sourceRefs:[refs('SQ-STEM',[96,97]),refs('SQ-STATE-PRIORITY',[146]),refs('SQ-JOB',[190]),...vigor.sourceRefs.filter(s=>s.sourceId==='KW-2004')]},
  {id:'door',label:'本人宫门名属于三吉门',met:goodDoors.includes(p.door),facts:[`${r.palaceName}宫临${p.door}门；三吉门为开、休、生`,p.pressure?'本宫另有门迫，门名为吉不能覆盖此项':'门名归类与其他制约分开检查'],sourceRefs:[refs('SQ-AUSPICIOUS',[126]),refs('SQ-PATTERN-LIMITS',[130])]},
  {id:'pattern',label:'已核范围内有符合'+tag+'主体的吉格组成',met:matches.length?true:null,facts:matches.length?matches.map(g=>g.names.join(' / ')):['已登记范围内没有可直接采用的匹配；不等于所有吉格均不存在'],sourceRefs:[refs('SQ-AUSPICIOUS',[122,123,124,125,126])]},
  {id:'spirit',label:'本人宫有主本已登记的吉神',met:spiritReady,facts:[`${r.palaceName}宫乘${p.spirit}`,fourGoodSpirits.includes(p.spirit)?'主本76页明确列太阴、六合、九地、九天为四吉神':p.spirit==='值符'?'值符另有专节和原例吉神用法；不将其改列为四吉神之一':'未属本版四吉神及值符登记范围；不据这一项判求职失败'],sourceRefs:[refs('SQ-SPIRITS',p.spirit==='值符'?[108,208]:[76,109])]},
  {id:'relation',label:isNatal?'文职工作宫生年命观察宫':'文职工作宫生本人宫',met:relation.kind==='generates',facts:[relation.text],sourceRefs:[refs('SQ-JOB',[190])]}
 ];
 const met=parts.some(p=>p.met===false)?false:parts.every(p=>p.met===true)?true:null;
 const cautions=[...(p.pressure?[`${p.door}门克宫，为门迫`]:[]),...(h?.instrumentPunishment?[`${h.text}临本仪刑支宫`]:[]),...(h?.modernQiTomb?[`${h.text}临主本三奇墓宫`]:[]),
  ...(h?.qiPalaceControl?[`${h.text}受本宫五行所克`]:[]),...(h?.qiEarthControls.map(e=>`${h.text}遇${e.text}所克`)||[]),
  ...(h?.branches.filter(x=>x.state==='墓').map(x=>`${h.text}在${x.branch}为墓`)||[]),
  ...(study.adverse?.palaces.find(x=>x.number===r.palace)?.groups.filter(g=>g.heaven.key===h?.key).map(g=>g.names.join(' / ')+'：'+g.facts.join('；')+(g.exceptions.length?'；原书例外：'+g.exceptions.join('；'):''))||[])];
 const hasNatal=study.roles.some(r=>r.id==='natal');
 const alternative=isNatal?{label:'日干观察路径',status:'已另列',reason:'与年命路径观察同一求职者；不按两条路径计为两个当事人或两份独立支持。'}:hasNatal?{label:'年命替代路径',status:'已另列',reason:'已按所填出生年干支分别核对；两条路径的差异保留，不按多数表决选择有利结果。'}:{label:'年命替代路径',status:'未启用',reason:'未提供出生年干支，本次未启用年命路径；日干路径未齐不能推出年命路径也不成立。'};
 return {id:isNatal?'JOB-NATAL-SUPPORT':'JOB-DAY-SUPPORT',roleId,label:tag+'路径：本人条件与工作宫相生',met,parts,matches,blocked,...(subjectProof?{subjectProof}:{}),stateBasis,cautions:[...new Set(cautions)],sourceRefs,
  facts:parts.flatMap(p=>p.facts),source:{id:'SQ-JOB',sourceId:'SQ-2011',printedPage:190,pdfPage:208},
  alternative,
  boundary:`这里只核${tag}这一条支持路径。门、神、吉格可能共用同宫依据，不能当作独立票数；其他观察路径及本人克工作宫的另一条路径分别保留。组成未齐不等于求职失败，组成对应也不等于已经录用、已发书面通知或实际入职。`};
}
