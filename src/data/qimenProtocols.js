import {hasTemporalScope as hasTime} from '../qimenTemporalScope.js';
export const QIMEN_PROTOCOLS={
 回款:{title:'回款与到账',scope:'同一笔应收事项的实际到账，不把付款意愿或承诺视为到账。',roles:['求测方：收款主体或授权角色','相关方：付款义务主体，经办人与决策人须区分'],milestones:['债权与验收情况','付款承诺与审批','实际到账','部分或全额'],checks:['是哪一笔款项，是否已经达到可付款条件？','问的是实际到账，还是对方付款意愿？','全额、部分与截止日期分别怎样认定？'],excluded:'不从单个生门、财象或宫位生克直接推出到账、金额和日期。',taking:'分类用神待主教材与原例校勘；基础日干、时干不代替应收款专用取法。'},
 求职:{title:'求职与录用',scope:'区分面试、书面录用、背调与实际入职。',roles:['求测方：应聘者','相关方：招聘主体，面试官、审批人与录用决策人分别记录'],milestones:['申请与筛选','面试','书面录用','背调与入职'],checks:['具体是哪一个岗位或招聘流程？','成功是拿到书面通知，还是实际入职？','是否有已经公开的结果，不应把它计作预测？'],excluded:'不把面试反馈、口头意向或泛称“有机会”当作实际录用。',taking:'岗位、文书、招聘方等分类对应待同一体系校勘，暂不拼接其他门派用神。'},
 合作:{title:'合作与履约',scope:'区分意向、合同、履约、验收、回款及利润。',roles:['求测方：合作主体及实际决策角色','相关方：相对方、经办方与付款方分别记录'],milestones:['合作意向','书面协议','履约与验收','回款与最终收益'],checks:['问的是签约、执行、收款还是收益？','哪一方作决定，哪一方负责实际付款？','问题期限与成功标准是否覆盖同一个环节？'],excluded:'不以成交替代盈利，不以承诺替代履行，不在环节之间偷换结论。',taking:'分类主客与文书、财物等取用尚待校勘；原始问题按原环节保留。'},
 其他:{title:'明确事项',scope:'先界定具体事件；不以同一张流程表覆盖终身命运、疾病诊断、择时择方等不同任务。',roles:['求测方与授权角色','相关方及其与事项的关系'],milestones:['当前事实','待发生事项','明确期限','可核对结果'],checks:['能否用一句话说明要核实的事件？','怎样判定发生、未发生或无法核实？','是否需要独立的专业领域与另设规则？'],excluded:'不添加问题未问、规则不支持的人物动机、性格、金额或具体日期。',taking:'未建立此类问题的专用取法时，应明确无法判定。'}
};

export function parseQimenQuestions(text){
 return text.split(/\n+/).map(s=>s.trim().replace(/^\d+(?:、\s*|[.．](?!\d)\s*)/, '').trim()).filter(Boolean);
}
const basisPattern=/(给出|提供|回答|说明|算出|判断|推算|确定|预测).*(时间|应期|日期|何时|什么时候|几号|哪天)/;
export function asksTimingBasisOnly(text){
 if(!hasTime(text)||!basisPattern.test(text))return false;
 const clauses=text.split(/[，,；;。！？!?\n]|(?:并且|而且|以及|同时)/).filter(Boolean);
 if(clauses.some(s=>/能否|是否|会不会|成不成|可否|能不能|会否/.test(s)&&!basisPattern.test(s)))return false;
 if(/(?:能否|是否|可否|能不能).{0,12}(?:到账|回款|入职|录用|签约|验收|达成|完成|通过|合作).*(?:并|和|且|及).*(?:给出|提供|回答|说明|算出|判断|推算|确定|预测)/.test(text))return false;
 return true;
}
export function questionAspects(text){
 const result=[],time=hasTime(text);
 if(time)result.push('时间');if(/全额|全部|多少|金额|部分/.test(text))result.push('数量或完整程度');
 const asksForTimeBasis=asksTimingBasisOnly(text);
 if((/能否|是否|会不会|成不成|可否|能不能|会否|(?:能|会|可以).{0,30}[吗么]/.test(text)&&!asksForTimeBasis)||!result.length)result.push('事项结果');return result;
}
