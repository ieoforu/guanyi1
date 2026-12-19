// Finite explicit target checks for the selected one-debt collection method.
// No entity resolution, automatic role reassignment, or new business method.
const multipleSums=/(?:两|[二三四五六七八九十百][一二三四五六七八九十百零〇]*|[2-9]|\d{2,})\s*(?:笔|宗)(?:借款|欠款|贷款|债务)|(?:多|数|几|若干|各|每)笔(?:借款|欠款|贷款|债务)|(?:这笔|那笔)[^，,；;。！？?\n]{0,8}(?:借款|欠款|债务)[^，,；;。！？?\n]{0,8}(?:和|及|与|、)[^，,；;。！？?\n]{0,4}(?:另一笔|另外一笔|那笔|这笔)(?:借款|欠款|债务)/;
const parallelDebtParties=/[\u4e00-\u9fff]{2,5}(?:和|与|及|、)[\u4e00-\u9fff]{2,5}(?:各自|分别|两人)?的(?:借款|欠款|债务)|[\u4e00-\u9fff]{2,5}(?:和|与|、)[\u4e00-\u9fff]{2,5}(?:共同|分别)(?:欠我|向我借|跟我借)/;
const modal='(?:(?:是否|能否|会否|可否)(?:可以|能够|能)?|能不能|会不会|可以|能够|能|会)?';
const self='(?:我(?:本人|方)?|(?:^|[，,；;。！？?\\n])\\s*本人)';
const ownRepayment=new RegExp(self+modal+'(?:实际|全额|全部|足额|顺利){0,2}(?:偿还|归还|还清|还款)[^，,；;。！？?\\n]{0,12}(?:借款|债务|欠款)|'+self+'(?:所欠|欠对方|欠他|欠她|欠银行)[^，,；;。！？?\\n]{0,12}(?:借款|债务|欠款)');
export function analyseDebtTargetScope(question='',success=''){
 const issues=[];
 for(const [source,text]of [['question',question],['success-criterion',success]]){
  const add=(id,detail,plain)=>issues.push({id,source,detail,plain});
  // An ordinal identifies one sum; it is not a count of sums. Preserve the
  // input and normalise it only for this finite multiple-target check.
  const countText=text.replace(/第(?:[一二三四五六七八九十百零〇]+|\d+)(?:笔|宗)(借款|欠款|贷款|债务)/g,'这笔$1');
  if(multipleSums.test(countText)||parallelDebtParties.test(text))add('DEBT-MULTIPLE-TARGETS','本题或成功标准并列多笔债务或多个借贷对象，尚未固定为同一笔追讨的三方取用；不能把一组回收或全额条件移作各笔共同结果。','当前方法核对同一笔借贷债务。多笔欠款、不同欠债人或共同债务需要先分别界定角色和成功标准；一笔有回收支持，不能代表每笔都能收回，也不能代答合计全部收齐。');
  if(ownRepayment.test(text))add('DEBT-OWN-REPAYMENT','本题或成功标准涉及本人偿还或本人所欠债务，不是已核追讨方法所对应的收款目标，不能自动调换债权方与欠债方。','你问的是自己能否偿还欠款。当前建立的是追讨借款的方法，不能把“你还给别人”改写为“别人还给你”，也不会自动调换双方的位置来给答案。');
  if(/债转股|抵债|减免|免除|豁免|核销|(?:债务|借款|欠款)(?:抵销|重组)/.test(text))add('DEBT-DISPOSAL-TARGET','本题或成功标准包含债务减免、抵债、抵销、核销、重组或债转股等处理表达，未与借款实际回收的单一目标对应，本版未登记相应完整判断方法。','债务被免除、用其他方式抵债或转成股权，与借款实际收回不是同一种结果。当前回收条文不能回答这些处理方式能否成功。');
 }
 return {version:'GY-QM-DEBT-TARGET-SCOPE-0.1',issues,
  boundary:'只识别已列明的多对象、本人偿还及债务处置表达，不声称理解所有并列、否定或复杂语境，不凭关键词选新用神或新方法。'};
}
