// Date wording is independent of the type or completion of the activity.
// Do not gate explicit predicate dates on a list of recognized event verbs.
const direction=/^(?:之前|之后|以前|以后|前|后|起|及以后)/;
const note='这里将日期后的动作按所写年月日或范围核对开始时间；不表示该动作已完成。若指观察期起点，请明确写“起观察”。';
export function reviewZiweiDateStartWording(value=''){
 const tail=String(value).replace(/^[ \t]+/,'');
 // These are verbs, not the interval marker 起.
 const verb=/^(?:起诉|起草|起航|起飞)/.exec(tail);
 if(verb){if(direction.test(tail.slice(verb[0].length)))return {kind:'held',reason:'动作之后的期限方向尚未明确，请补充具体起止日期。'};return {kind:'event',note:'这里的“起”属于后面的动作词，按所写年月日或范围核对；不表示事件成立。'};}
 if(/^(?:起|及以后)/.test(tail))return {kind:'open'};
 if(!tail.startsWith('开始'))return {kind:'none'};
 if(/^开始(?:[ \t]*(?:$|[，,。；;！？?\n]))/.test(tail)||/^开始(?:进行)?(?:观察|观测|跟踪|追踪|核对|考察|监测|统计|记录|计时)/.test(tail))return {kind:'open'};
 const body=tail.slice(2).replace(/^[ \t]+/,'').split(/[，,。；;！？?\n]/)[0];
 if(/^(?:之前|之后|以前|以后|前$|后$|起$|及以后|至今|到现在|到目前|能否|是否|会不会|能不能|可不可以|\d|(?:至|到|从|自)[ \t]*(?=\d|今年|明年|后年|本月|下月))/.test(body))return {kind:'held',reason:'“开始”后的范围方向或句式尚未明确，请写清事件开始所在年月日，或明确观察期的起止。'};
 if(/(?:之前|之后|以前|以后|及以后)(?:$|[能会可再])|(?:前|后)(?:$|[能会可再])/.test(body))return {kind:'held',reason:'动作前后的期限方向尚未明确，请补充具体起止日期。'};
 if(/^[\p{L}\p{Script=Han}“「『"'（(]/u.test(body))return {kind:'event',note};
 return {kind:'held',reason:'“开始”后的动作或前后方向尚未明确，请写清事件开始所在年月日，或明确观察期的起止。'};
}
