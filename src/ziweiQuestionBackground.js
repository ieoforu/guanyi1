import {familyReportedCompletion} from './ziweiFamilyQuestion.js';
// Conservative text organization. These are user reports, never verified facts
// or evidence that a chart predicted an outcome.
import {matchesZiweiQuestionEvent} from './ziweiQuestionEventMatch.js';
import {businessReportedCompletion} from './ziweiBusinessQuestion.js';
import {studyReportedCompletion} from './ziweiStudyQuestion.js';
import {salaryReportedCompletion} from './ziweiSalaryQuestion.js';
import {moveReportedCompletion} from './ziweiMoveQuestion.js';
// Explicitly excluding an inquiry is different from asking about a negative
// outcome. Keep the original sentence; only organize its use in this question.
const excludedInquiry=/^(?:(?:我(?:们)?|本人|这次|本次|此次|现在|目前|今天|暂时|先|并|也|其实|只是|还|(?:已经|早已|已)?(?:决定|确定))\s*)*(?:(?:并)?不是(?:想|要|在)?|并非(?:想|要|在)?|不(?:再|继续)?(?:想|要|打算|准备)?|暂不|先不)(?:再|继续)?(?:询问|问|查看|看|了解|知道|讨论|关心)/;
export function partitionZiweiQuestion(text,definitions,referenceDate='',overrides=[]){
 const contrast=String(text).replace(/而是|只(?:想)?(?:询问|问|查看|看|了解|知道|关心)/g,(marker,index,whole)=>excludedInquiry.test(whole.slice(0,index).split(/[，,。；;！？?\n]/).at(-1).trim())?'，'+marker:marker);
 const split=contrast.replace(/但是|不过|然而|还想知道|我想知道|我想问|想问|请问|但/g,(marker,index,whole)=>{
  // Preserve inquiry wording, especially its negation and contrast. A past
  // year in an explicit question must not turn it into a completion report.
  if(/问|知道/.test(marker))return /(?:不|不是|并非)(?:再|继续)?$|只$|而是$/.test(whole.slice(0,index))?marker:'，'+marker;
  return '，';
 }).replace(/并将/g,'，将').replace(/并且|而且|然后/g,'，').replace(/(?:和|以及|并在|并于)(?=明年|后年|\d{4}年|本月|这个月|这月|[上下](?:个)?月)/g,'，');
 const clauses=(split.match(/[^，,。；;！？?\n]+[！？?]?/g)||[]).map(s=>s.trim()).filter(Boolean);
 const knownEvents=[],requested=[],parts=[],year=/^(\d{4})-\d{2}-\d{2}$/.exec(referenceDate)?.[1];
 const planned=/(?:已经|早已|已)(?:确定(?!关系|恋爱关系)|安排|定好|决定|预约|约好|订好|计划好)/;
 const occurred=/(?:已经|早已|已)(?:正式)?(?:收到|拿到|获得|录用|入职|报到|通过|考上|录取|上岸|晋升|升职|加薪|涨薪|到账|收回|确认|确定(?:恋爱)?关系|恋爱|复合|订婚|结婚|领证|登记|出国|搬家|迁居|外派|入住|买房|卖房|交房|购房|离职|辞职|完成|办好|办妥|签约|签订|审批通过|获批|放款|过户|交付)/;
 const uncertain=/还没|尚未|没有|未曾|并未|不曾|没能|能否|能不能|能够|可以|有望|有机会|会不会|是否|[吗么？?]|如果|假如|假设|要是|可能|听说|据说|希望|想要|打算|准备|将要|计划|预计|预期|预估|预测|预言|推测|估计/;
 // A past year cannot turn ability, intention or prospective wording into a
 // completion report. Match event predicates, not 会/能 inside ordinary nouns.
 const prospective=/(?:能够|可以|有望|有机会|会|能|将|要)(?:(?:在|于)[^，,。；;已]{1,16})?(?:正式|实际|顺利地?|成功地?|全额|再次|被|开始|就|先|再){0,3}(?:(?:与|和|跟)[^，,。；;已]{1,10})?(?:收到|拿到|获得|录用|入职|报到|通过|考上|录取|上岸|晋升|升职|加薪|涨薪|到账|收回|确认|确定|恋爱|复合|订婚|结婚|领证|登记|出国|搬家|迁居|外派|入住|买房|卖房|交房|购房|离职|辞职|完成|办好|办妥|签约|签订|获批|放款|过户|交付|开业|经营|退出|合伙|合作|结束|盈利|亏损|承担|执行|落实|达成|恢复|沟通|联系|资助|领到|领取|补发|结清|发放|支付|拖欠|递交|提交|申请|出发|启程|离境|入境|抵达|搬迁|定居|派驻|长期居住|长期居留)/;
 for(const [i,clause] of clauses.entries()){
  const matches=definitions.filter(e=>matchesZiweiQuestionEvent(e,clause));
  const plan=planned.test(clause),rest=plan?clause.replace(planned,''):clause;
  const historical=year&&[...clause.matchAll(/(?<!\d)(\d{4})年/g)].some(m=>Number(m[1])<Number(year));
  const explicitlyAsked=/想问|请问|想知道|想了解|(?:^|只|而是)(?:询问|问|查看|看|了解|知道|关心)|(?:不是|并非)不(?:想)?问/.test(rest);
  const reported=!explicitlyAsked&&!uncertain.test(rest)&&(plan||!prospective.test(rest)&&(occurred.test(clause)||businessReportedCompletion(clause)||familyReportedCompletion(clause)||studyReportedCompletion(clause)||salaryReportedCompletion(clause)||moveReportedCompletion(clause)||historical));
  const explicitlyExcluded=excludedInquiry.test(clause);
  const id='clause:'+i,automaticRole=explicitlyExcluded?'excluded':matches.length&&reported?(plan?'planned':'occurred'):'question';
  const annotations=(Array.isArray(overrides)?overrides:[]).filter(o=>o?.id===id&&o.text===clause&&o.question===String(text)&&['question','occurred','planned','excluded'].includes(o.role));
  const manual=annotations.length===1&&(matches.length>0||explicitlyExcluded&&['question','excluded'].includes(annotations[0].role)),role=manual?annotations[0].role:automaticRole;
  const reason=manual?(role==='excluded'?'按本次本人标注列为本次不问，原句保留。':'按本次本人标注使用，尚未独立核实。'):automaticRole==='excluded'?'原句明确说明本次不问，单独保留，不计入待回答事件或已发生背景。':automaticRole==='planned'?'原句说明已有安排，安排不等于已经发生。':automaticRole==='occurred'?(occurred.test(clause)||businessReportedCompletion(clause)||familyReportedCompletion(clause)||studyReportedCompletion(clause)||salaryReportedCompletion(clause)||moveReportedCompletion(clause)?'原句说明已完成，仍只作为用户说明。':'按所写的过去时间识别为背景，请核对是否已经完成。'):'保留为本次待回答或待明确的内容。';
  parts.push({id,text:clause,eventIds:matches.map(e=>e.id),automaticRole,role,manual,reason,warning:manual&&['occurred','planned'].includes(role)&&(uncertain.test(rest)||prospective.test(rest))?'原句仍有疑问或未确认表述，请核对标注与原文是否一致。':''});
  if(role==='excluded')continue;
  if(matches.length&&role!=='question'){for(const e of matches)knownEvents.push({id:`${e.id}:${i}`,eventId:e.id,label:e.label,status:role==='planned'?'reported-planned':'reported-occurred',text:clause,...(manual?{annotation:'user-selected'}:{})});}
  else requested.push(clause);
 }
 return {knownEvents,parts,inquiryText:requested.join('，'),
  boundary:'这里区分背景、待回答与明确不问的内容；不问的句子单独保留，背景未经独立核实，不计作命盘推断结果。已安排不等于已发生，理解有偏差时可修改上方问题。'};
}
