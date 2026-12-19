import {combineZiweiReadingSources} from './ziweiReadingSources.js';
import {withZiweiCalculationScope} from './ziweiCalculationScope.js';
import {buildFeixingLuJiMeetingSynthesis} from './ziweiFeixingLuJiMeeting.js';
import {readZiweiPalace} from './ziweiPalaceReading.js';
import {reviewZiweiTopicStructures} from './ziweiStructures.js';
import {buildZiweiCareerSynthesis} from './ziweiCareerSynthesis.js';
import {buildZiweiRomanceSynthesis} from './ziweiRomanceSynthesis.js';
import {buildZiweiWangSynthesis} from './ziweiWangSynthesis.js';
import {buildWangReadingSynthesis} from './ziweiWangReadingSynthesis.js';
import {buildWangTimingSynthesis} from './ziweiWangTimingSynthesis.js';
import {buildZiweiMigrationSynthesis} from './ziweiMigrationSynthesis.js';
import {buildZiweiStudySynthesis} from './ziweiStudySynthesis.js';
import {buildZiweiHomeSynthesis} from './ziweiHomeSynthesis.js';
import {buildZiweiBusinessSynthesis} from './ziweiFeixingPartnership.js';
import {buildZiweiMoneySynthesis} from './ziweiMoneySynthesis.js';
import {buildZiweiFamilySynthesis} from './ziweiFamilySynthesis.js';
import {buildZiweiTalentSynthesis} from './ziweiTalentSynthesis.js';
import {buildFeixingTimingSynthesis,buildFeixingYearSynthesis} from './ziweiFeixingTimingSynthesis.js';
import {buildFeixingChildhoodSynthesis} from './ziweiFeixingChildhood.js';
import {buildFeixingDecadeSynthesis} from './ziweiFeixingDecade.js';
import {buildFeixingDynamicBodySynthesis} from './ziweiFeixingDynamicBody.js';
import {buildFeixingChainSynthesis} from './ziweiFeixingChainRelations.js';
import {buildWangPairedContrastSynthesis} from './ziweiWangPairedContrast.js';
import {buildWangStudyInteractionSynthesis} from './ziweiWangStudyInteraction.js';
import {reviewZiweiFlowMethods} from './ziweiFlowMethodReview.js';
import {reviewZiweiTransformationScopes} from './ziweiTransformationScopes.js';
import {readZiweiEmptyPalace} from './ziweiEmptyPalaceReading.js';
import {buildWangRelationshipPairSynthesis} from './ziweiWangRelationshipPairs.js';
import {buildWangMoneySynthesis} from './ziweiWangMoney.js';
import {buildWangMoneyLayersSynthesis} from './ziweiWangMoneyLayers.js';
import {buildWangMigrationLayersSynthesis} from './ziweiWangMigrationLayers.js';
import {buildWangCareerSynthesis} from './ziweiWangCareer.js';
import {buildWangCareerLectureSynthesis} from './ziweiWangCareerLecture.js';
import {buildWangLectureCareerTermsSynthesis} from './ziweiWangLectureTerms.js';
import {buildWangCareerFireBellSynthesis} from './ziweiWangCareerFireBell.js';
import {buildZiweiTopicTimeSummary} from './ziweiTopicTimeSummary.js';
import {reviewZiweiCurrentNatalFrame} from './ziweiCurrentNatalFrame.js';
import {reviewZiweiNatalMetadata} from './ziweiNatalMetadata.js';
import {PROFESSIONAL_TOPICS} from './ziweiTopicCatalog.js';
const mod=n=>(n%12+12)%12;
const allStars=p=>[...p.majorStars,...p.minorStars];
export function buildTopicReading(candidate,topicId,periods,query){
  return withZiweiCalculationScope(()=>buildTopicReadingNow(candidate,topicId,periods,query));
}
function buildTopicReadingNow(candidate,topicId,periods,query){
  const topic=PROFESSIONAL_TOPICS.find(t=>t.id===topicId)||PROFESSIONAL_TOPICS[0];
  const natalFrameReview=reviewZiweiCurrentNatalFrame(candidate);
  if(natalFrameReview.status!=='ready')return {status:'held',topic,reason:natalFrameReview.reason,natalFrameReview,facts:[],relevant:[],structures:[],surrounding:[],helps:[],tensions:[],natal:[],layers:[],reasoning:[],conditions:[],sourceReview:{findings:[],evidence:[]},synthesis:'本命资料待核：'+natalFrameReview.reason,limit:'确认出生资料与采用口径后，请重新生成命盘再继续阅读。'};
  const chart=candidate.chart,metadataReview=reviewZiweiNatalMetadata(candidate);
  const facts=topic.palaces.map(name=>chart.palaces.find(p=>p.name===name)).filter(Boolean);
  const timeSummary=buildZiweiTopicTimeSummary(candidate,topic.id,periods,query);
  const relevant=timeSummary.relevant;
  const anchor=facts[0],reading=readZiweiPalace(chart,anchor.branchIndex,{bodyFlagStatus:metadataReview.fields.bodyFlags.status});
  const surrounding=[4,8,6].map(offset=>chart.palaces.find(p=>p.branchIndex===mod(anchor.branchIndex+offset)));
  const helps=facts.flatMap(p=>p.supportStars.filter(s=>s.type==='soft').map(s=>({star:s.name,palace:p.name,branch:p.branch})));
  const tensions=facts.flatMap(p=>p.supportStars.filter(s=>s.type==='tough').map(s=>({star:s.name,palace:p.name,branch:p.branch})));
  const natal=facts.flatMap(p=>allStars(p).filter(s=>s.mutagen).map(s=>({star:s.name,kind:s.mutagen,palace:p.name,branch:p.branch})));
  const combinations=reviewZiweiTopicStructures(chart,topic.palaces);
  const structures=facts.map(p=>({name:p.name,ganzhi:p.ganzhi,empty:!p.majorStars.length,emptyReading:p.majorStars.length?null:readZiweiEmptyPalace(chart,p.branchIndex),combination:combinations.groups.find(g=>g.relation==='same'&&g.references.some(r=>r.branchIndex===p.branchIndex))||null,
    coLocated:p.majorStars.map(s=>s.name),brightness:p.majorStars.map(s=>`${s.name}：${s.brightness||'未标示'}`).join('；'),
    interpretation:readZiweiPalace(chart,p.branchIndex).readingAngle}));
  const sourceBase=buildZiweiWangSynthesis(candidate,anchor.branchIndex),sourceExtra=topic.id==='self'?buildZiweiTalentSynthesis(candidate):topic.id==='career'?buildZiweiCareerSynthesis(candidate):['romance','marriage'].includes(topic.id)?buildZiweiRomanceSynthesis(candidate):topic.id==='move'?buildZiweiMigrationSynthesis(candidate):topic.id==='study'?buildZiweiStudySynthesis(candidate):topic.id==='home'?buildZiweiHomeSynthesis(candidate):topic.id==='business'?buildZiweiBusinessSynthesis(candidate):topic.id==='family'?buildZiweiFamilySynthesis(candidate):topic.id==='money'?buildZiweiMoneySynthesis(candidate):null;
  const sourceReading=buildWangReadingSynthesis(candidate,topic,periods,query);
  const studyInteraction=topic.id==='study'&&query?buildWangStudyInteractionSynthesis(candidate,periods,query):{findings:[],evidence:[]};
  const sourceTiming=buildWangTimingSynthesis(candidate,periods,query);
  const feixingTiming=buildFeixingTimingSynthesis(candidate,periods,query);
  const feixingYear=buildFeixingYearSynthesis(candidate,topic,periods,query);
  const feixingChildhood=buildFeixingChildhoodSynthesis(candidate,periods,query);
  const feixingDecade=buildFeixingDecadeSynthesis(candidate,topic,periods,query);
  const feixingDynamicBody=buildFeixingDynamicBodySynthesis(candidate,topic,periods,query);
  const feixingChain=buildFeixingChainSynthesis(candidate,topic);
  const luJiMeeting=buildFeixingLuJiMeetingSynthesis(candidate,topic);
  const wangPairedContrast=buildWangPairedContrastSynthesis(candidate,topic);
  const relationshipPairs=buildWangRelationshipPairSynthesis(candidate,topic.id);
  const wangMoney=topic.id==='money'?buildWangMoneySynthesis(candidate):{findings:[],evidence:[]};
  const wangMoneyLayers=topic.id==='money'&&query?buildWangMoneyLayersSynthesis(candidate,periods,query):{findings:[],evidence:[]};
  const wangMigrationLayers=topic.id==='move'?buildWangMigrationLayersSynthesis(candidate,periods,query):{findings:[],evidence:[]};
  const wangCareer=topic.id==='career'?buildWangCareerSynthesis(candidate):{findings:[],evidence:[]};
  const wangCareerLecture=topic.id==='career'?buildWangCareerLectureSynthesis(candidate):{findings:[],evidence:[]};
  const wangCareerTerms=topic.id==='career'?buildWangLectureCareerTermsSynthesis(candidate,periods,query):{findings:[],evidence:[]};
  const wangCareerFireBell=topic.id==='career'?buildWangCareerFireBellSynthesis(candidate):{findings:[],evidence:[]};
  const sourceReview={...sourceExtra,...combineZiweiReadingSources([sourceBase,sourceReading,studyInteraction,sourceTiming,sourceExtra,feixingYear,feixingTiming,feixingChildhood,feixingDecade,feixingDynamicBody,feixingChain,luJiMeeting,wangPairedContrast,relationshipPairs,wangMoney,wangMoneyLayers,wangMigrationLayers,wangCareer,wangCareerLecture,wangCareerTerms,wangCareerFireBell])};
  return {topic,facts,relevant,metadataReview,sourceReview,flowMethodReview:reviewZiweiFlowMethods(candidate,periods,query),transformationScopeReview:reviewZiweiTransformationScopes(candidate,periods,query,anchor.branchIndex),
    anchorReading:reading,structures,surrounding,helps,tensions,natal,combinations,
    synthesis:facts.map(p=>`${p.name}在${p.ganzhi}，${p.majorStars.length?p.majorStars.map(s=>s.name+(s.mutagen?'化'+s.mutagen:'')).join('、'):'无十四主星，需参照对宫'}`).join('；')+'。',
    timeSummary,layers:[{name:'本命',status:'ready',text:`以${facts.map(p=>p.name).join('、')}为主题入口，再检查各宫的三方四正及全盘联系。`},...timeSummary.layers],
    limit:'以上是盘面结构及主题联系。现有条件不能把这些联系唯一解释为具体事件，也不能据此确定发生月份。',
    reasoning:[
      {name:'问题与范围',text:`本次从“${topic.name}”进入；具体事件需要另外写清期限和发生标准。`},
      {name:'全盘起点',text:[metadataReview.fields.life.status==='ready'?'命宫在'+metadataReview.fields.life.actual:'命宫资料待核',metadataReview.fields.body.status==='ready'?'身宫在'+metadataReview.fields.body.actual:'身宫资料待核',metadataReview.fields.fiveElementsClass.status==='ready'?metadataReview.fields.fiveElementsClass.actual:'五行局资料待核'].join('，')+'。命宫与主题宫位分别观察。'},
      {name:'主题主宫',text:`先看${anchor.name}的${anchor.majorStars.map(s=>s.name).join('、')||'空宫结构'}，再看其${surrounding.map(p=>p.name).join('、')}三方四正。`},
      {name:'同宫与状态',text:structures.map(p=>`${p.name}：${p.brightness||'无十四主星，参照对宫'}`).join('；')+'。'},
      {name:'辅助与制约',text:`主题宫位内有${helps.length?helps.map(s=>s.star+'在'+s.palace).join('、'):'未见本组辅助星'}；另有${tensions.length?tensions.map(s=>s.star+'在'+s.palace).join('、'):'未见本组煞曜'}。两类信息并存，不按数量抵消。`},
      {name:'时间分层',text:timeSummary.reasoning},
      {name:'竞争解释',text:topic.alternatives},
      {name:'输入敏感性',text:'出生时间、经度、换日或安星口径改变后重新计算。存在多份候选时，逐份查看，不把多数盘的共同点换成概率。'},
      {name:'最终范围',text:'可确认宫位和星曜之间的计算联系；具体结果、程度和发生时间缺少完整区分依据时，保留为结构解释。'},
    ],
    conditions:[{name:'出生时间与采用口径',status:'已提供'},{name:'本命宫位、星曜及四化位置',status:'已计算'},{name:'当前运限与四化核对',status:timeSummary.status==='ready'?'当前年限层可核对':'部分资料待核'},{name:'区分具体事件的组合与例外规则',status:'资料不足'}]};
}










