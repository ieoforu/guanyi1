import {analysePartnerQuestion,analysePartnerCriterion} from './qimenPartnerQuestion.js';
import {hasTemporalScope} from './qimenTemporalScope.js';
export function assessPartnerScope({question,aspects,reasoning,caseInfo,basisOnly}){
 const scope=reasoning?.questionScope||analysePartnerQuestion(question),gates=scope.issues.map(i=>({id:i.id,reason:i.detail}));
 if(basisOnly||aspects.includes('时间')||hasTemporalScope(caseInfo.success||''))gates.push({id:'PARTNER-TIMING-PENDING',reason:'合伙事项的应期对象、采用方法和单位尚未核定，用户期限不代替算出的日期。'});
 const criterion=analysePartnerQuestion(caseInfo.success||'');
 const criterionIssue=reasoning?.partnerCriterionIssue||analysePartnerCriterion(question,caseInfo.success||'');
 if(criterionIssue)gates.push({id:'PARTNER-SUCCESS-SCOPE-UNVERIFIED',reason:criterionIssue.details.join(' ')});
 if(['self','partner','both'].includes(scope.subject)&&['self','partner','both'].includes(criterion.subject)&&scope.subject!==criterion.subject&&/实际|最终|获得|取得|收入超过成本|收入大于成本/.test(caseInfo.success||''))gates.push({id:'PARTNER-SUCCESS-SUBJECT-MISMATCH',reason:'原题与明确的实际成功标准涉及不同收益对象，不能在我方、对方或双方之间更换对象作答；请分别界定逐题标准。'});
 gates.push({id:'METHOD-NOT-REGISTERED',reason:'本合伙类别尚未登记完整事件预测路径；已核基础取用仍按本题对象分别解释，不套求职判断。'});
 gates.push({id:'PARTNER-OUTCOME-PENDING',reason:'本节已经核对合伙双方利害与我方收益支持、制约；尚未形成可登记的完整事件预测判式，不能把“有利”直接当作实际净利润、合同成立或实际分配。'});
 return {version:'GY-QM-RULE-ASSESSMENT-0.5',issued:false,forecast:null,gates,
  targetCheck:{scopeVersion:scope.version,focus:scope.focus,subject:scope.subject,successFocus:criterion.focus,successSubject:criterion.subject,criterionIssue:criterionIssue?.kind||null},
  boundary:'这里核对本题取用对象和事件范围，不借用求职或借贷预测条件。关系支持不等于已实现收益，未输出预测不反推合作失败；语言识别仍可能遗漏，真实准确率尚未验证。'};
}
