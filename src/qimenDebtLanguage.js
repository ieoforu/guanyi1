// Finite vocabulary for explicitly stated borrowing; never infer loan origin
// from a generic "欠我的钱" or rewrite the saved question.
export const debtSubjectPattern=/借款|借贷|借钱|欠款|债务|欠债|借给[^，,。；;！？?\n]{1,12}的(?:这笔|那笔|这些|那些)?钱|借走的(?:这笔|那笔|这些|那些)?钱|(?:向我|跟我|从我这里|从我这儿)借的(?:这笔|那笔|这些|那些)?钱/;
export const debtRecoveryPattern=/收回|追回|讨回|回收|要回|拿回|偿还|归还|还款|到账|(?:收|追|讨|要|拿)得回/;
// The new 放款 forms require a reference to this sum, or an unqualified
// clause start. A different bank's pending funding need not mean this debt
// has not formed. This remains finite language recognition, not full NLP.
export const unestablishedDebtPattern=/尚未出借|尚未借出|还没借出|准备借出|准备放贷|将要借出|拟借出|(?:准备|打算|想要|尚未|还没|还没有|将要)借给|(?:准备|打算|计划|拟|考虑|将要)(?:出借|借出|放贷|借钱给|借款给)|(?:尚未|还未|还没(?:有)?)(?:出借|借出|放贷)|(?:这笔|那笔)(?:借款|贷款|款项|钱)[^，,。；;！？?\n]{0,8}(?:尚未|还未|还没(?:有)?|没有)放款|(?:^|[。；;\n])\s*(?:目前|现在)?(?:尚未|还未|还没(?:有)?)放款/;
// Do not jump from 已借出 across 仍未偿还, a negated event, or another
// sentence and call that an already observed recovery.
export const knownDebtRecoveryPattern=/(?:已|已经)(?:(?!未|没|不|无法|能否|是否|可否|会不会|能不能)[^，,。；;！？?\n]){0,8}(?:还清|收回|追回|到账|归还|偿还|结清)|追讨(?:已)?结束/;
export const hasMinimumPartialRecovery=text=>/至少.{0,6}部分|任意.{0,6}部分|任何.{0,6}部分/.test(text);
export const isPartialRecoveryOnly=text=>hasMinimumPartialRecovery(text)&&!/全额|全部|全款|本息/.test(text);
export const debtUnsupportedQuantityPattern=/本金|利息|多少|金额|数额|数量|比例|几成|几笔|几次|百分|一半|半数|[零〇一二三四五六七八九十百千万亿两]+(?:成|元|万元|亿元|块)|\d+\s*(?:元|万|亿|千元|块|%|成)/;
export function debtUnsupportedTarget(text){
 return /本金|利息/.test(text)?'component':debtUnsupportedQuantityPattern.test(text)?'quantity':null;
}

// An amount attached to the debt noun at clause start can identify the debt.
// Keep repayment thresholds and every original input untouched. A differently
// worded/valued amount in the success criterion stays quantitative and held.
const amount='(?:人民币)?(?:\\d+(?:\\.\\d+)?\\s*(?:亿元?|万元?|千元|元|块钱?)|[零〇一二三四五六七八九十百千万亿两]+(?:元|块钱?))';
const identifiedDebt=new RegExp('(^|[，,；;。\\n])(\\s*(?:这笔|那笔|所问的这笔|所问的那笔)?\\s*)('+amount+')(的)?(借款|借贷债务)');
export function debtAmountCheckTexts(question,success){
 const found=question.match(identifiedDebt);
 if(!found)return {question,success};
 const sameAmount=s=>s.replace(/\s/g,'');
 const withoutAmount=(_,start,prefix,_amount,de,noun)=>start+prefix+(de||'')+noun;
 return {question:question.replace(identifiedDebt,withoutAmount),success:success.replace(identifiedDebt,(...args)=>sameAmount(args[3])===sameAmount(found[3])?withoutAmount(...args):args[0])};
}
